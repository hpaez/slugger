import { bucketSizeFor } from '../../domain/analytics/period';
import { DAY, HOUR } from '../../domain/analytics/time-window';
import type { TimeRange } from '../../domain/analytics/types/time-window.types';
import type { ClickInsightsQuery } from '../ports/click-insights.query';
import type { LinkInsights } from './types/link-insights.types';

/** Values shown per breakdown before the rest. */
export const BREAKDOWN_LIMIT = 10;

/** Clicks shown in the latest-clicks list. */
export const LATEST_CLICKS_LIMIT = 20;

/** Use case: clicks over time, breakdowns and the latest clicks of one link in a range. */
export class GetLinkInsightsUseCase {
  constructor(private readonly clicks: ClickInsightsQuery) {}

  /**
   * Builds the report. The caller has already checked that the link exists.
   *
   * @param linkId - The link.
   * @param range - The range to read, as the period the admin picked resolves to.
   */
  async execute(linkId: number, range: TimeRange): Promise<LinkInsights> {
    const bucketSize = bucketSizeFor(range.to - range.from);
    const interval = bucketSize < DAY ? bucketSize : HOUR;
    const [counts, breakdowns, latest, botClicks] = await Promise.all([
      this.clicks.clicksPerInterval(linkId, range, interval),
      this.clicks.breakdowns(linkId, range, BREAKDOWN_LIMIT),
      this.clicks.latestClicks(linkId, range, LATEST_CLICKS_LIMIT),
      this.clicks.botClicks(linkId, range),
    ]);
    return {
      range,
      series: { bucketSize, interval, counts },
      breakdowns,
      latest,
      botClicks,
    };
  }
}
