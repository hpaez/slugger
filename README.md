<div align="center">

# 🔗 Slugger

**A self-hosted URL shortener with click analytics, in English and Spanish**

Short links on your own domain, an admin panel to manage them and a page of statistics for
every link, all on Cloudflare's free tier.

[Architecture](docs/ARCHITECTURE.md) · [Deployment guide](docs/DEPLOYMENT.md) ·
[Roadmap](docs/ROADMAP.md) · [Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md)

[![Quality Checks](https://github.com/hpaez/slugger/actions/workflows/quality-checks.yml/badge.svg)](https://github.com/hpaez/slugger/actions/workflows/quality-checks.yml)
[![Security](https://github.com/hpaez/slugger/actions/workflows/security.yml/badge.svg)](https://github.com/hpaez/slugger/actions/workflows/security.yml)
[![Deploy](https://github.com/hpaez/slugger/actions/workflows/deploy.yml/badge.svg)](https://github.com/hpaez/slugger/actions/workflows/deploy.yml)
![Node.js](https://img.shields.io/badge/node-26_LTS-339933?logo=node.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![Hono](https://img.shields.io/badge/Hono-5-E36002?logo=hono&logoColor=white)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers_%2B_D1-F38020?logo=cloudflare&logoColor=white)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE.md)

[Features](#-features) •
[Getting started](#-getting-started) •
[Configuration](#%EF%B8%8F-configuration) •
[Deployment](#-deployment) •
[Development](#-development) •
[Contributing](#-contributing)

</div>

---

## ✨ Features

- 🔗 **Short links on your own domain**: `https://hpaez.link/launch` redirects (HTTP 302) to
  any URL. Slugs are case-insensitive, and a link can be paused or set to expire.
- 📊 **Every click recorded**: time, country, region, city, coordinates, time zone, ISP and
  ASN, referrer and UTM parameters, browser and version, operating system, device, language,
  IP address and bot detection, as much as the request carries.
- ⏱️ **Period filters**: each link's page can show all time, or 1, 2, 3, 6, 12 or 24 hours or
  1, 3, 6 or 12 months, counted back from now or from the link's creation.
- 📈 **Statistics page**: clicks and unique visitors, clicks over time, top countries, cities,
  referrers, browsers, operating systems, devices and languages, the latest clicks, and a CSV
  export of every click.
- 🙋 **Personal page**: the domain's root (`https://hpaez.link/`) is a links page about the
  owner, set in `src/config/profile.ts`. Its links are short links too, so every visit is
  counted.
- 🗂️ **Admin panel**: list, search, create, edit, pause and delete links, with a 30-day
  sparkline per link and copy buttons.
- 🔐 **Signed in with [Cloudflare Access](https://developers.cloudflare.com/cloudflare-one/policies/access/)**:
  the panel has no passwords of its own; the Worker checks Access's signed token on every
  request.
- 🤖 **Bots kept apart**: link previews from WhatsApp, Slack, social networks and crawlers are
  stored and marked, but left out of the figures.
- 🌐 **English and Spanish**: the panel follows the browser's language, with light, dark or
  system theme.
- 🛡️ **Strict by default**: a Content Security Policy with no inline scripts or styles, CSRF
  protection and no tracking scripts. The panel's charts are SVG drawn on the server.

## 🧱 Tech stack

|              |                                                                                       |
| ------------ | ------------------------------------------------------------------------------------- |
| **Runtime**  | [Cloudflare Workers](https://developers.cloudflare.com/workers/) with static assets   |
| **Language** | TypeScript, clean (hexagonal) architecture                                            |
| **Web**      | [Hono](https://hono.dev) with server-rendered JSX, no client framework                |
| **Database** | [Cloudflare D1](https://developers.cloudflare.com/d1/) (SQLite), versioned migrations |
| **Auth**     | Cloudflare Access, tokens verified with [jose](https://github.com/panva/jose)         |
| **Clients**  | [ua-parser-js](https://github.com/faisalman/ua-parser-js) for browser, OS and device  |
| **Tests**    | [Vitest](https://vitest.dev) with 90% coverage minimums, D1 tested on `node:sqlite`   |
| **Tooling**  | Wrangler, ESLint, Prettier, [mise](https://mise.jdx.dev), Docker, Dependabot          |
| **Delivery** | GitHub Actions: checks and security scans on every pull request, deploy to Cloudflare |

## 🚀 Getting started

### Prerequisites

- The current active LTS of [Node.js](https://nodejs.org) (26, pinned in `.node-version` and
  `mise.toml`), or [mise](https://mise.jdx.dev), which installs it: `mise install`.
- Or only [Docker](https://docs.docker.com/get-docker/) with Docker Compose v2.

No Cloudflare account is needed to run it locally: Wrangler emulates the Worker and D1.

### With Node.js

```bash
git clone https://github.com/hpaez/slugger.git
cd slugger
npm ci
cp .dev.vars.example .dev.vars
npm run dev
npm run db:seed:local   # optional: sample links and clicks
```

The site runs at <http://localhost:8787> and the panel at <http://localhost:8787/admin>.
`curl http://localhost:8787/healthz` answers `{"status":"ok"}`.

### With Docker

```bash
cp .dev.vars.example .dev.vars
docker compose up --build
```

The container runs `wrangler dev` with the source mounted, so edits reload the Worker, and
keeps the local database in the `wrangler-state` volume.

| Command                            | What it does                                  |
| ---------------------------------- | --------------------------------------------- |
| `docker compose up -d`             | Start in the background                       |
| `docker compose logs -f`           | Follow the Worker logs                        |
| `docker compose exec app npm test` | Run the tests inside the container            |
| `docker compose down`              | Stop the environment (keeps data)             |
| `docker compose down -v`           | Stop and delete local data and `node_modules` |

> **Windows:** if edits don't reload the Worker, clone the repository inside WSL 2 (for
> example `~/projects/slugger`) rather than under `C:\`.

## ⚙️ Configuration

Locally the settings live in `.dev.vars` (git-ignored, copied from `.dev.vars.example`). In
production they are Worker secrets, set with `npx wrangler secret put <NAME>` or by the Deploy
workflow.

| Variable             | Required | Description                                                                     |
| -------------------- | :------: | ------------------------------------------------------------------------------- |
| `VISITOR_ID_SALT`    |    ✅    | Secret mixed into the anonymous visitor IDs; keep it stable once set            |
| `ACCESS_TEAM_DOMAIN` |    ✅    | Cloudflare Access team domain, e.g. `your-team.cloudflareaccess.com`            |
| `ACCESS_AUD`         |    ✅    | Audience (AUD) tag of the Access application that protects `/admin`             |
| `ADMIN_TIME_ZONE`    |          | IANA time zone for dates in the panel, e.g. `America/Santiago` (UTC by default) |
| `ADMIN_AUTH`         |          | `disabled` turns sign-in off; honored only for requests to `localhost`          |

Without both Access settings the panel answers `403`, except on `localhost` with
`ADMIN_AUTH=disabled`. The D1 database ID and the custom domain are committed in
`wrangler.jsonc`.

## 🌍 Deployment

The [deployment guide](docs/DEPLOYMENT.md) covers it step by step: create the D1 database,
point your domain at the Worker, put the panel behind Cloudflare Access and deploy, by hand
or from GitHub Actions.

| Workflow           | When                                                         | What it does                                                                                                                                           |
| ------------------ | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Quality Checks** | Every pull request                                           | Type-check, lint, Prettier, tests with coverage, build and `npm audit`                                                                                 |
| **Security**       | Every pull request                                           | [gitleaks](https://github.com/gitleaks/gitleaks), [actionlint](https://github.com/rhysd/actionlint) and [zizmor](https://github.com/zizmorcore/zizmor) |
| **Provision**      | By hand, once                                                | Finds or creates the `slugger` D1 database and prints its ID                                                                                           |
| **Deploy**         | By hand, or every merge to `main` with `DEPLOY_ON_PUSH=true` | Type-checks and tests, applies migrations, deploys and sets the Worker secrets                                                                         |

The Deploy workflow uses the `production` environment, with the `CLOUDFLARE_API_TOKEN` and
`CLOUDFLARE_ACCOUNT_ID` secrets and the `ADMIN_TIME_ZONE`, `ACCESS_TEAM_DOMAIN` and
`ACCESS_AUD` variables.

## 🧑‍💻 Development

| npm script                                  | Description                                                |
| ------------------------------------------- | ---------------------------------------------------------- |
| `npm run dev`                               | Apply local migrations and run the Worker with live reload |
| `npm run db:migrate:local`                  | Apply pending D1 migrations to the local database          |
| `npm run db:seed:local`                     | Load sample links and clicks into the local database       |
| `npm run build`                             | Bundle the Worker into `dist/` without deploying           |
| `npm run deploy`                            | Apply production migrations and deploy the Worker          |
| `npm test` · `npm run test:watch`           | Run the tests once or in watch mode                        |
| `npm run test:coverage`                     | Run the tests and check the 90% coverage minimums          |
| `npm run typecheck`                         | Type-check the sources and the tests                       |
| `npm run lint`                              | Lint with ESLint                                           |
| `npm run prettify` · `npm run format:check` | Format with Prettier, or only check                        |
| `npm run check`                             | Everything a pull request must pass                        |

Every script also has a [mise](https://mise.jdx.dev) task: `mise tasks` lists them and
`mise run check` runs everything a pull request must pass.

To change the schema, create the next migration with
`npx wrangler d1 migrations create DB <description>`; never edit one that has been merged.

### Project structure

```
slugger/
├── .github/workflows/    # Quality checks, security scans, provision and deploy
├── docs/                 # Architecture, deployment guide and roadmap
├── migrations/           # D1 schema, one numbered SQL file per change
├── public/               # Static assets: admin CSS and JS, security headers
├── seeds/                # Sample data for local development
├── src/
│   ├── domain/           # Links, clicks and analytics rules, no I/O
│   ├── application/      # Use cases and the ports they need
│   ├── infrastructure/
│   │   ├── http/         # Hono app: redirects, health check and the admin panel (JSX views)
│   │   ├── persistence/  # D1 adapters for the ports
│   │   ├── auth/         # Cloudflare Access token verification
│   │   ├── i18n/         # English and Spanish catalogs and formatters
│   │   └── …             # Clock, hashing and user agent parsing
│   ├── config/           # Composition root: wires adapters into use cases
│   └── index.ts          # Worker entry point
├── tests/                # Vitest tests, mirroring src/
├── compose.yaml          # Local environment in Docker
└── wrangler.jsonc        # Worker, D1 binding, assets and custom domain
```

[ARCHITECTURE.md](docs/ARCHITECTURE.md) explains the layers, the request flow, the data model,
how clicks are captured and the design decisions.

## 🤝 Contributing

Bug reports and pull requests are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) covers the
setup, the checks and the project rules. In short: code and docs in English, every visible
text in both languages, tests mirroring `src/` with error cases first, small pull requests and
green CI.

## 🔒 Security

No secret lives in this repository: Cloudflare credentials are GitHub environment secrets and
the Worker's settings are Worker secrets. Report security problems privately to the
maintainer through GitHub instead of opening a public issue.

## 📄 License

[MIT](LICENSE.md) © Hugo Paez
