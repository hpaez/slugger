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

### Requirements

- [Node.js](https://nodejs.org/) 22 or later
- npm 10 or later

### Install and run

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
├── src/              # Worker source code
│   └── index.ts      # Entry point and routes
├── test/             # Vitest test suites
├── wrangler.jsonc    # Cloudflare Workers configuration
└── .github/workflows # Continuous integration
```

## Roadmap

- [x] Repository foundations: tooling, tests, CI and documentation
- [ ] Docker setup for local development
- [ ] D1 schema for links and clicks
- [ ] Redirects and click capture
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
