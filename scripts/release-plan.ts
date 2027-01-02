/**
 * Decides whether there is anything to release, and with which notes.
 *
 * Usage: node scripts/release-plan.ts <notes file>
 *
 * The version comes from package.json and the notes from CHANGELOG.md, so the GitHub release
 * says exactly what the changelog says. Runs on Node.js directly, without dependencies.
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';

/** What the plan is decided from. */
export interface ReleaseInput {
  /** Version in package.json. */
  version: string;
  /** Version of the newest release tag; undefined before the first release. */
  lastVersion?: string;
  /** Files changed since that tag; ignored before the first release. */
  changedFiles: readonly string[];
  /** Text of CHANGELOG.md. */
  changelog: string;
}

/** Outcome of the plan. */
export type ReleasePlan =
  | { release: false; reason: string }
  | { release: true; version: string; notes: string };

/** Heading of a version in the changelog, such as `## [1.4.0] - 2026-12-27`. */
const VERSION_HEADING = /^## \[(\d+\.\d+\.\d+)\]/gm;

/**
 * Files that can change without a new version: documentation, and what Dependabot updates.
 * Their changes wait for the next version.
 */
const NO_VERSION_NEEDED =
  /\.md$|^package(-lock)?\.json$|^Dockerfile$|^\.github\//;

/**
 * Orders two `major.minor.patch` versions.
 *
 * @returns A negative number, zero or a positive number, as `Array.prototype.sort` expects.
 */
export function compareVersions(a: string, b: string): number {
  const left = a.split('.').map(Number);
  const right = b.split('.').map(Number);
  for (const [index, part] of left.entries()) {
    const difference = part - (right[index] ?? 0);
    if (difference !== 0) {
      return difference;
    }
  }
  return 0;
}

/**
 * Copies the entries newer than the last release from the changelog, word for word.
 *
 * @returns The notes, or an empty string when there are none.
 */
export function notesSince(changelog: string, lastVersion?: string): string {
  const headings = [...changelog.matchAll(VERSION_HEADING)];
  const newest = headings[0];
  if (!newest) {
    return '';
  }
  const released = headings.find(
    heading =>
      lastVersion !== undefined &&
      compareVersions(heading[1] ?? '', lastVersion) <= 0,
  );
  return changelog.slice(newest.index, released?.index).trim();
}

/**
 * Decides whether to release.
 *
 * @throws Error when the app changed but its version or its changelog did not follow.
 */
export function planRelease(input: ReleaseInput): ReleasePlan {
  const { version, lastVersion, changedFiles, changelog } = input;

  if (lastVersion !== undefined) {
    if (changedFiles.length === 0) {
      return {
        release: false,
        reason: `Nothing changed since v${lastVersion}.`,
      };
    }
    const order = compareVersions(version, lastVersion);
    if (
      order === 0 &&
      changedFiles.every(file => NO_VERSION_NEEDED.test(file))
    ) {
      return {
        release: false,
        reason: `Only documentation or dependencies changed since v${lastVersion}.`,
      };
    }
    if (order <= 0) {
      throw new Error(
        `The app changed since v${lastVersion}, but package.json says ${version}: raise the version in a pull request.`,
      );
    }
  }

  const newest = [...changelog.matchAll(VERSION_HEADING)][0]?.[1];
  if (newest !== version) {
    throw new Error(
      `The newest entry of CHANGELOG.md is ${newest ?? 'missing'}, but package.json says ${version}.`,
    );
  }
  return { release: true, version, notes: notesSince(changelog, lastVersion) };
}

function git(...args: string[]): string[] {
  return execFileSync('git', args, { encoding: 'utf8' })
    .split('\n')
    .filter(line => line !== '');
}

function main(notesFile: string): void {
  const manifest = JSON.parse(readFileSync('package.json', 'utf8')) as {
    version: string;
  };
  const lastTag = git('tag', '--list', 'v*', '--merged', 'HEAD')
    .filter(tag => /^v\d+\.\d+\.\d+$/.test(tag))
    .sort((a, b) => compareVersions(b.slice(1), a.slice(1)))[0];
  const plan = planRelease({
    version: manifest.version,
    lastVersion: lastTag?.slice(1),
    changedFiles: lastTag ? git('diff', '--name-only', lastTag, 'HEAD') : [],
    changelog: readFileSync('CHANGELOG.md', 'utf8'),
  });

  const summary = plan.release
    ? `Release v${plan.version}\n\n${plan.notes}`
    : `No release: ${plan.reason}`;
  process.stdout.write(`${summary}\n`);
  if (plan.release) {
    writeFileSync(notesFile, `${plan.notes}\n`);
  }
  if (process.env.GITHUB_OUTPUT) {
    const version = plan.release ? plan.version : '';
    appendFileSync(
      process.env.GITHUB_OUTPUT,
      `release=${plan.release}\nversion=${version}\n`,
    );
  }
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${summary}\n`);
  }
}

if (import.meta.main) {
  try {
    main(process.argv[2] ?? 'release-notes.md');
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`::error::${message}\n`);
    process.exitCode = 1;
  }
}
