import type {
  TimeRange,
  TimeWindowId,
  WindowProgress,
} from './time-window.types';

/** Every click since the link was created, with no window. */
export type AllTimeId = 'all';

/** What a period covers: the whole life of the link or one window. */
export type PeriodWindowId = AllTimeId | TimeWindowId;

/** Where a window is measured from. */
export type WindowAnchor = 'last' | 'creation';

/** The stretch of time the link page reports on, as the admin picked it. */
export interface Period {
  /** The whole life of the link, or one window. */
  windowId: PeriodWindowId;
  /** `last` counts back from now; `creation` counts forward from the link's creation. */
  anchor: WindowAnchor;
}

/** A period turned into instants for one link. */
export interface ResolvedPeriod {
  /** The instants it covers, never before the link existed nor after now. */
  range: TimeRange;
  /** Whether the link has lived through the whole window yet. */
  progress: WindowProgress;
}
