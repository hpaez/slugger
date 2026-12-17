# Architecture

This document explains how slugger is built: the moving parts, how a request flows through
them, how data is stored, and why the main design decisions were made. It describes the
current code and marks parts that are planned but not built yet; see the
[roadmap](ROADMAP.md) for their status.

## Contents

- [Overview](#overview)
- [Request flow](#request-flow)
- [Components](#components)
- [Project structure](#project-structure)
- [Data model](#data-model)
- [Click capture](#click-capture)
- [Analytics](#analytics)
- [Admin panel](#admin-panel)
- [Configuration](#configuration)
- [Local development](#local-development)
- [Testing](#testing)
- [Security and privacy](#security-and-privacy)
- [Design decisions](#design-decisions)

## Overview

slugger is a single [Cloudflare Worker](https://developers.cloudflare.com/workers/) written in
TypeScript with the [Hono](https://hono.dev/) framework. It serves two kinds of traffic on the
same domain:

- **Public redirects**: `https://hpaez.link/<slug>` answers with a redirect to the link's
  destination and records the click.
- **Admin panel** _(planned)_: `https://hpaez.link/admin` lists and manages links and shows
  their analytics. It sits behind
  [Cloudflare Access](https://developers.cloudflare.com/cloudflare-one/policies/access/).

All state lives in one [D1](https://developers.cloudflare.com/d1/) database (SQLite). There are
no other servers, queues or caches.

```mermaid
flowchart LR
    visitor([Visitor]) -->|GET /slug| edge
    admin([Admin]) -->|/admin| access[Cloudflare Access]
    access --> edge

    subgraph cloudflare[Cloudflare]
        edge[Worker: slugger]
        db[(D1: links, clicks)]
        edge <--> db
    end

    edge -->|302 Location| visitor
```

## Request flow

### Redirect

```mermaid
sequenceDiagram
    participant V as Visitor
    participant W as Worker
    participant D as D1

    V->>W: GET /promo?utm_source=instagram
    W->>D: SELECT link WHERE slug = 'promo' AND active AND not expired
    alt link found
        D-->>W: link
        W-->>V: 302 Location: destination (no-store)
        Note over W: after the response, via waitUntil
        W->>W: captureClick(request)
        W->>D: INSERT INTO clicks (...)
    else not found, paused or expired
        W-->>V: 404 Not found
    end
```

1. Hono routes `GET /:slug` to the redirect handler. Fixed routes such as `/healthz` are
   registered first, so they never collide with slugs.
2. `findRedirectTarget` returns the link only if it is active and not expired. The `slug`
   column uses `COLLATE NOCASE`, so `/Promo` and `/promo` are the same link.
3. The visitor gets a `302` with `Cache-Control: private, no-store, max-age=0` and
   `X-Robots-Tag: noindex`.
4. The click is built and written inside `ctx.waitUntil`, after the response has been sent.
   A failed write is logged and never affects the visitor.

## Components

| Component         | Location                   | Responsibility                                                   |
| ----------------- | -------------------------- | ---------------------------------------------------------------- |
| Entry point       | `src/index.ts`             | Hono app, `Env` bindings, routes, 404 handler                    |
| Link repository   | `src/links/repository.ts`  | Link queries                                                     |
| Click capture     | `src/clicks/capture.ts`    | Builds a click record from the request                           |
| User agent        | `src/clicks/user-agent.ts` | Browser, OS and device parsing; in-app browser and bot detection |
| Referrer          | `src/clicks/referrer.ts`   | Referrer host and traffic type (direct, social, search, email)   |
| Click repository  | `src/clicks/repository.ts` | Click inserts with a fixed column list                           |
| Models            | `src/db/models.ts`         | TypeScript row types that mirror the migrations                  |
| Migrations        | `migrations/*.sql`         | Database schema, applied in order by Wrangler                    |
| Admin _(planned)_ | `src/admin/`               | Panel pages, link management, analytics views                    |
| i18n _(planned)_  | `src/i18n/`                | English and Spanish catalogs, language negotiation               |

Handlers stay thin: they read the request, call a repository or a pure function, and shape
the response. Logic that can be pure (parsing, classification, time windows) lives in plain
functions so it can be tested without a database.

## Project structure

```
.
├── .github/
│   ├── actions/            # Shared CI steps (install dependencies)
│   ├── workflows/          # Quality checks and security scans
│   └── dependabot.yml      # Automated dependency updates
├── docs/
│   ├── ARCHITECTURE.md     # This document
│   └── ROADMAP.md          # Delivery plan and status
├── migrations/
│   └── 0001_create_links_and_clicks.sql
├── src/
│   ├── clicks/
│   │   ├── capture.ts      # Request → click record
│   │   ├── referrer.ts     # Referrer classification
│   │   ├── repository.ts   # Click persistence
│   │   └── user-agent.ts   # User-agent parsing and bot detection
│   ├── db/
│   │   └── models.ts       # Row types
│   ├── links/
│   │   └── repository.ts   # Link queries
│   └── index.ts            # Worker entry point and routes
├── tests/
│   ├── migrations/         # Schema tests
│   ├── src/                # Mirrors src/, one test file per source file
│   ├── support/d1.ts       # D1 test adapter on node:sqlite
│   ├── conventions.test.ts # Enforces the test title conventions
│   └── vitest.config.mts   # Test and coverage configuration
├── .dev.vars.example       # Local secrets template
├── compose.yaml            # Local development environment
├── Dockerfile              # Development image
├── eslint.config.mjs       # Lint rules
├── mise.toml               # Tool versions and tasks
├── package.json
├── tsconfig.json
└── wrangler.jsonc          # Worker and D1 configuration
```

## Data model

```mermaid
erDiagram
    links ||--o{ clicks : receives
    links {
        INTEGER id PK
        TEXT slug UK "COLLATE NOCASE"
        TEXT destination_url
        TEXT title
        INTEGER is_active "0 or 1"
        INTEGER expires_at "nullable"
        INTEGER created_at
        INTEGER updated_at
    }
    clicks {
        INTEGER id PK
        INTEGER link_id FK "ON DELETE CASCADE"
        INTEGER clicked_at
        TEXT ip_address
        TEXT visitor_id
        INTEGER is_bot
        TEXT country
        TEXT city
        TEXT referrer_type
        TEXT browser_name
        TEXT device_type
        TEXT more "about 30 more metadata columns"
    }
```

- **Timestamps** are Unix epoch milliseconds in UTC. Time windows are then plain integer
  arithmetic (`clicked_at - created_at < 3600000`).
- **Booleans** are `INTEGER` with a `CHECK (... IN (0, 1))`, since SQLite has no boolean type.
- **Indexes**: `clicks (link_id, clicked_at)` serves per-link time-window queries;
  `clicks (clicked_at)` serves global "last N hours" views.
- **Deletes cascade**: removing a link removes its clicks.
- **Migrations** are append-only. A merged migration is never edited; changes go in a new,
  higher-numbered file created with `npx wrangler d1 migrations create DB <description>`.

The full column list, with a comment per column, is in
[`migrations/0001_create_links_and_clicks.sql`](../migrations/0001_create_links_and_clicks.sql).

## Click capture

`captureClick` turns a request into a `NewClick` using three sources:

| Source                  | Fields                                                                                                                                                                                         |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cloudflare `request.cf` | `country`, `region`, `region_code`, `city`, `postal_code`, `continent`, `latitude`, `longitude`, `timezone`, `is_eu_country`, `asn`, `as_organization`, `colo`, `http_protocol`, `tls_version` |
| Headers                 | `ip_address` (`CF-Connecting-IP`), `user_agent` and everything parsed from it, Client Hints fallbacks, `referrer`, `accept_language`, `language`, `do_not_track`, `global_privacy_control`     |
| URL                     | `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`, `query_string`                                                                                                          |
| Computed                | `visitor_id` (salted SHA-256 of IP and user agent), `is_bot`, `referrer_host`, `referrer_type`, `in_app_browser`, `device_type`                                                                |

Notes on the less obvious fields:

- **`visitor_id`** counts unique visitors. It is the first 128 bits of
  `SHA-256(VISITOR_ID_SALT | ip | user agent)`. The same person on two devices counts twice;
  several people behind one network address with the same browser count once.
- **`is_bot`** marks crawlers and link-preview fetchers. When a link is pasted into WhatsApp,
  Slack or Facebook, their servers fetch it to build a preview card; those requests are stored
  but excluded from analytics by default.
- **`in_app_browser`** matters because apps such as Instagram and WhatsApp often send no
  `Referer`. The embedded browser is then the best clue to where the click came from.
- **`device_type`** comes from the user agent. Desktops are inferred from the operating system,
  since user agents rarely say "desktop".
- **Location** data only exists on Cloudflare. In local development, `wrangler dev` fills
  `request.cf` with sample values.

## Analytics

_(Planned.)_ Because every click keeps its exact time, any window is computed at query time
with a single aggregate query per link. The admin panel will show ten windows (1, 2, 3, 6, 12
and 24 hours; 1, 3, 6 and 12 months, where a month is 30 days and 12 months is 365 days), each
in two readings:

- **Since creation**: clicks within the first N hours or months of the link's life. A window
  the link has not reached yet is marked as in progress.
- **Last N**: clicks within the N hours or months before now.

Each window reports total clicks and unique visitors (`COUNT(DISTINCT visitor_id)`), excluding
bots, plus breakdowns by country, city, referrer, browser, OS, device and language.

## Admin panel

_(Planned.)_ Server-rendered HTML pages from the same Worker under `/admin`, with:

- **Authentication** by Cloudflare Access in production. The Worker also verifies the
  `Cf-Access-Jwt-Assertion` header against the Access team's public keys, so a request that
  bypasses Access is rejected. Local development skips this check.
- **Internationalization** in English and Spanish, negotiated from `Accept-Language`, with
  English as the fallback.
- **Light and dark themes** that follow the system preference, with a manual toggle.

## Configuration

| Setting           | Where                         | Purpose                                       |
| ----------------- | ----------------------------- | --------------------------------------------- |
| `DB`              | `wrangler.jsonc` (D1 binding) | Links and clicks database                     |
| `VISITOR_ID_SALT` | Secret (`.dev.vars` locally)  | Salt for visitor IDs; keep it stable once set |
| Custom domain     | `wrangler.jsonc` (at deploy)  | Serves the Worker on `hpaez.link`             |

Secrets never go in the repository. Locally they live in `.dev.vars` (git-ignored; copy
`.dev.vars.example`). In production they are set with `wrangler secret put <NAME>`.

## Local development

Two equivalent ways to run the full site at `http://localhost:8787`:

- **Docker**: `docker compose up --build` builds a Debian-based Node.js image (workerd, the
  runtime behind `wrangler dev`, needs glibc), applies local migrations and starts
  `wrangler dev` with the source mounted for live reload. Local D1 data persists in the
  `wrangler-state` volume.
- **Node.js**: `npm run dev` does the same on the host.

Wrangler simulates D1 with a local SQLite file under `.wrangler/state`, so no Cloudflare
account is needed to develop.

## Testing

- **Vitest** runs everything under `tests/`, which mirrors the source tree (`tests/src/...`,
  `tests/migrations/...`), with shared helpers in `tests/support/`. Test titles start with
  `[ERROR]` or `[SUCCESS]`, errors first, enforced by `tests/conventions.test.ts`.
- **Coverage** must stay at or above 90% (statements, branches, functions, lines).
- **Pure functions** (user-agent parsing, referrer classification, capture) have unit tests.
- **Routes** are tested through `app.request()` with a D1 adapter backed by `node:sqlite`
  (`tests/support/d1.ts`). It applies the real migrations to an in-memory database, so the SQL
  under test is the SQL that runs in production.
- **CI** (`.github/workflows/quality-checks.yml`) runs lint, format check and type-check; the
  tests with coverage; and a dry-run build plus a production dependency audit, on every pull
  request. `security.yml` scans the whole history for secrets (gitleaks) and lints and audits
  the workflows (actionlint, zizmor). Dependabot keeps npm packages, actions, the Docker base
  image and CI tools up to date.
- The repository uses SHA-256 object IDs, which `actions/checkout` does not support, so the
  workflows fetch the commit with plain `git`.
- **Node.js** follows the current active LTS (26), pinned in `.node-version`, `mise.toml`, the
  Dockerfile and CI.

## Security and privacy

- **Destination URLs** are restricted to `http` and `https` when links are created _(planned
  with the admin panel)_, so a short link can never run `javascript:` or similar schemes.
- **SQL** always uses bound parameters. Column lists are constants in code, never built from
  input.
- **The admin panel** is protected by Cloudflare Access plus JWT verification in the Worker
  _(planned)_.
- **Personal data**: clicks store the visitor's raw IP address and approximate location. Treat
  the database as personal data under laws such as the GDPR: restrict access to the admin
  panel, and do not paste real visitor data into issues or logs.

## Design decisions

| Decision                           | Why                                                                                                                                          |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Cloudflare Workers + D1            | Redirects run close to the visitor; geolocation comes free with each request; no servers to maintain; the free plan covers personal traffic. |
| 302 instead of 301                 | Browsers cache 301 redirects and stop asking the server, which would hide repeat clicks and make destination changes slow to take effect.    |
| Record clicks in `waitUntil`       | The visitor is never kept waiting on a database write.                                                                                       |
| One row per click                  | Any time window or breakdown can be computed later without deciding today what to aggregate.                                                 |
| Store the raw IP and a visitor ID  | The IP is kept as requested; the salted ID gives unique-visitor counts without comparing IPs in queries.                                     |
| Flag bots instead of dropping them | Link-preview traffic is still visible for debugging, but excluded from analytics.                                                            |
| `ua-parser-js` 1.x                 | Most complete parser under the MIT license; version 2 moved to AGPL.                                                                         |
| Server-rendered admin pages        | No frontend build step; the Worker already renders HTML and the panel is small.                                                              |
| Epoch milliseconds for timestamps  | Window math is integer arithmetic and sorting is trivial.                                                                                    |
