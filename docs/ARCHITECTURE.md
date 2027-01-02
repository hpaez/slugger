# Architecture

This document explains how Slugger is built: the moving parts, how a request flows through
them, how data is stored, and why the main design decisions were made. It describes the
current code and marks parts that are planned but not built yet; see the
[roadmap](ROADMAP.md) for their status.

## Contents

- [Overview](#overview)
- [Layers](#layers)
- [Request flow](#request-flow)
- [Components](#components)
- [Project structure](#project-structure)
- [Data model](#data-model)
- [Click capture](#click-capture)
- [Analytics](#analytics)
- [Admin panel](#admin-panel)
- [Personal page](#personal-page)
- [Configuration](#configuration)
- [Local development](#local-development)
- [Testing](#testing)
- [Security and privacy](#security-and-privacy)
- [Design patterns](#design-patterns)
- [Design decisions](#design-decisions)

## Overview

Slugger is a single [Cloudflare Worker](https://developers.cloudflare.com/workers/) written in
TypeScript, organized as a **hexagonal architecture** (ports and adapters) following clean
architecture's dependency rule: business rules sit in the center and know nothing about HTTP,
Hono, D1 or Cloudflare; everything technical plugs in from the outside through interfaces.

It serves two kinds of traffic on the same domain:

- **Public redirects**: `https://hpaez.link/<slug>` answers with a redirect to the link's
  destination and records the click.
- **Admin panel** _(planned)_: `https://hpaez.link/admin` lists and manages links and shows
  their analytics, behind
  [Cloudflare Access](https://developers.cloudflare.com/cloudflare-one/policies/access/).

All state lives in one [D1](https://developers.cloudflare.com/d1/) database (SQLite). There are
no other servers, queues or caches.

```mermaid
flowchart LR
    visitor([Visitor]) -->|GET /slug| http

    subgraph infrastructure[Infrastructure: adapters]
        http[HTTP adapter: Hono routes]
        d1[D1 repositories]
        ua[ua-parser-js adapter]
        hash[SHA-256 visitor IDs]
        clock[System clock]
    end

    subgraph application[Application: use cases]
        resolve[ResolveRedirect]
        record[RecordClick]
    end

    subgraph domain[Domain]
        entities[Link, Slug, DestinationUrl, Click, rules, repository ports]
    end

    http --> resolve
    http --> record
    resolve --> entities
    record --> entities
    d1 -. implements ports of .-> entities
    ua -. implements ports of .-> application
    hash -. implements ports of .-> application
    clock -. implements ports of .-> application
    d1 <--> db[(D1)]
```

## Layers

| Layer          | Folder                | Contains                                                                 | May import from     |
| -------------- | --------------------- | ------------------------------------------------------------------------ | ------------------- |
| Domain         | `src/domain/`         | Entities, value objects, domain rules, domain errors, repository ports   | Domain only         |
| Application    | `src/application/`    | Use cases and the ports for technical services (clock, parsers, hashing) | Domain, application |
| Infrastructure | `src/infrastructure/` | Adapters: HTTP (Hono), D1 repositories, ua-parser-js, Web Crypto, clock  | Every layer         |
| Configuration  | `src/config/`         | Composition root that wires adapters into use cases; `Env` bindings type | Every layer         |

The rule points inward: domain and application never import infrastructure, Hono,
`ua-parser-js`, Cloudflare or Node APIs. `tests/architecture.test.ts` reads every import in
`src/` and fails when a file breaks it.

## Request flow

### Redirect

```mermaid
sequenceDiagram
    participant V as Visitor
    participant R as redirect.routes (HTTP adapter)
    participant U1 as ResolveRedirectUseCase
    participant U2 as RecordClickUseCase
    participant D as D1 repositories

    V->>R: GET /promo?utm_source=instagram
    R->>U1: execute("promo")
    U1->>D: findBySlug(Slug "promo")
    alt active and not expired
        D-->>U1: Link
        U1-->>R: found, link, resolvedAt
        R-->>V: 302 Location: destination (no-store)
        Note over R,U2: after the response, via waitUntil
        R->>U2: execute(linkId, request context)
        U2->>D: save(Click), unless over the click limit
    else invalid, unknown, paused or expired
        U1-->>R: not found
        R-->>V: 404 Not found
    end
```

1. `createApp` builds a container per request from the Worker bindings (composition root) and
   routes `GET /:slug` to `redirect.routes.ts`. Fixed routes such as `/healthz` are registered
   first, so they never collide with slugs.
2. `ResolveRedirectUseCase` parses the slug (`Slug.parse`: invalid or reserved slugs resolve to
   "not found"), loads the link through the `LinkRepository` port and asks the entity
   `link.canRedirectAt(now)`. Unknown, paused and expired links all answer the same 404.
3. The visitor gets a `302` with `Cache-Control: private, no-store, max-age=0` and
   `X-Robots-Tag: noindex`.
4. Inside `ctx.waitUntil`, after the response: `toClickRequestContext` translates the Workers
   `Request` (headers, URL, `request.cf`) into plain data, and `RecordClickUseCase` builds and
   saves the `Click`. A failure is logged and never affects the visitor.

## Components

| Component                                        | Location                                           | Role                                                                  |
| ------------------------------------------------ | -------------------------------------------------- | --------------------------------------------------------------------- |
| `Slug`                                           | `domain/link/slug.ts`                              | Value object: format rules, reserved words, case-insensitive equality |
| `DestinationUrl`                                 | `domain/link/destination-url.ts`                   | Value object: absolute http(s) URLs only                              |
| `Link`                                           | `domain/link/link.ts`                              | Entity: redirect rules (`canRedirectAt`, `isExpiredAt`, `statusAt`)   |
| `Click`                                          | `domain/click/types/click.types.ts`                | A visit with geo, network, source, client and privacy groups          |
| Referrer classifier                              | `domain/click/referrer-classifier.ts`              | Referrer host and traffic type (direct, social, search, email, other) |
| Client detection                                 | `domain/click/client-detection.ts`                 | Bot detection, in-app browsers, preferred language                    |
| `LinkRepository`, `ClickRepository`              | `domain/*/*.repository.ts`                         | Ports: storage                                                        |
| `Clock`, `UserAgentParser`, `VisitorIdGenerator` | `application/ports/`                               | Ports: technical services                                             |
| `ResolveRedirectUseCase`                         | `application/link/resolve-redirect.use-case.ts`    | Finds where a slug redirects right now                                |
| `RecordClickUseCase`                             | `application/click/record-click.use-case.ts`       | Builds a click from request data and stores it                        |
| `ListLinksUseCase`, `LinkListQuery`              | `application/link/`, `application/ports/`          | Admin list: defaults, status, and the read-model port it queries      |
| Link management use cases                        | `application/link/`                                | Get, create, update, pause or resume, and delete a link               |
| Time windows and periods                         | `domain/analytics/`                                | The ten windows, the period picked on the link page and its range     |
| `GetLinkAnalyticsUseCase`, `ClickCountQuery`     | `application/analytics/`, `application/ports/`     | A link's clicks in a period, through the count read-model port        |
| `SlugGenerator`, `RandomSlugGenerator`           | `application/ports/`, `infrastructure/crypto/`     | Port and adapter: random 7-character slugs without look-alikes        |
| `AuthenticateAdminUseCase`                       | `application/admin/`                               | Who is signed in, through the `AccessTokenVerifier` port              |
| D1 repositories and queries                      | `infrastructure/persistence/d1/`                   | Adapters: SQL and row mapping                                         |
| Access token verifiers                           | `infrastructure/auth/`                             | Adapters: jose JWT checks, plus fail-closed and local-only variants   |
| `UaParserJsUserAgentParser`                      | `infrastructure/user-agent/`                       | Adapter: ua-parser-js 1.x                                             |
| `Sha256VisitorIdGenerator`                       | `infrastructure/crypto/`                           | Adapter: salted SHA-256 with Web Crypto                               |
| `ClickLimiter`, `CloudflareClickLimiter`         | `application/ports/`, `infrastructure/rate-limit/` | Port and adapter: clicks stored per visitor network and minute        |
| `SystemClock`                                    | `infrastructure/clock/`                            | Adapter: wall clock                                                   |
| HTTP adapter                                     | `infrastructure/http/`                             | Hono app, routes, `Request` to `ClickRequestContext` translation      |
| Composition root                                 | `config/container.ts`                              | Chooses the adapter for each port                                     |
| Admin panel                                      | `infrastructure/http/admin/`, `i18n/`              | Panel routes, middleware, JSX pages and translations                  |
| Personal page                                    | `infrastructure/http/home/`, `config/profile.ts`   | The owner's links page at `/`, from the profile in the config         |

## Project structure

```
.
├── .github/
│   ├── actions/                      # Shared CI steps (install dependencies)
│   ├── workflows/                    # Deploy, the on-demand release
│   └── dependabot.yml                # Automated dependency updates
├── docs/
│   ├── ARCHITECTURE.md               # This document
│   └── ROADMAP.md                    # Delivery plan and status
├── migrations/                       # D1 schema, applied in order
├── public/                           # Static assets served by Cloudflare (admin CSS and JS)
├── scripts/                          # Release plan, run by the Deploy workflow
├── src/
│   ├── domain/                       # Business rules; no framework or runtime imports
│   │   ├── analytics/                # Time windows, periods and ranges
│   │   ├── shared/errors.ts          # DomainError and its subclasses
│   │   ├── link/                     # Slug, DestinationUrl, Link, LinkRepository port
│   │   └── click/                    # Click types, referrer and client rules, ClickRepository port
│   ├── application/                  # Use cases; depends on the domain only
│   │   ├── ports/                    # Clock, SlugGenerator, LinkListQuery and other ports
│   │   ├── link/                     # Redirect, list and link management use cases
│   │   ├── analytics/                # Link statistics, insights and export use cases
│   │   └── click/                    # RecordClickUseCase and its input types
│   ├── infrastructure/               # Adapters to the outside world
│   │   ├── http/                     # Hono app, routes, request translation
│   │   │   ├── admin/                # Panel routes, middleware and JSX views
│   │   │   └── home/                 # Personal page at / and its JSX view
│   │   ├── i18n/                     # Message catalogs, language negotiation, dates and time zones
│   │   ├── persistence/d1/           # D1 repositories and row types
│   │   ├── user-agent/               # ua-parser-js adapter
│   │   ├── crypto/                   # Visitor ID hashing, random slugs
│   │   └── clock/                    # System clock
│   ├── config/                       # Composition root, Env type, feature flags and the owner's profile
│   └── index.ts                      # Worker entry point
├── tests/
│   ├── src/                          # Mirrors src/, one test file per source file
│   ├── migrations/                   # Schema tests
│   ├── support/                      # D1 adapter on node:sqlite, in-memory fakes, fixtures
│   ├── architecture.test.ts          # Enforces the dependency rule between layers
│   ├── conventions.test.ts           # Enforces the test title conventions
│   └── vitest.config.mts             # Test and coverage configuration
├── compose.yaml, Dockerfile          # Local development environment
├── bunfig.toml, .prettierrc          # Lint rules and format options
├── mise.toml, .node-version          # Tool versions and tasks
└── wrangler.jsonc                    # Worker and D1 configuration
```

Naming: files are kebab-case and say what they hold with a suffix (`*.use-case.ts`,
`*.repository.ts`, `*.types.ts`); shared types live in a `types/` folder next to the code that
owns them.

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

`toClickRequestContext` (HTTP adapter) reads the request, and `RecordClickUseCase` turns it
into a `Click`. Each field comes from one of these sources (column names as stored in D1):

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
- **Text limits**: what the visitor writes is shortened before it is stored: UTM values and
  `Accept-Language` to 256 characters, Client Hints to 128, the user agent to 1,024, and the
  referrer and the query string to 2,048 (`click-text-limits.ts`).

- **Click limit**: `RecordClickUseCase` asks the `ClickLimiter` port before storing. On Cloudflare
  it is a rate limiting binding (`CLICK_RATE_LIMITER` in `wrangler.jsonc`): 30 clicks a minute per
  IPv4 address or IPv6 /64 network, counted approximately in each Cloudflare location. Clicks over
  it are not stored, but the visitor is always redirected. It slows down a flood from one network;
  one from many networks needs Cloudflare's own rules.

## Analytics

Because every click keeps its exact time, any span is computed at query time; nothing is
pre-aggregated. The link page (`GET /admin/links/:id`) reports on one **period** the admin
picks in a row of filters above the numbers. By default the period is the link's whole life;
the filters offer ten windows (1, 2, 3, 6, 12 and 24 hours; 1, 3, 6 and 12 months, where a
month is 30 days and 12 months is 365 days), each measured in one of two ways:

- **Most recent** (`?window=24h`): clicks within the N hours or months before now,
  `[now - N, now]`.
- **Since creation** (`?window=24h&anchor=creation`): clicks within the first N hours or
  months of the link's life, `[created_at, created_at + N)`. A window the link has not lived
  through yet is marked as in progress, because its count can still grow.

Every part of the page follows the period: the totals, the chart, the breakdowns and the
latest clicks. The totals also show the all-time figures when a window is picked.

```mermaid
flowchart LR
    P[?window & anchor] --> R[resolvePeriod]
    R -->|range| A[GetLinkAnalyticsUseCase]
    R -->|range| I[GetLinkInsightsUseCase]
    A --> Q[ClickCountQuery port]
    I --> N[ClickInsightsQuery port]
    Q --> C[(clicks)]
    N --> C
```

- The windows, periods and range rules are domain code (`domain/analytics/time-window.ts`
  and `domain/analytics/period.ts`): every range includes its start and excludes its end, so a
  click exactly on a boundary is counted once, in the later window. A period is cut to the
  link's life: a recent window never starts before the link was created, and a since-creation
  window never ends after now.
- `GetLinkAnalyticsUseCase` resolves the period and asks the `ClickCountQuery` read model for
  two ranges at once: the link's whole life and the period.
- `D1ClickCountQuery` answers with one statement: a pair of conditional aggregates per range
  (`COUNT(CASE WHEN ...)` and `COUNT(DISTINCT CASE WHEN ... THEN visitor_id END)`) over the
  link's clicks, limited to the span that covers every range so the `(link_id, clicked_at)`
  index serves it. D1 binds at most 100 parameters per statement, which caps one call at 48
  ranges.

`GetLinkInsightsUseCase` reads the rest of the page for the same range, through the
`ClickInsightsQuery` read model:

- **Clicks over time**: a bar chart whose bars fit the span (`bucketSizeFor`): 2 to 30 minutes
  for windows up to a day, an hour up to three days, a day up to three months, a week up to a
  year and 30 days beyond. D1 counts clicks per interval since the epoch; for bars of a day or
  more it counts per hour and the HTTP layer adds hours up into days in `ADMIN_TIME_ZONE`
  (`views/timeline.ts`), so a day starts at local midnight. Time zones with half-hour offsets
  are approximated to the hour. The chart is SVG drawn on the server: no JavaScript, which
  keeps the strict Content Security Policy. Hovering a bar shows its tooltip, drawn in SVG
  above the plot and revealed with CSS (bars also keep a native `<title>`), axis labels are
  thinned out so they never overlap, and a "show as a table" section repeats the numbers for
  screen readers.
- **Breakdowns** of the human clicks by country, city, referrer, browser, operating system,
  device and language: the 10 most common values of each, with clicks and a bar for their
  share. The seven `GROUP BY` statements go to D1 in one `batch` call. Country codes and
  language tags are named in the page language with `Intl.DisplayNames`, with a flag built
  from regional indicator symbols. Countries get their own card; the other dimensions share
  one card whose tabs are radio buttons styled with CSS, so switching needs no JavaScript.
- **Key figures**: clicks, unique visitors, the top country with its share, and the bot
  clicks (one `COUNT` with `is_bot = 1`), which every other figure leaves out.
- **Latest clicks**: the 20 most recent, bots included and marked, with how long ago they
  happened (exact time on hover), location, source, browser and device, and the IP address.
- **CSV export** (`GET /admin/links/:id/clicks.csv`): every click with every column, bots
  included, oldest first. `ExportClicksUseCase` reads pages of 500 clicks by identifier
  (keyset pagination) and the response streams them, so memory stays flat however many
  clicks a link has. The file starts with a UTF-8 byte order mark so spreadsheets read
  accents correctly. Text that a spreadsheet would run as a formula (starting with a tab, a
  line break, or `=`, `+`, `-` or `@` after any blanks) gets a leading apostrophe, because visitors control
  values such as the referrer and the user agent.

## Admin panel

Server-rendered HTML pages from the same Worker under `/admin`, written with Hono JSX (output
is escaped by default). The panel is a driving adapter like the redirect route: its code lives
in `src/infrastructure/http/admin/` and only calls use cases.

```mermaid
flowchart LR
    R[Request /admin/*] --> F{File in public/?}
    F -- yes --> A[Static asset, served by Cloudflare]
    F -- no --> S[Worker: security headers]
    S --> X[Access JWT check]
    X --> O[CSRF origin check]
    O --> W{Language switch?}
    W -- yes --> C[Set cookie, redirect back]
    W -- no --> L[Locale middleware]
    L --> T[CSRF token check on POST]
    T --> P[Page or action: Layout + view]
```

- **Link list** (`GET /admin`): `ListLinksUseCase` asks the `LinkListQuery` read model for
  every link with its total clicks, clicks in the last 24 hours and clicks per day over the
  last 30 days, bots excluded. D1 gets two statements in one `batch`: an aggregate query
  (`LEFT JOIN clicks ... GROUP BY`) and one pass over the last 30 days grouped by link and
  day. `?q=` searches the slug, title and destination (LIKE wildcards in the text are
  escaped); `?sort=created|slug|clicks|recent` and `?dir=asc|desc` order it, with each
  column's natural direction as the default. Only whitelisted column names reach the SQL.
  Each row shows its status (active, paused or expired, from `Link.statusAt`), a 30-day
  sparkline drawn on the server, a copy button and an action menu (a `<details>` element, so
  it works without a script). `?status=` keeps one state; because a state depends on the
  clock, the use case filters after the query and counts every state for the tabs. Above
  the table, a summary adds up clicks in the last day and month and names the busiest link;
  it hides while searching. Dates use `ADMIN_TIME_ZONE`. On narrow screens the table turns
  into one card per link.
- **Link management** (`/admin/links`, in `link-management.routes.tsx`):

  | Route                                 | Does                                          |
  | ------------------------------------- | --------------------------------------------- |
  | `GET /:id`                            | Statistics, see [Analytics](#analytics)       |
  | `GET /:id/clicks.csv`                 | CSV export of every click                     |
  | `GET /new`, `POST /`                  | Create form, and create                       |
  | `GET /:id/edit`, `POST /:id`          | Edit form, and save                           |
  | `POST /:id/pause`, `/:id/resume`      | Pause or resume                               |
  | `GET /:id/delete`, `POST /:id/delete` | Confirmation page, and delete with its clicks |

  Every change is a `POST` that answers `303` to the list with a `?notice=` banner, so a
  reload never repeats it. Invalid input answers `422` with the form, the typed values and
  one translated message per field; a missing link shows a `404` page. The use cases collect
  every field's problem at once (`link-fields.ts`) into a `LinkValidationError`. Rules:
  the slug format and reserved words of `Slug`, uniqueness ignoring case (the database's
  unique index decides, so two admins cannot race), `http`/`https` destinations up to 2,048
  characters, a title up to 120 characters, and an expiry in the future. An empty slug gets a
  random one, retried up to five times on a collision. The slug cannot change after creation,
  because it may already be printed or shared; an existing expiry that has passed may stay as
  it is while other fields change. Expiry times are typed and shown in `ADMIN_TIME_ZONE`.

- **CSRF protection** in two layers, both before any route runs: `hono/csrf` rejects form
  posts whose `Origin` (or `Sec-Fetch-Site`) is not this site, and a double-submit token
  (`csrf.middleware.ts`) requires every post to carry the random token from the
  `slugger_csrf` cookie (`HttpOnly`, `SameSite=Strict`, scoped to `/admin`) in a hidden
  `_csrf` field, compared in constant time. Either failure answers `403`.
- **Internationalization**: English and Spanish catalogs in `src/infrastructure/i18n/catalogs/`.
  `en.ts` defines the keys and the `Messages` type forces `es.ts` to provide every one of them;
  a test also checks that both use the same `{placeholders}`. The locale comes from the
  `slugger_locale` cookie when the user picked one with the EN/ES switch, otherwise from
  `Accept-Language` (quality values honored, `es-CL` matches `es`), with English as the
  fallback. Numbers and dates use `Intl` with the active locale.
- **Language switch**: `GET /admin/locale/:locale?next=/admin/...` stores the choice in an
  `HttpOnly`, `SameSite=Lax` cookie scoped to `/admin` and redirects back. `next` must be a
  path inside the panel, which prevents open redirects.
- **Static assets**: the stylesheet, the theme script and `admin.js` (copy buttons and
  closing action menus; copy buttons stay hidden until it runs) are plain files in
  `public/admin/assets/`. Wrangler's `assets` setting has Cloudflare serve them directly,
  without running the Worker; `public/_headers` gives them a one-hour cache and `nosniff`.
- **Themes**: colors are CSS variables. The light palette is the default; the dark palette
  applies through `prefers-color-scheme` or an explicit `data-theme` on `<html>`. The theme
  selector (System, Light, Dark) stores its choice in `localStorage`; `theme.js` loads in
  `<head>` so the saved theme applies before the first paint.
- **Security headers** on every panel response: a strict Content Security Policy
  (`'self'` only, no inline scripts or styles) and `frame-ancestors 'none'`. Pages are
  `private, no-store` with `Vary: Accept-Language, Cookie`.
- **Authentication** in two layers:
  1. **Cloudflare Access** sits in front of `hpaez.link/admin*` and asks for sign-in (for
     example a one-time code by email) before the request reaches the Worker. It is free for
     up to 50 users.
  2. **The Worker verifies the token** Access adds in the `Cf-Access-Jwt-Assertion` header
     (`access.middleware.ts` → `AuthenticateAdminUseCase` → `JoseAccessTokenVerifier`):
     RS256 signature against the team's public keys (fetched from
     `/cdn-cgi/access/certs` and cached; rotation is handled by key ID), issuer, audience
     (the application's AUD tag), expiry and not-before. A request that reaches the Worker
     without passing through Access, such as one to the `workers.dev` address, gets `403`.

  The composition root picks the verifier from the configuration. Without both
  `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` every token is refused, so a missing setting locks
  the panel rather than opening it. `ADMIN_AUTH=disabled` skips sign-in for local
  development, and the middleware honors it only for `localhost`, `127.0.0.1` and `[::1]`.
  `wrangler dev` runs with `--infer-origin-from-routes=false` so the Worker sees the host each
  request was really sent to; a website that points its own domain at the developer's computer
  (DNS rebinding) is refused. A client on the network could still forge that host, so Docker
  publishes the development port on `127.0.0.1` only; do not open it to the network.
  The signed-in email and a sign-out link (`/cdn-cgi/access/logout`) are shown in the footer.

## Personal page

`GET /` renders the owner's page (name, headline, bio, skills, links and featured projects)
from `PROFILE` in `src/config/profile.ts`. It is in Spanish at `/` and in English at
`/?lang=en` (an ES/EN switch in the footer links the two; the browser's language is not used),
so each language has its own URL to share and cache, with `canonical` and `hreflang` links. Every
link points at a short link on the same host (`/github`, `/nolva`), so the destinations live
in the database and each visit is recorded and shows in the panel like any other click; the
slugs have to be created in the panel. The page runs no scripts: its policy is
`default-src 'none'` plus same-origin styles and images, the theme follows
`prefers-color-scheme`, and the response is cacheable for five minutes.
The stylesheet is `public/assets/home.css`; `assets` is a reserved slug, and the icons at the
root (`/favicon.svg`, `/favicon.ico`, `/apple-touch-icon.png`) contain a dot, which slugs
cannot.

## Configuration

| Setting              | Where                         | Purpose                                                            |
| -------------------- | ----------------------------- | ------------------------------------------------------------------ |
| `DB`                 | `wrangler.jsonc` (D1 binding) | Links and clicks database                                          |
| `CLICK_RATE_LIMITER` | `wrangler.jsonc` (rate limit) | Clicks stored per visitor network and minute                       |
| `VISITOR_ID_SALT`    | Secret (`.dev.vars` locally)  | Salt for visitor IDs; keep it stable once set                      |
| `ACCESS_TEAM_DOMAIN` | Secret                        | Access team domain, e.g. `team.cloudflareaccess.com`               |
| `ACCESS_AUD`         | Secret                        | AUD tag of the Access application that protects `/admin`           |
| `ADMIN_AUTH`         | `.dev.vars` only              | `disabled` skips sign-in on the local machine                      |
| `ADMIN_TIME_ZONE`    | Secret (`.dev.vars` locally)  | Time zone for panel dates, e.g. `America/Santiago`; UTC by default |
| `FEATURE_FLAGS`      | Secret (`.dev.vars` locally)  | Unfinished features to turn on; all off by default                 |
| Custom domain        | `wrangler.jsonc` (at deploy)  | Serves the Worker on `hpaez.link`                                  |

Secrets never go in the repository. Locally they live in `.dev.vars` (git-ignored; copy
`.dev.vars.example`). In production they are set with `wrangler secret put <NAME>`. The
Access settings and the time zone are not confidential, but keeping them as secrets leaves
account-specific values out of the repository, and secrets survive every deploy. See
[Deployment](DEPLOYMENT.md).

## Local development

Two equivalent ways to run the full site at `http://localhost:8787`:

- **Docker**: `docker compose up --build` builds a Debian-based Node.js image (workerd, the
  runtime behind `wrangler dev`, needs glibc), applies local migrations and starts
  `wrangler dev` with the source mounted for live reload. Local D1 data persists in the
  `wrangler-state` volume.
- **Node.js**: `npm run dev` does the same on the host.

Wrangler simulates D1 with a local SQLite file under `.wrangler/state`, so no Cloudflare
account is needed to develop. `npm run db:seed:local` (or `docker compose exec app npm run
db:seed:local`) loads six sample links in every status with about a thousand clicks spread
over their lives, from [`seeds/development.sql`](../seeds/development.sql). It can run again
at any time: it replaces only the sample links.

## Testing

- **Vitest** runs everything under `tests/`, which mirrors the source tree, with shared helpers
  in `tests/support/`. Test titles start with `[ERROR]` or `[SUCCESS]`, errors first, enforced
  by `tests/conventions.test.ts`.
- **Each layer is tested at its own level**:
  - domain: plain unit tests of value objects, entities and rules;
  - application: use cases with in-memory repositories and a fixed clock
    (`tests/support/fakes.ts`), no database;
  - infrastructure: D1 repositories against real SQL through a small D1 adapter on
    `node:sqlite` that applies the real migrations (`tests/support/d1.ts`), and routes through
    `app.request()`, including a failing click write.
- **Architecture**: `tests/architecture.test.ts` fails if an inner layer imports an outer one
  or a framework.
- **Coverage** must stay at or above 90% (statements, branches, functions, lines).
- **Git hooks** (husky, turned on by `npm ci`) format the staged files on commit, and run types,
  lint, tests with coverage and the production dependency audit on push. Pull requests and
  merges run nothing on GitHub.
- **Deploy** (`.github/workflows/deploy.yml`), the only workflow, runs on demand.
  `scripts/release-plan.ts` compares `main` with the last release tag and takes the notes from
  `CHANGELOG.md`; the workflow then repeats every check, adds the build, the secret scan of the
  whole history (gitleaks) and the audit of the workflow (actionlint, zizmor), and publishes. See
  [CONTRIBUTING.md](../CONTRIBUTING.md#releases).
- **Dependabot** keeps npm packages, actions, the Docker base image and CI tools up to date.
- The repository uses SHA-256 object IDs, which `actions/checkout` does not support, so the
  workflow fetches the commit with plain `git`.
- **Node.js** follows the current active LTS (26), pinned in `.node-version`, `mise.toml`, the
  Dockerfile and CI.

## Security and privacy

- **Destination URLs** are restricted to `http` and `https` when links are created or edited,
  so a short link can never run `javascript:` or similar schemes.
- **Forms** are protected against CSRF by an origin check plus a double-submit token. See
  [Admin panel](#admin-panel).
- **SQL** always uses bound parameters. Column lists are constants in code, never built from
  input.
- **The admin panel** is protected by Cloudflare Access plus JWT verification in the Worker,
  and fails closed when Access is not configured. See [Admin panel](#admin-panel).
- **Personal data**: clicks store the visitor's raw IP address and approximate location. Treat
  the database as personal data under laws such as the GDPR: restrict access to the admin
  panel, and do not paste real visitor data into issues or logs.

## Design patterns

| Pattern                                | Where                                                                                     | Why                                                                   |
| -------------------------------------- | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Ports and adapters                     | Ports in `domain/` and `application/ports/`, adapters in `infrastructure/`                | Swap D1, the parser or the clock without touching rules               |
| Use case (application service)         | `*.use-case.ts`                                                                           | One class per user intention, with an `execute` method                |
| Value object                           | `Slug`, `DestinationUrl`                                                                  | Invalid values cannot exist once created                              |
| Entity                                 | `Link`                                                                                    | Keeps its own rules (`canRedirectAt`)                                 |
| Repository                             | `LinkRepository`, `ClickRepository`                                                       | Storage behind a collection-like interface                            |
| Data mapper                            | `toLink`, `toColumns` in the D1 adapters                                                  | Rows and domain objects evolve independently                          |
| Composition root, dependency injection | `config/container.ts`, `createApp(containerFactory)`                                      | One place decides the wiring; tests inject their own                  |
| Strategy                               | Ordered rules in `referrer-classifier.ts`                                                 | Add a traffic type by adding a rule                                   |
| Factory method                         | `Slug.create`, `Link.draft`, `Link.fromProps`                                             | Validated construction with intention-revealing names                 |
| Null object                            | `RejectingAccessTokenVerifier`, `DevelopmentAccessTokenVerifier`, `UnlimitedClickLimiter` | Fail closed, skip sign-in locally or store every click, without `if`s |
| Read model (query port)                | `LinkListQuery`, `ClickCountQuery` and their D1 adapters                                  | Lists join and count in SQL instead of loading entities               |
| Post/Redirect/Get                      | `link-management.routes.tsx`                                                              | A reload or back button never repeats a change                        |
| Notification (error collection)        | `link-fields.ts`, `LinkValidationError`                                                   | Show every invalid field at once, not one per submit                  |
| Iterator (async generator)             | `ExportClicksUseCase`, `clicksCsv`                                                        | Stream any number of clicks with flat memory                          |
| Tagged result                          | `RedirectResolution` (`found: true` or `false`)                                           | Expected outcomes are values, not exceptions                          |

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
