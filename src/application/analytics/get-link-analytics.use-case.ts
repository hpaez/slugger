import { resolvePeriod } from '../../domain/analytics/period';
import type { Period } from '../../domain/analytics/types/period.types';
import type { LinkRepository } from '../../domain/link/link.repository';
import { LinkNotFoundError } from '../../domain/shared/errors';
import type { ClickCountQuery } from '../ports/click-count.query';
import type { Clock } from '../ports/clock';
import type { ClickCount, LinkAnalytics } from './types/link-analytics.types';

const NO_CLICKS: ClickCount = { clicks: 0, visitors: 0 };

/** Use case: a link, its clicks in the period the admin picked and its clicks of all time. */
export class GetLinkAnalyticsUseCase {
  constructor(
    private readonly links: LinkRepository,
    private readonly counts: ClickCountQuery,
    private readonly clock: Clock,
  ) {}

  /**
   * Builds the report for one link with a single count query.
   *
   * @param id - The link.
   * @param period - The period the admin picked.
   * @throws LinkNotFoundError when there is no such link.
   */
  async execute(id: number, period: Period): Promise<LinkAnalytics> {
    const link = await this.links.findById(id);
    if (!link) {
      throw new LinkNotFoundError(`No link with id ${id.toString()}`);
    }
    const now = this.clock.now();
    const { range, progress } = resolvePeriod(period, link.createdAt, now);
    const [total = NO_CLICKS, count = NO_CLICKS] =
      await this.counts.countInRanges(link.id, [
        { from: link.createdAt, to: now + 1 },
        range,
      ]);
    return {
      link,
      generatedAt: now,
      period,
      range,
      progress,
      count,
      total,
    };
  }
}
