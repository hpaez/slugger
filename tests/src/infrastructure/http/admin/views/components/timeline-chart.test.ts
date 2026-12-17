import { describe, expect, it } from 'vitest';
import { niceMax } from '../../../../../../../src/infrastructure/http/admin/views/components/timeline-chart';

describe('niceMax', () => {
  it.each([
    [0, 1],
    [1, 1],
  ])('[ERROR] keeps an axis for %d clicks at %d', (max, top) => {
    expect(niceMax(max)).toBe(top);
  });

  it.each([
    [2, 2],
    [3, 5],
    [7, 10],
    [11, 20],
    [42, 50],
    [99, 100],
    [101, 200],
    [12345, 20000],
  ])('[SUCCESS] rounds %d up to %d', (max, top) => {
    expect(niceMax(max)).toBe(top);
  });
});
