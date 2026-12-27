# Roadmap

slugger is built in small, reviewable steps: one pull request per step, each merged before
the next one starts. This page tracks what each step delivers, how it is verified, and what
might come after.

**Status:** steps 1 to 9 are done; step 10 is in review. See the [architecture](ARCHITECTURE.md) for
how the pieces fit together.

## Delivery plan

| #   | Step                                         | Status    | Pull request                                                                                                                                      |
| --- | -------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Repository foundations                       | Done      | [#1](https://github.com/hpaez/slugger/pull/1)                                                                                                     |
| 2   | Docker setup for local development           | Done      | [#2](https://github.com/hpaez/slugger/pull/2)                                                                                                     |
| 3   | D1 schema for links and clicks               | Done      | [#3](https://github.com/hpaez/slugger/pull/3)                                                                                                     |
| 4   | Redirects and click capture                  | Done      | [#4](https://github.com/hpaez/slugger/pull/4)                                                                                                     |
| 5   | Project documentation (`docs/`)              | Done      | [#5](https://github.com/hpaez/slugger/pull/5)                                                                                                     |
| 6   | Project conventions and Node.js LTS          | Done      | [#6](https://github.com/hpaez/slugger/pull/6)                                                                                                     |
| 7   | Hexagonal architecture                       | Done      | [#8](https://github.com/hpaez/slugger/pull/8)                                                                                                     |
| 8   | Internationalization and themes              | Done      | [#9](https://github.com/hpaez/slugger/pull/9)                                                                                                     |
| 9   | Admin authentication with Cloudflare Access  | Done      | [#10](https://github.com/hpaez/slugger/pull/10)                                                                                                   |
| 10  | Admin panel: link list                       | Done      | [#11](https://github.com/hpaez/slugger/pull/11)                                                                                                   |
| 11  | Admin panel: create, edit, pause and delete  | Done      | [#12](https://github.com/hpaez/slugger/pull/12)                                                                                                   |
| 12  | Analytics: time windows per link             | Done      | [#13](https://github.com/hpaez/slugger/pull/13)                                                                                                   |
| 13  | Analytics: breakdowns, charts and CSV export | Done      | [#14](https://github.com/hpaez/slugger/pull/14)                                                                                                   |
| 14  | Deployment guide and workflow                | Done      | [#15](https://github.com/hpaez/slugger/pull/15), [#16](https://github.com/hpaez/slugger/pull/16)                                                  |
| 15  | Analytics: period filters on the link page   | Done      | [#17](https://github.com/hpaez/slugger/pull/17)                                                                                                   |
| 16  | Admin panel redesign                         | Done      | [#19](https://github.com/hpaez/slugger/pull/19), [#20](https://github.com/hpaez/slugger/pull/20), [#21](https://github.com/hpaez/slugger/pull/21) |
| 17  | Release train                                | In review |                                                                                                                                                   |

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

### 6. Project conventions and Node.js LTS

- Conventions shared with the owner's other projects: Prettier style, type-aware ESLint with
  required JSDoc, `tests/` mirroring the source tree with `[ERROR]`/`[SUCCESS]` titles, and
  90% coverage minimums.
- Quality and security workflows, Dependabot and mise tasks.
- Node.js pinned to the current active LTS (26) everywhere.

**Done when** `npm run check` and both workflows pass.

### 7. Hexagonal architecture

- `domain/` (entities, value objects, ports), `application/` (use cases) and
  `infrastructure/` (D1 repositories, HTTP routes, request metadata adapters), wired in a
  single composition root.

**Done when** the domain and use cases have no imports from infrastructure or Cloudflare APIs,
and every use case is tested with in-memory adapters.

### 8. Internationalization and themes

- English and Spanish message catalogs; language chosen from `Accept-Language`, falling back
  to English, with a manual switch remembered in a cookie.
- Base admin layout with light and dark themes following `prefers-color-scheme`, with a
  manual toggle.

**Done when** the admin shell renders in both languages and both themes, with tests for
language negotiation.

### 9. Admin authentication with Cloudflare Access

- Middleware on `/admin/*` that verifies the `Cf-Access-Jwt-Assertion` JWT (signature,
  audience, issuer, expiry) against the Access team's public keys.
- Explicit opt-out for local development only.

**Done when** requests without a valid token get `403`, and tests cover valid, expired and
forged tokens.

### 10. Admin panel: link list

- Table of all links: slug, destination, created date, status, total clicks, clicks in the
  last 24 hours; search and sorting.

**Done when** the list renders with seeded data in both languages.

### 11. Admin panel: create, edit, pause and delete

- Forms with validation: slug format and uniqueness, reserved paths, `http`/`https`
  destinations only, optional title and expiry; random slug generator.
- CSRF protection on every form.

**Done when** each action works end to end and invalid input shows translated errors.

### 12. Analytics: time windows per link

- Link detail page with the ten windows (1, 2, 3, 6, 12, 24 hours; 1, 3, 6, 12 months), in
  "since creation" and "last N" readings, with clicks and unique visitors, bots excluded.

**Done when** window queries are covered by tests with clicks placed on window boundaries.

### 13. Analytics: breakdowns, charts and CSV export

- Breakdowns by country, city, referrer, browser, OS, device and language.
- Clicks-over-time chart (hourly or daily) and the latest individual clicks.
- CSV export of a link's clicks.

**Done when** the detail page shows all breakdowns and the CSV opens in a spreadsheet.

### 14. Deployment guide and workflow

- Step-by-step guide ([DEPLOYMENT.md](DEPLOYMENT.md)): create the D1 database, set secrets,
  attach `hpaez.link`, configure Cloudflare Access.
- GitHub Actions deploy: by hand, and on every merge to `main` once turned on.

**Done when** the guide has been followed once to deploy to production, with the owner's
approval.

### 15. Analytics: period filters on the link page

- The windows become filters above the numbers: all time by default, or one window measured
  back from now or from the link's creation.
- Totals, chart, breakdowns and latest clicks all follow the picked period; the chart's bars
  fit its length.

**Done when** every window can be picked on the link page and each section shows its clicks.

### 16. Admin panel redesign

Follows an approved interactive prototype, in three pull requests:

- New palette (warm neutrals, one orange accent, ink for main actions), type scale and base
  components across every page.
- Link list: summary figures, tabs by status, a 30-day sparkline per link and copy buttons.
- Link page: a compact period bar that stays in view, key figures, chart tooltips and
  breakdowns grouped in tabs.

**Done when** every admin page follows the new design in both themes and on phones.

### 17. Release train

- Git hooks check the code before it is pushed; pull requests and merges run no GitHub Actions.
- Changes reach `main` through `lane/<topic>` branches, with unfinished work behind feature flags.
- One workflow publishes on Fridays, or by hand, with a rehearsal mode and a GitHub release.

**Done when** the first Friday run publishes a release whose notes match the changelog.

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
