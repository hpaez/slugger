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

describe('GetLinkAnalyticsUseCase', () => {
  it('[ERROR] reports a missing link', async () => {
    await expect(
      setup(new ListClickCountQuery([])).execute(99),
    ).rejects.toThrow(LinkNotFoundError);
  });

  it('[ERROR] reads a short answer from the query as no clicks', async () => {
    const report = await setup({
      countInRanges: () => Promise.resolve([]),
    }).execute(7);

    expect(report.total).toEqual({ clicks: 0, visitors: 0 });
    expect(report.windows[9]?.last).toEqual({ clicks: 0, visitors: 0 });
  });

  it('[SUCCESS] asks for every range in one query', async () => {
    const counts = new ListClickCountQuery([]);

    await setup(counts).execute(7);

    expect(counts.calls).toHaveLength(1);
    expect(counts.calls[0]?.linkId).toBe(7);
    expect(counts.calls[0]?.ranges).toHaveLength(21);
    expect(counts.calls[0]?.ranges[0]).toEqual({ from: CREATED, to: NOW + 1 });
  });

  it('[SUCCESS] reports both readings of every window', async () => {
    const counts = new ListClickCountQuery([
      { at: CREATED, visitor: 'a' },
      { at: CREATED + HOUR - 1, visitor: 'a' },
      { at: CREATED + HOUR, visitor: 'b' },
      { at: NOW - HOUR, visitor: 'c' },
      { at: NOW, visitor: 'c' },
    ]);

    const report = await setup(counts).execute(7);
    const byId = Object.fromEntries(report.windows.map(w => [w.window.id, w]));

    expect(report.link.id).toBe(7);
    expect(report.generatedAt).toBe(NOW);
    expect(report.total).toEqual({ clicks: 5, visitors: 3 });
    expect(byId['1h']?.sinceCreation).toEqual({
      clicks: 2,
      visitors: 1,
      progress: 'complete',
    });
    expect(byId['1h']?.last).toEqual({ clicks: 2, visitors: 1 });
    expect(byId['2h']?.sinceCreation).toMatchObject({ clicks: 3, visitors: 2 });
    expect(byId['3h']?.sinceCreation.progress).toBe('complete');
    expect(byId['6h']?.sinceCreation).toEqual({
      clicks: 5,
      visitors: 3,
      progress: 'in-progress',
    });
    expect(byId['12mo']?.last).toEqual({ clicks: 5, visitors: 3 });
  });
});
