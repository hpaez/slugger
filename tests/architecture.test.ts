import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC_DIR = join(import.meta.dirname, '..', 'src');

/** Which layers each layer may import from (hexagonal dependency rule: inward only). */
const ALLOWED: Record<string, readonly string[]> = {
  domain: ['domain'],
  application: ['domain', 'application'],
  infrastructure: ['domain', 'application', 'infrastructure', 'config'],
  config: ['domain', 'application', 'infrastructure', 'config', 'package.json'],
};

/** Packages that tie code to a runtime or vendor, forbidden in the inner layers. */
const VENDOR_IMPORT = /^(hono|ua-parser-js|cloudflare:|node:)/;

const sourceFiles = readdirSync(SRC_DIR, { recursive: true, encoding: 'utf8' })
  .filter(file => /\.tsx?$/.test(file))
  .map(file => file.split('\\').join('/'))
  .sort();

/**
 * Lists the module specifiers a file imports.
 *
 * @param file - Path relative to src/.
 * @returns The import specifiers.
 */
function importsOf(file: string): string[] {
  const source = readFileSync(join(SRC_DIR, file), 'utf8');
  return [
    ...source.matchAll(/^\s*(?:import|export)[^'"]*from\s+'([^']+)'/gm),
  ].map(m => m[1] ?? '');
}

/**
 * Resolves a relative import to the layer it lands in.
 *
 * @param file - Importing file, relative to src/.
 * @param specifier - Relative import specifier.
 * @returns The top-level folder of the target.
 */
function layerOf(file: string, specifier: string): string {
  const target = relative(SRC_DIR, join(SRC_DIR, file, '..', specifier))
    .split('\\')
    .join('/');
  // The project manifest sits outside src/; only the composition root reads it, for the version.
  if (target === '../package.json') {
    return 'package.json';
  }
  return target.split('/')[0] ?? '';
}

describe('architecture', () => {
  const layered = sourceFiles.filter(
    file => (file.split('/')[0] ?? '') in ALLOWED,
  );

  it.each(layered)(
    '[ERROR] %s only imports from layers it may depend on',
    file => {
      const layer = file.split('/')[0] ?? '';
      const violations = importsOf(file)
        .filter(specifier => specifier.startsWith('.'))
        .map(specifier => layerOf(file, specifier))
        .filter(target => !(ALLOWED[layer] ?? []).includes(target));

      expect(violations, `${layer} must not import these layers`).toEqual([]);
    },
  );

  it.each(layered.filter(file => /^(domain|application)\//.test(file)))(
    '[ERROR] %s does not depend on a framework or runtime',
    file => {
      expect(
        importsOf(file).filter(specifier => VENDOR_IMPORT.test(specifier)),
      ).toEqual([]);
    },
  );

  it('[SUCCESS] finds the source files of every layer', () => {
    for (const layer of Object.keys(ALLOWED)) {
      expect(
        layered.some(file => file.startsWith(`${layer}/`)),
        layer,
      ).toBe(true);
    }
  });
});
