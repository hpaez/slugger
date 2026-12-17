import type { TimeRange } from '../../domain/analytics/types/time-window.types';
import type { ClickInsightsQuery } from '../ports/click-insights.query';
import type { Clock } from '../ports/clock';
import type { LinkInsights, TimelinePeriod } from './types/link-insights.types';

const HOUR = 60 * 60 * 1000;

/** Values shown per breakdown before the rest. */
export const BREAKDOWN_LIMIT = 10;

/** Clicks shown in the latest-clicks list. */
export const LATEST_CLICKS_LIMIT = 20;

/**
 * Hours each chart period reads. The daily chart reads one extra day, so the first local day
 * is whole whatever the panel's time zone.
 */
const PERIOD_HOURS: Readonly<Record<TimelinePeriod, number>> = {
  '48h': 48,
  '30d': 31 * 24,
};

/** Use case: breakdowns, clicks over time and the latest clicks of one link. */
export class GetLinkInsightsUseCase {
  constructor(
    private readonly clicks: ClickInsightsQuery,
    private readonly clock: Clock,
  ) {}

  /**
   * Builds the report. The caller has already checked that the link exists.
   *
   * @param linkId - The link.
   * @param period - Stretch of time for the chart.
   */
  async execute(linkId: number, period: TimelinePeriod): Promise<LinkInsights> {
    const now = this.clock.now();
    const currentHour = Math.floor(now / HOUR) * HOUR;
    const range: TimeRange = {
      from: currentHour - (PERIOD_HOURS[period] - 1) * HOUR,
      to: currentHour + HOUR,
    };
    const [hourly, breakdowns, latest] = await Promise.all([
      this.clicks.hourlyClicks(linkId, range),
      this.clicks.breakdowns(linkId, BREAKDOWN_LIMIT),
      this.clicks.latestClicks(linkId, LATEST_CLICKS_LIMIT),
    ]);
    return { generatedAt: now, period, range, hourly, breakdowns, latest };
  }
}
