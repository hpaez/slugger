import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/** The local admin panel opens without sign-in, so only this computer may reach it. */
describe('development server', () => {
  it('[ERROR] publishes no Docker port beyond this computer', () => {
    const compose = readFileSync(resolve('compose.yaml'), 'utf8');
    const published = [...compose.matchAll(/- '([\d.:]+:\d+)'/g)].map(
      ([, port]) => port,
    );

    expect(published).toEqual(['127.0.0.1:8787:8787']);
  });

  it.each(['package.json', 'Dockerfile'])(
    '[ERROR] never hides the requested host from the Worker (%s)',
    file => {
      const commands = readFileSync(resolve(file), 'utf8').match(
        /wrangler dev(?= -|").*/g,
      );

      expect(commands).toHaveLength(1);
      expect(commands?.[0]).toContain('--infer-origin-from-routes=false');
    },
  );

  it('[ERROR] does not replace the requested host in wrangler.jsonc', () => {
    expect(readFileSync(resolve('wrangler.jsonc'), 'utf8')).not.toContain(
      '"dev":',
    );
  });
});
