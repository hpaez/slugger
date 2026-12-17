import {
  lastRange,
  progressOf,
  sinceCreationRange,
  TIME_WINDOWS,
} from '../../domain/analytics/time-window';
import type { TimeRange } from '../../domain/analytics/types/time-window.types';
import type { LinkRepository } from '../../domain/link/link.repository';
import { LinkNotFoundError } from '../../domain/shared/errors';
import type { ClickCountQuery } from '../ports/click-count.query';
import type { Clock } from '../ports/clock';
import type { ClickCount, LinkAnalytics } from './types/link-analytics.types';

const NO_CLICKS: ClickCount = { clicks: 0, visitors: 0 };

/** Use case: a link's clicks in every analytics window, in both readings. */
export class GetLinkAnalyticsUseCase {
  constructor(
    private readonly links: LinkRepository,
    private readonly counts: ClickCountQuery,
    private readonly clock: Clock,
  ) {}

  /**
   * Builds the report for one link with a single count query.
   *
   * @throws LinkNotFoundError when there is no such link.
   */
  async execute(id: number): Promise<LinkAnalytics> {
    const link = await this.links.findById(id);
    if (!link) {
      throw new LinkNotFoundError(`No link with id ${id.toString()}`);
    }
    const now = this.clock.now();
    const sinceCreation = TIME_WINDOWS.map(window =>
      sinceCreationRange(window, link.createdAt),
    );
    const last = TIME_WINDOWS.map(window => lastRange(window, now));
    const total: TimeRange = { from: link.createdAt, to: now + 1 };

    const counts = await this.counts.countInRanges(link.id, [
      total,
      ...sinceCreation,
      ...last,
    ]);
    const at = (index: number) => counts[index] ?? NO_CLICKS;
    const size = TIME_WINDOWS.length;

    return {
      link,
      generatedAt: now,
      total: at(0),
      windows: TIME_WINDOWS.map((window, i) => ({
        window,
        sinceCreation: {
          ...at(1 + i),
          progress: progressOf(sinceCreation[i] ?? total, now),
        },
        last: at(1 + size + i),
      })),
    };
  }
}
