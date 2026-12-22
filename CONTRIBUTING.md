# Contributing to slugger

Thanks for your interest in improving slugger. This guide explains how to set up the project,
the conventions the code follows, and how to get a change merged.

## Ground rules

- **English everywhere in the codebase**: identifiers, file names, comments, commit messages,
  pull requests and documentation. User-facing text in the admin panel is translated through the
  i18n catalogs instead of being hard-coded.
- **Small pull requests**: one focused change per pull request. A reviewer should be able to read
  it in one sitting.
- **Tests with every behavior change**: new logic ships with tests, and bug fixes ship with a test
  that fails without the fix.
- **No secrets in the repository**: use `.dev.vars` locally (ignored by git) and
  `wrangler secret put` in production.

## Development setup

1. Fork the repository and clone your fork.
2. Use the Node.js active LTS pinned in `.node-version` (26). With [mise](https://mise.jdx.dev/),
   `mise install` sets it up.
3. Install dependencies: `npm ci`. npm blocks the install scripts of every dependency except
   those listed under `allowScripts` in `package.json` (today `esbuild` and `workerd`). If a new
   dependency needs one, review the script and approve it with `npm install-scripts approve <pkg>`.
4. Start the Worker locally: `npm run dev` (or `docker compose up --build`).
5. Before pushing, run the same checks as CI: `npm run check` (or `mise run check`).

## Branches and commits

- Branch from `main` with a descriptive name, for example `feat/link-list` or `fix/redirect-cache`.
- Write commit messages in the imperative mood, with a short subject line (about 72 characters at
  most), for example `Add click capture to the redirect handler`.
- Prefixes such as `feat:`, `fix:`, `docs:`, `test:` and `chore:` are encouraged but not required.

## Adding user-facing text

1. Add the key and English text to `src/infrastructure/i18n/catalogs/en.ts`.
2. Add the Spanish text under the same key in `src/infrastructure/i18n/catalogs/es.ts`; the
   type check fails until you do.
3. Use it through the translator: `t('links.title')`, with `{name}` placeholders filled by
   `t('footer.version', { version })`.

## Code style

- TypeScript in strict mode; avoid `any`. Type-only imports use `import type`.
- A value that may be missing is an optional property (`city?: string`) or parameter, and
  absent means `undefined`. `null` is not used, except in the D1 adapter, where SQL `NULL`
  is converted to and from `undefined`. ESLint enforces this.
- Formatting is handled by Prettier (`npm run prettify`): single quotes, semicolons, two-space
  indentation. Do not hand-format.
- ESLint (`npm run lint`) runs the type-aware `typescript-eslint` rules and requires braces on
  every `if`, strict equality and JSDoc on exported functions, interfaces, type aliases and
  their properties.
- Prefer small, pure functions for logic (parsing, analytics windows) so they are easy to test,
  and keep Worker handlers thin.
- Document exported functions and types with short JSDoc comments that explain _why_, not _what_.

## Tests

- Tests live in `tests/`, mirroring the source tree: `src/domain/link/slug.ts` is tested by
  `tests/src/domain/link/slug.test.ts`. Shared helpers go in `tests/support/`.
- Every test title starts with `[ERROR]` (rejected input, missing data, failure paths) or
  `[SUCCESS]`, and in each group the `[ERROR]` tests come first.
  `tests/conventions.test.ts` enforces both rules.
- Coverage must stay at or above 90% for statements, branches, functions and lines
  (`npm run test:coverage`).

## Versions

Every pull request that changes the app ships a new version, which the admin panel shows in
its footer. `package.json` is the only place it is written:

1. Raise it with `npm version patch|minor|major --no-git-tag-version`, which also updates
   `package-lock.json`: **patch** for fixes and small changes, **minor** for new features,
   **major** for changes that break existing links, data or configuration.
2. Add a line for it at the top of [CHANGELOG.md](CHANGELOG.md).

The **Quality Checks** workflow fails when a pull request leaves the version as it is on
`main`. Pull requests that only change Markdown files need no new version, and those of
Dependabot get theirs from the **Dependabot version** workflow.

## Pull requests

1. Make sure `npm run check` passes locally.
2. Raise the version and update the changelog (see [Versions](#versions)).
3. Describe what the change does and why, and how you tested it.
4. Link the related issue, if there is one.
5. Keep the pull request up to date with `main`; a maintainer will review and merge it.

## Reporting bugs and requesting features

Open an issue with:

- What you expected to happen and what happened instead.
- Steps to reproduce, including the request URL and any relevant headers.
- Your environment (local development or deployed, browser, operating system).

Do not include real visitor data, IP addresses or secrets in issues.

## License

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE.md).
