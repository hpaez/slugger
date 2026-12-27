import { describe, expect, it } from 'vitest';
import {
  enabledFeatures,
  FEATURE_FLAGS,
  parseFeatureFlags,
} from '../../../src/config/feature-flags';
import { createTestD1 } from '../../support/d1';

describe('parseFeatureFlags', () => {
  it('[ERROR] ignores names that are not registered', () => {
    expect([...parseFeatureFlags(['qr-codes'], 'qr-code,tags')]).toEqual([]);
  });

  it.each([undefined, '', ' , '])(
    '[SUCCESS] leaves every flag off when the setting is %j',
    setting => {
      expect(parseFeatureFlags(['qr-codes'], setting).size).toBe(0);
    },
  );

  it('[SUCCESS] turns on only the flags that the setting names', () => {
    const flags = parseFeatureFlags(['qr-codes', 'tags', 'api'], 'tags, api');

    expect([...flags]).toEqual(['tags', 'api']);
  });
});

describe('enabledFeatures', () => {
  it('[SUCCESS] leaves every registered feature off by default', () => {
    expect(enabledFeatures({ DB: createTestD1() }).size).toBe(0);
  });

  it('[SUCCESS] registers each flag once, in kebab-case', () => {
    const names: readonly string[] = FEATURE_FLAGS;

    expect(new Set(names).size).toBe(names.length);
    expect(names.every(name => /^[a-z][a-z0-9-]*$/.test(name))).toBe(true);
  });
});
