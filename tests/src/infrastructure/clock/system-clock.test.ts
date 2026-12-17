import { describe, expect, it } from 'vitest';
import { SystemClock } from '../../../../src/infrastructure/clock/system-clock';

describe('SystemClock', () => {
  it('[SUCCESS] returns the current time', () => {
    const before = Date.now();
    const now = new SystemClock().now();
    expect(now).toBeGreaterThanOrEqual(before);
    expect(now).toBeLessThanOrEqual(Date.now());
  });
});
