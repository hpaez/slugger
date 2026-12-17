import type {
  TimeWindow,
  WindowProgress,
} from '../../../domain/analytics/types/time-window.types';
import type { Link } from '../../../domain/link/link';

/** Human clicks in a range, bots excluded. */
export interface ClickCount {
  /** Every click. */
  clicks: number;
  /** Distinct visitors among those clicks. */
  visitors: number;
}

/** The two readings of one window. */
export interface WindowReport {
  /** The window. */
  window: TimeWindow;
  /** Clicks in the first part of the link's life. */
  sinceCreation: ClickCount & {
    /** Whether the link has lived through the whole window yet. */
    progress: WindowProgress;
  };
  /** Clicks in the most recent stretch of time. */
  last: ClickCount;
}

/** Everything the link detail page shows. */
export interface LinkAnalytics {
  /** The link. */
  link: Link;
  /** When the report was made. */
  generatedAt: number;
  /** Every click since the link was created. */
  total: ClickCount;
  /** One report per window, shortest first. */
  windows: WindowReport[];
}
