# slugger

A self-hosted URL shortener with an admin panel and per-link click analytics, built on
[Cloudflare Workers](https://developers.cloudflare.com/workers/) and
[D1](https://developers.cloudflare.com/d1/).

It powers short links such as `https://hpaez.link/launch`, which redirect to any URL and record
every click with as much metadata as the request carries.

> **Status:** early development. Features land one small pull request at a time; see the
> [roadmap](#roadmap).

## Features

- **Short links on your own domain**: `/<slug>` redirects (HTTP 302) to the destination URL.
- **Rich click metadata**: time, country, region, city, coordinates, time zone, ISP and ASN,
  referrer and UTM parameters, browser and version, operating system, device type, language,
  IP address, and bot detection.
- **Time-window analytics**: clicks and unique visitors within 1, 2, 3, 6, 12 and 24 hours and
  1, 3, 6 and 12 months, measured both from the link's creation and back from now.
- **Admin panel**: list, create, edit, pause and delete links; protected by
  [Cloudflare Access](https://developers.cloudflare.com/cloudflare-one/policies/access/).
- **English and Spanish**, chosen from the browser's language, with light and dark themes.

## Tech stack

| Layer     | Choice                                        |
| --------- | --------------------------------------------- |
| Language  | TypeScript                                    |
| Runtime   | Cloudflare Workers                            |
| Framework | [Hono](https://hono.dev/)                     |
| Database  | Cloudflare D1 (SQLite)                        |
| Auth      | Cloudflare Access                             |
| Tooling   | Wrangler, Vitest, Prettier, GitHub Actions CI |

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
- reads local secrets from `.dev.vars` if the file exists.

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

Requires [Node.js](https://nodejs.org/) 22 or later and npm 10 or later.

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

| Command                | What it does                                   |
| ---------------------- | ---------------------------------------------- |
| `npm run dev`          | Run the Worker locally with Wrangler           |
| `npm test`             | Run the test suite once                        |
| `npm run test:watch`   | Run tests in watch mode                        |
| `npm run typecheck`    | Type-check the project                         |
| `npm run format`       | Format all files with Prettier                 |
| `npm run format:check` | Verify formatting (used in CI)                 |
| `npm run check`        | Type-check, format check and tests, as CI does |

## Project structure

```
.
├── migrations/       # D1 (SQLite) schema migrations, applied in order
├── src/              # Worker source code
│   ├── clicks/       # Click capture: metadata, user agent, referrer, storage
│   ├── db/models.ts  # Row types for the database tables
│   ├── links/        # Link lookups
│   └── index.ts      # Entry point and routes
├── test/             # Vitest test suites
├── Dockerfile        # Development image (wrangler dev)
├── compose.yaml      # Local development environment
├── wrangler.jsonc    # Cloudflare Workers configuration
└── .github/workflows # Continuous integration
```

## Roadmap

- [x] Repository foundations: tooling, tests, CI and documentation
- [x] Docker setup for local development
- [x] D1 schema for links and clicks
- [x] Redirects and click capture
- [ ] Internationalization (English and Spanish) and light and dark themes
- [ ] Admin authentication with Cloudflare Access
- [ ] Admin panel: link list
- [ ] Admin panel: create, edit, pause and delete links
- [ ] Analytics: time windows per link
- [ ] Analytics: breakdowns, charts and CSV export
- [ ] Deployment guide and workflow

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

## License

[MIT](LICENSE) © 2026 Hugo Paez
