# slugger

A self-hosted URL shortener with an admin panel and per-link click analytics, built on
[Cloudflare Workers](https://developers.cloudflare.com/workers/) and
[D1](https://developers.cloudflare.com/d1/).

It powers short links such as `https://hpaez.link/launch`, which redirect to any URL and record
every click with as much metadata as the request carries.

> **Status:** early development. Features land one small pull request at a time; see the
> [roadmap](docs/ROADMAP.md).

## Features

- **Short links on your own domain**: `/<slug>` redirects (HTTP 302) to the destination URL.
- **Rich click metadata**: time, country, region, city, coordinates, time zone, ISP and ASN,
  referrer and UTM parameters, browser and version, operating system, device type, language,
  IP address, and bot detection.
- **Time-window analytics**: every link page can be filtered to 1, 2, 3, 6, 12 or 24 hours or
  1, 3, 6 or 12 months, measured from the link's creation or back from now; all time by
  default.
- **Admin panel**: list, create, edit, pause and delete links; protected by
  [Cloudflare Access](https://developers.cloudflare.com/cloudflare-one/policies/access/).
- **English and Spanish**, chosen from the browser's language, with light and dark themes.

## Tech stack

| Layer     | Choice                                                   |
| --------- | -------------------------------------------------------- |
| Language  | TypeScript                                               |
| Runtime   | Cloudflare Workers                                       |
| Framework | [Hono](https://hono.dev/)                                |
| Database  | Cloudflare D1 (SQLite)                                   |
| Auth      | Cloudflare Access                                        |
| Tooling   | Wrangler, Vitest, ESLint, Prettier, mise, GitHub Actions |

## Getting started

You can run slugger with Docker (nothing else to install) or directly with Node.js.

### Option A: Docker

Requires [Docker](https://docs.docker.com/get-docker/) with Docker Compose v2.

```sh
git clone https://github.com/hpaez/slugger.git
cd slugger
docker compose up --build
```

The site is served at <http://localhost:8787>. The container:

- runs `wrangler dev` with the source mounted, so edits on your machine reload the Worker;
- keeps the local D1 database in the `wrangler-state` volume, so data survives restarts;
- reads local settings from `.dev.vars` if the file exists. Copy `.dev.vars.example` to
  `.dev.vars` first: it turns admin sign-in off for local development, otherwise `/admin`
  answers `403`.

Useful commands:

| Command                            | What it does                                  |
| ---------------------------------- | --------------------------------------------- |
| `docker compose up -d`             | Start in the background                       |
| `docker compose logs -f`           | Follow the Worker logs                        |
| `docker compose exec app npm test` | Run the tests inside the container            |
| `docker compose down`              | Stop the environment (keeps data)             |
| `docker compose down -v`           | Stop and delete local data and `node_modules` |
| `docker compose build --no-cache`  | Rebuild after changing dependencies           |

> **Windows:** live reload depends on file-change events reaching the container. If edits do
> not trigger a reload, clone the repository inside the WSL 2 file system (for example
> `~/projects/slugger` in Ubuntu) rather than under `C:\`.

### Option B: Node.js

Requires the current active LTS of [Node.js](https://nodejs.org/) (26, pinned in
`.node-version` and `mise.toml`) and npm 12. With [mise](https://mise.jdx.dev/), `mise install`
sets up both.

```sh
git clone https://github.com/hpaez/slugger.git
cd slugger
npm install
npm run dev
```

`npm run dev` starts the Worker locally with Wrangler at <http://localhost:8787>. Check that it
is up:

```sh
curl http://localhost:8787/healthz
# {"status":"ok"}
```

## Data model

Two tables in D1, defined in [`migrations/`](migrations):

- **`links`**: slug (unique, case-insensitive), destination URL, title, active flag, optional
  expiry, and creation and update times.
- **`clicks`**: one row per click with the time, IP address, anonymous visitor ID, bot flag,
  location (country, region, city, postal code, coordinates, time zone), network (ISP, ASN,
  Cloudflare data center, HTTP and TLS versions), source (referrer, referrer type, UTM
  parameters), client (browser, engine, OS, device, in-app browser, language) and privacy
  signals (Do Not Track, Global Privacy Control).

Timestamps are stored as Unix epoch milliseconds (UTC). Deleting a link deletes its clicks.

To add a schema change, create the next numbered file with
`npx wrangler d1 migrations create DB <description>`; never edit a migration that has been
merged.

## Scripts

| Command                     | What it does                                                       |
| --------------------------- | ------------------------------------------------------------------ |
| `npm run dev`               | Apply local migrations and run the Worker with live reload         |
| `npm run db:migrate:local`  | Apply pending D1 migrations to the local database                  |
| `npm run db:seed:local`     | Load sample links and clicks into the local database               |
| `npm run build`             | Bundle the Worker into `dist/` without deploying                   |
| `npm run db:migrate:remote` | Apply pending D1 migrations to the production database             |
| `npm run deploy`            | Apply production migrations and deploy the Worker                  |
| `npm test`                  | Run the test suite once                                            |
| `npm run test:watch`        | Run tests in watch mode                                            |
| `npm run test:coverage`     | Run tests and enforce the 90% coverage minimums                    |
| `npm run typecheck`         | Type-check the source and the tests                                |
| `npm run lint`              | Lint with ESLint                                                   |
| `npm run prettify`          | Format all files with Prettier                                     |
| `npm run format:check`      | Verify formatting                                                  |
| `npm run check`             | Type-check, lint, format check and tests with coverage, as CI does |

Every script also has a [mise](https://mise.jdx.dev/) task: run `mise tasks` to list them, and
`mise run check` to run everything a pull request must pass.

## Documentation

- [Architecture](docs/ARCHITECTURE.md): components, request flow, data model, click capture,
  testing, security and design decisions.
- [Deployment](docs/DEPLOYMENT.md): put it in production on your own domain, with the admin
  panel behind Cloudflare Access, by hand or from GitHub Actions.
- [Roadmap](docs/ROADMAP.md): delivery plan, status of each step and ideas for later.

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

## License

[MIT](LICENSE.md) © 2026 Hugo Paez
