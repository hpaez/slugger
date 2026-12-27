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
3. Install dependencies: `npm ci`. This also turns on the [git hooks](#git-hooks). npm blocks the install scripts of every dependency except
   those listed under `allowScripts` in `package.json` (today `esbuild` and `workerd`). If a new
   dependency needs one, review the script and approve it with `npm install-scripts approve <pkg>`.
4. Start the Worker locally: `npm run dev` (or `docker compose up --build`).
5. Run every check at any time with `npm run check` (or `mise run check`).

## How a change reaches production

```
your branch ──PR──> lane/<topic> ──PR──> main ──Friday 12:07, Chile──> hpaez.link
  git hooks           version and          nothing        every check, deploy,
                      changelog            runs           tag and release
```

Pull requests and merges run no GitHub Actions. The git hooks check the code on your computer,
and the release train checks everything again before it publishes.

### Git hooks

`npm ci` and `npm install` turn them on by themselves, on Windows, macOS and Linux
([husky](https://typicode.github.io/husky/)). If they are ever off, run `npm run prepare`.

| Hook         | What it runs                                                                            |
| ------------ | --------------------------------------------------------------------------------------- |
| `pre-commit` | Prettier on the staged files (lint-staged), which formats them and adds the result      |
| `pre-push`   | `npm run check:push`: types, ESLint, tests with coverage and the production `npm audit` |

`--no-verify` skips them. Nothing else checks the code until Friday, so a push that skips them
can stop the release of everyone's changes.

### Lanes

1. Create the lane from `main`, once per topic: `git push origin origin/main:refs/heads/lane/<topic>`.
2. Branch from the lane with a descriptive name, for example `feat/link-list` or
   `fix/redirect-cache`, and open the pull request against `lane/<topic>`.
3. When the lane is ready to ship, raise the [version](#versions) in it and open a pull request
   from the lane to `main`. If `main` moved, merge it into the lane first.

`main` must always be ready to publish: whatever is there leaves on the next train. Work that has
to reach `main` unfinished goes behind a [feature flag](#feature-flags).

### Release train

**Deploy** (`.github/workflows/deploy.yml`) is the only workflow. It runs every Friday at 12:07
in Chile (`America/Santiago`, daylight saving included), and:

1. Compares `main` with the last release tag. With no changes, or only documentation and dependency
   ones without a new version, it ends.
2. Runs every check: types, ESLint, Prettier, tests with coverage, `npm audit`, build, gitleaks,
   actionlint and zizmor.
3. Applies the D1 migrations and deploys the Worker.
4. Creates the tag and the GitHub release, whose notes are the entries of `CHANGELOG.md` since
   the last release, word for word.

It fails, without publishing, when the app changed and its version or changelog did not.

To run it by hand, for example for an urgent fix, use **Actions** > **Deploy** > **Run
workflow** on `main`. Check **dry_run** for a rehearsal: it does steps 1 and 2, shows the notes in
the run summary and publishes nothing. A rehearsal also works on a lane; publishing only works on
`main`. `npm run release:plan` shows the same plan on your computer (run `git fetch --tags`
first).

GitHub turns scheduled workflows off in public repositories after 60 days without activity; turn
it on again from the **Actions** tab.

### Feature flags

Unfinished work that must reach `main` stays off behind a flag:

1. Add its name to `FEATURE_FLAGS` in `src/config/feature-flags.ts`, in kebab-case. Every flag is
   off by default.
2. Check it where the feature starts, such as its route or its button:
   `container.features.has('qr-codes')`. A misspelled name fails the type check.
3. Test the feature with the flag on, and that nothing shows with it off.
4. Turn it on locally with `FEATURE_FLAGS=qr-codes` in `.dev.vars` (commas separate several).
5. When it is ready, delete the flag and its checks in a lane, and the feature leaves on the next
   train. To try it in production before that, set it with
   `npx wrangler secret put FEATURE_FLAGS`.

Migrations cannot be put behind a flag: they run on the next release, so they must work with the
code that is already live.

### Dependency updates

Dependabot opens its pull requests straight against `main`, without a lane or a new version. Its
branches run no hooks: check one out and run `npm ci` and `npm run check:push` before merging it.

Merged updates wait for the next version and leave with it, so on their own they do not start a
release. To publish one right away, such as a security fix, raise the version in a lane.

## Commits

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

Every lane that changes the app ships a new version, which the admin panel shows in its footer.
`package.json` is the only place it is written. Do it once, in the lane, right before its pull
request to `main`:

1. Raise it with `npm version patch|minor|major --no-git-tag-version`, which also updates
   `package-lock.json`: **patch** for fixes and small changes, **minor** for new features,
   **major** for changes that break existing links, data or configuration.
2. Add its entry at the top of [CHANGELOG.md](CHANGELOG.md). This text becomes the notes of the
   GitHub release, so write it for the people who use the app.

If another lane reached `main` first with the same version, merge `main` and raise it again. A
release can carry several versions; its notes include them all. Lanes that only change Markdown
files need no new version.

## Pull requests

1. Open it against a lane, never straight to `main` (see [Lanes](#lanes)). Only Dependabot does.
2. Describe what the change does and why, and how you tested it.
3. Link the related issue, if there is one.

## Reporting bugs and requesting features

Open an issue with:

- What you expected to happen and what happened instead.
- Steps to reproduce, including the request URL and any relevant headers.
- Your environment (local development or deployed, browser, operating system).

Do not include real visitor data, IP addresses or secrets in issues.

## License

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE.md).
