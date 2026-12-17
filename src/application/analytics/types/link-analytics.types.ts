import type {
  Period,
  ResolvedPeriod,
} from '../../../domain/analytics/types/period.types';
import type { Link } from '../../../domain/link/link';

/** Human clicks in a range, bots excluded. */
export interface ClickCount {
  /** Every click. */
  clicks: number;
  /** Distinct visitors among those clicks. */
  visitors: number;
}

/** The link and its counts for the period the admin picked. */
export interface LinkAnalytics extends ResolvedPeriod {
  /** The link. */
  link: Link;
  /** When the report was made. */
  generatedAt: number;
  /** The period the admin picked. */
  period: Period;
  /** Clicks in the period. */
  count: ClickCount;
  /** Every click since the link was created. */
  total: ClickCount;
}
