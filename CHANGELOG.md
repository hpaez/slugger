# Changelog

Every pull request that changes the app raises the version in `package.json` and adds its entry here. The
admin panel shows the version in its footer, and each GitHub release copies its notes from this
file. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions
follow [Semantic Versioning](https://semver.org/).

## [1.4.3] - 2027-01-02

### Changed

- Development tooling only: type checks, linting and formatting now run on Bun, and pull requests
  go straight to `main`. The app itself works the same.

## [1.4.2] - 2026-12-27

### Security

- At most 30 clicks a minute are stored per visitor network, so repeated requests cannot quickly
  fill the database. Links always redirect; the clicks over the limit do not appear in the
  statistics.
- The local development server refuses requests that a website sends to it through its own domain
  (DNS rebinding), which could read the local admin panel. Production was not affected.

## [1.4.1] - 2026-12-27

### Security

- The Docker development environment is reachable only from your own computer. Before, anyone on
  the same network could open its admin panel without signing in. Production was not affected.
- The CSV export also neutralizes formulas hidden behind line breaks, spaces or full-width
  symbols.
- Long UTM values, query strings and headers are shortened before they are stored, so a visitor
  cannot fill the database with oversized clicks.

## [1.4.0] - 2026-12-27

### Added

- Feature flags: unfinished features can reach production turned off (`FEATURE_FLAGS`).
- Git hooks, turned on by `npm ci`: formatting on commit; types, lint, tests and dependency audit
  on push.
- A GitHub release for every published version, with the notes of this file.

### Changed

- Slugger is published on demand instead of on every merge.
- Changes reach `main` through lanes, and pull requests no longer run GitHub Actions.

## [1.3.5] - 2026-12-22

### Changed

- Dependabot pull requests raise the version and add their changelog entry by themselves.

## [1.3.4] - 2026-12-22

### Changed

- Development dependencies: `wrangler` 4.176.0, `eslint-plugin-jsdoc` 65.8.6 and
  `@cloudflare/workers-types` 5.20261217.1.

## [1.3.3] - 2026-12-21

### Changed

- Personal page: new bio in Hugo's words, with technical terms kept in English.
- Personal page: "What I work with" is grouped into languages, backend, frontend, mobile and
  desktop, databases, and cloud and DevOps, drawn from his own and Setinfo's projects.

## [1.3.2] - 2026-12-21

### Changed

- `package.json` allows the install scripts of `esbuild` and `workerd` (the `allowScripts`
  field of npm 12), so `npm ci` runs them and no longer warns that they were blocked. Every
  other dependency's install scripts stay blocked.

## [1.3.1] - 2026-12-21

### Changed

- The app is named "Slugger", with a capital S, in the admin panel, the browser tab and the
  personal page.

## [1.3.0] - 2026-12-21

### Added

- Personal page: Spanish by default, with an ES/EN switch in the footer; English lives at
  `/?lang=en`.

### Changed

- Personal page: MasterPlagas is written as one word, and the X link reads "X / Twitter".

## [1.2.1] - 2026-12-21

### Changed

- Personal page: the Ok-Ship project is spelled with its hyphen, and the projects are
  listed as Ok-Ship, Master Plagas, Tololo, Quiltro, Sorteos by BS97 and Nolva.

## [1.2.0] - 2026-12-21

### Added

- Personal page at the root of the domain: name, headline, bio, skills, links and featured
  projects, in English or Spanish, with every link going through a short link so visits are
  counted.

## [1.1.0] - 2026-12-21

### Added

- Logo: two chain links, used as the favicon, the Apple touch icon and the admin panel's
  brand mark.

## [1.0.0] - 2026-12-21

First stable version, live on hpaez.link.

### Added

- Short links on a custom domain that redirect with HTTP 302, with pause and expiry.
- One row per click with location, network, source, UTM parameters, browser, operating
  system, device, language, IP address and bot detection.
- Admin panel behind Cloudflare Access: list, search, create, edit, pause and delete links,
  with summary figures, status tabs and a 30-day sparkline per link.
- Statistics page per link with period filters (1 hour to 12 months, back from now or from
  creation), key figures, a chart with tooltips, breakdowns, the latest clicks and a CSV
  export.
- English and Spanish, light and dark themes.
- Docker development environment, and GitHub Actions for checks, security scans and deploys.
