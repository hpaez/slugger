# Roadmap

slugger is built in small, reviewable steps: one pull request per step, each merged before
the next one starts. This page tracks what each step delivers, how it is verified, and what
might come after.

**Status:** steps 1 to 4 are done; step 5 is in review. See the [architecture](ARCHITECTURE.md) for
how the pieces fit together.

## Delivery plan

| #   | Step                                         | Status    | Pull request                                  |
| --- | -------------------------------------------- | --------- | --------------------------------------------- |
| 1   | Repository foundations                       | Done      | [#1](https://github.com/hpaez/slugger/pull/1) |
| 2   | Docker setup for local development           | Done      | [#2](https://github.com/hpaez/slugger/pull/2) |
| 3   | D1 schema for links and clicks               | Done      | [#3](https://github.com/hpaez/slugger/pull/3) |
| 4   | Redirects and click capture                  | Done      | [#4](https://github.com/hpaez/slugger/pull/4) |
| 5   | Project documentation (`docs/`)              | In review |                                               |
| 6   | Internationalization and themes              | Planned   |                                               |
| 7   | Admin authentication with Cloudflare Access  | Planned   |                                               |
| 8   | Admin panel: link list                       | Planned   |                                               |
| 9   | Admin panel: create, edit, pause and delete  | Planned   |                                               |
| 10  | Analytics: time windows per link             | Planned   |                                               |
| 11  | Analytics: breakdowns, charts and CSV export | Planned   |                                               |
| 12  | Deployment guide and workflow                | Planned   |                                               |

## Steps in detail

### 1. Repository foundations

- TypeScript, Hono and Wrangler project with a `GET /healthz` endpoint.
- Vitest, Prettier, type-checking and a GitHub Actions CI workflow.
- `README.md`, `LICENSE` (MIT) and `CONTRIBUTING.md`.

**Done when** CI passes on a pull request and `npm run dev` answers `/healthz`.

### 2. Docker setup for local development

- Development `Dockerfile` and `compose.yaml` that run `wrangler dev` with live reload and
  persistent local data.

**Done when** `docker compose up --build` serves `/healthz` and the container is healthy.

### 3. D1 schema for links and clicks

- `links` and `clicks` tables, indexes and TypeScript row types.
- Local migrations applied automatically by `npm run dev` and Docker.

**Done when** schema tests pass and the local database has both tables.

### 4. Redirects and click capture

- `GET /:slug` redirects active, unexpired links with a non-cacheable 302.
- Each click is stored with IP, visitor ID, bot flag, location, network, referrer, UTM, browser,
  OS, device, in-app browser, language and privacy signals.

**Done when** a link redirects locally and its click row holds the expected metadata.

### 5. Project documentation

- `docs/ARCHITECTURE.md` and `docs/ROADMAP.md`, linked from the README.

**Done when** the README links to both and they describe the current code.

### 6. Internationalization and themes

- English and Spanish message catalogs; language chosen from `Accept-Language`, falling back
  to English, with a manual switch remembered in a cookie.
- Base admin layout with light and dark themes following `prefers-color-scheme`, with a
  manual toggle.

**Done when** the admin shell renders in both languages and both themes, with tests for
language negotiation.

### 7. Admin authentication with Cloudflare Access

- Middleware on `/admin/*` that verifies the `Cf-Access-Jwt-Assertion` JWT (signature,
  audience, issuer, expiry) against the Access team's public keys.
- Explicit opt-out for local development only.

**Done when** requests without a valid token get `403`, and tests cover valid, expired and
forged tokens.

### 8. Admin panel: link list

- Table of all links: slug, destination, created date, status, total clicks, clicks in the
  last 24 hours; search and sorting.

**Done when** the list renders with seeded data in both languages.

### 9. Admin panel: create, edit, pause and delete

- Forms with validation: slug format and uniqueness, reserved paths, `http`/`https`
  destinations only, optional title and expiry; random slug generator.
- CSRF protection on every form.

**Done when** each action works end to end and invalid input shows translated errors.

### 10. Analytics: time windows per link

- Link detail page with the ten windows (1, 2, 3, 6, 12, 24 hours; 1, 3, 6, 12 months), in
  "since creation" and "last N" readings, with clicks and unique visitors, bots excluded.

**Done when** window queries are covered by tests with clicks placed on window boundaries.

### 11. Analytics: breakdowns, charts and CSV export

- Breakdowns by country, city, referrer, browser, OS, device and language.
- Clicks-over-time chart (hourly or daily) and the latest individual clicks.
- CSV export of a link's clicks.

**Done when** the detail page shows all breakdowns and the CSV opens in a spreadsheet.

### 12. Deployment guide and workflow

- Step-by-step guide: create the D1 database, set secrets, attach `hpaez.link`, configure
  Cloudflare Access.
- Optional GitHub Actions deploy on merge to `main`.

**Done when** the guide has been followed once to deploy to production, with the owner's
approval.

## Ideas for later

Not scheduled; listed so they are not forgotten.

- **Client-side metadata**: an optional, per-link interstitial page that collects screen size
  and exact time zone with JavaScript (adds about 100 to 300 ms to the redirect).
- **QR codes** for each link.
- **Link groups or tags** to filter the panel and compare campaigns.
- **Data retention**: automatic deletion or anonymization of clicks older than a set age.
- **API tokens** to create links from scripts.
- **Rate limiting** on redirects to reduce abuse.
- **Workers Analytics Engine** for aggregates if click volume outgrows D1.
