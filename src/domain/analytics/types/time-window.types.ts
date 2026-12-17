/** Identifier of an analytics window. */
export type TimeWindowId =
  '1h' | '2h' | '3h' | '6h' | '12h' | '24h' | '1mo' | '3mo' | '6mo' | '12mo';

/** A fixed span of time the panel reports clicks for. */
export interface TimeWindow {
  /** Stable identifier, also used for translations. */
  id: TimeWindowId;
  /** Length in milliseconds. */
  duration: number;
}

/** A span between two instants, epoch milliseconds: `from` is included, `to` is not. */
export interface TimeRange {
  /** First instant inside the range. */
  from: number;
  /** First instant after the range. */
  to: number;
}

/** Whether a "since creation" window has fully elapsed. */
export type WindowProgress = 'complete' | 'in-progress';
