import { describe, expect, it } from 'vitest';
import {
  compareVersions,
  notesSince,
  planRelease,
} from '../../scripts/release-plan';

const CHANGELOG = `# Changelog

Introduction.

## [1.10.0] - 2026-12-30

### Added

- Tenth.

## [1.9.1] - 2026-12-29

### Fixed

- Fix.

## [1.9.0] - 2026-12-28

### Added

- Ninth.
`;

describe('planRelease', () => {
  it('[ERROR] refuses app changes without a new version', () => {
    expect(() =>
      planRelease({
        version: '1.10.0',
        lastVersion: '1.10.0',
        changedFiles: ['README.md', 'src/index.ts'],
        changelog: CHANGELOG,
      }),
    ).toThrow('raise the version');
  });

  it('[ERROR] refuses a version older than the last release', () => {
    expect(() =>
      planRelease({
        version: '1.9.1',
        lastVersion: '1.10.0',
        changedFiles: ['README.md'],
        changelog: CHANGELOG,
      }),
    ).toThrow('raise the version');
  });

  it.each([
    ['1.11.0', CHANGELOG, '1.10.0'],
    ['1.0.0', '# Changelog', 'missing'],
  ])(
    '[ERROR] refuses version %s without its changelog entry',
    (version, changelog, newest) => {
      expect(() =>
        planRelease({ version, changedFiles: [], changelog }),
      ).toThrow(`is ${newest}`);
    },
  );

  it('[SUCCESS] ends when nothing changed since the last release', () => {
    expect(
      planRelease({
        version: '1.10.0',
        lastVersion: '1.10.0',
        changedFiles: [],
        changelog: CHANGELOG,
      }),
    ).toEqual({ release: false, reason: 'Nothing changed since v1.10.0.' });
  });

  it.each([
    ['documentation', ['README.md', 'docs/ROADMAP.md']],
    [
      'dependencies',
      [
        'package.json',
        'package-lock.json',
        'Dockerfile',
        '.github/requirements-ci.txt',
      ],
    ],
  ])('[SUCCESS] ends when only %s changed', (_, changedFiles) => {
    expect(
      planRelease({
        version: '1.10.0',
        lastVersion: '1.10.0',
        changedFiles,
        changelog: CHANGELOG,
      }).release,
    ).toBe(false);
  });

  it('[SUCCESS] releases with the changelog entries since the last release', () => {
    expect(
      planRelease({
        version: '1.10.0',
        lastVersion: '1.9.0',
        changedFiles: ['src/index.ts'],
        changelog: CHANGELOG,
      }),
    ).toEqual({
      release: true,
      version: '1.10.0',
      notes: notesSince(CHANGELOG, '1.9.0'),
    });
  });
});

describe('notesSince', () => {
  it('[ERROR] is empty when the changelog has no versions', () => {
    expect(notesSince('# Changelog')).toBe('');
  });

  it('[SUCCESS] copies every entry newer than the release, word for word', () => {
    const notes = notesSince(CHANGELOG, '1.9.0');

    expect(CHANGELOG).toContain(notes);
    expect(notes).toMatch(/^## \[1\.10\.0\]/);
    expect(notes).toMatch(/- Fix\.$/);
  });

  it('[SUCCESS] copies the whole history before the first release', () => {
    expect(notesSince(CHANGELOG)).toMatch(/- Ninth\.$/);
  });
});

describe('compareVersions', () => {
  it('[SUCCESS] compares by number, not by text', () => {
    expect(['1.9.1', '1.10.0', '1.9.0', '2.0.0'].sort(compareVersions)).toEqual(
      ['1.9.0', '1.9.1', '1.10.0', '2.0.0'],
    );
    expect(compareVersions('1.2.3', '1.2.3')).toBe(0);
  });
});
