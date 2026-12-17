import { describe, expect, it } from 'vitest';
import { GetLinkAnalyticsUseCase } from '../../../../src/application/analytics/get-link-analytics.use-case';
import type { ClickCount } from '../../../../src/application/analytics/types/link-analytics.types';
import type { ClickCountQuery } from '../../../../src/application/ports/click-count.query';
import type { TimeRange } from '../../../../src/domain/analytics/types/time-window.types';
import { LinkNotFoundError } from '../../../../src/domain/shared/errors';
import {
  buildLink,
  FixedClock,
  InMemoryLinkRepository,
} from '../../../support/fakes';

const HOUR = 3_600_000;
const CREATED = 1_000_000;
const NOW = CREATED + 5 * HOUR;

/** Counts clicks at fixed times, remembering the ranges it was asked about. */
class ListClickCountQuery implements ClickCountQuery {
  readonly calls: { linkId: number; ranges: readonly TimeRange[] }[] = [];

  constructor(
    private readonly clicks: readonly { at: number; visitor: string }[],
  ) {}

  countInRanges(
    linkId: number,
    ranges: readonly TimeRange[],
  ): Promise<ClickCount[]> {
    this.calls.push({ linkId, ranges });
    return Promise.resolve(
      ranges.map(({ from, to }) => {
        const inside = this.clicks.filter(c => c.at >= from && c.at < to);
        return {
          clicks: inside.length,
          visitors: new Set(inside.map(c => c.visitor)).size,
        };
      }),
    );
  }
}

/**
 * Wires the use case.
 *
 * @param counts - The count query.
 * @returns The use case.
 */
function setup(counts: ClickCountQuery) {
  return new GetLinkAnalyticsUseCase(
    new InMemoryLinkRepository([buildLink({ id: 7, createdAt: CREATED })]),
    counts,
    new FixedClock(NOW),
  );
}

const ALL = { windowId: 'all', anchor: 'last' } as const;

describe('GetLinkAnalyticsUseCase', () => {
  it('[ERROR] reports a missing link', async () => {
    await expect(
      setup(new ListClickCountQuery([])).execute(99, ALL),
    ).rejects.toThrow(LinkNotFoundError);
  });

  it('[ERROR] reads a short answer from the query as no clicks', async () => {
    const report = await setup({
      countInRanges: () => Promise.resolve([]),
    }).execute(7, ALL);

    expect(report.total).toEqual({ clicks: 0, visitors: 0 });
    expect(report.count).toEqual({ clicks: 0, visitors: 0 });
  });

  it('[SUCCESS] counts all time and the period in one query', async () => {
    const counts = new ListClickCountQuery([]);

    await setup(counts).execute(7, { windowId: '1h', anchor: 'last' });

    expect(counts.calls).toEqual([
      {
        linkId: 7,
        ranges: [
          { from: CREATED, to: NOW + 1 },
          { from: NOW - HOUR, to: NOW + 1 },
        ],
      },
    ]);
  });

  it('[SUCCESS] reports every click when the period is all time', async () => {
    const counts = new ListClickCountQuery([
      { at: CREATED, visitor: 'a' },
      { at: NOW, visitor: 'b' },
    ]);

    const report = await setup(counts).execute(7, ALL);

    expect(report).toMatchObject({
      generatedAt: NOW,
      period: ALL,
      range: { from: CREATED, to: NOW + 1 },
      progress: 'complete',
      count: { clicks: 2, visitors: 2 },
      total: { clicks: 2, visitors: 2 },
    });
    expect(report.link.id).toBe(7);
  });

  it('[SUCCESS] counts the first hours of the link apart from the total', async () => {
    const counts = new ListClickCountQuery([
      { at: CREATED, visitor: 'a' },
      { at: CREATED + HOUR - 1, visitor: 'a' },
      { at: CREATED + HOUR, visitor: 'b' },
      { at: NOW, visitor: 'c' },
    ]);

    const first = await setup(counts).execute(7, {
      windowId: '1h',
      anchor: 'creation',
    });
    const young = await setup(counts).execute(7, {
      windowId: '6h',
      anchor: 'creation',
    });

    expect(first.count).toEqual({ clicks: 2, visitors: 1 });
    expect(first.total).toEqual({ clicks: 4, visitors: 3 });
    expect(first.progress).toBe('complete');
    expect(young.progress).toBe('in-progress');
    expect(young.range).toEqual({ from: CREATED, to: NOW + 1 });
  });
});
