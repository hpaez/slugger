import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('compose.yaml', () => {
  it('[ERROR] publishes no port beyond this computer', () => {
    const compose = readFileSync(resolve('compose.yaml'), 'utf8');
    const published = [...compose.matchAll(/- '([\d.:]+:\d+)'/g)].map(
      ([, port]) => port,
    );

    expect(published).toEqual(['127.0.0.1:8787:8787']);
  });
});
