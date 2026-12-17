import {
  ALL_TIME,
  DEFAULT_PERIOD,
  PERIOD_WINDOW_IDS,
  WINDOW_ANCHORS,
} from '../../../domain/analytics/period';
import type {
  Period,
  PeriodWindowId,
  WindowAnchor,
} from '../../../domain/analytics/types/period.types';

/**
 * Says whether a value is one of a list of literals.
 *
 * @param options - The allowed values.
 * @param value - The value to check.
 * @returns Whether the value is allowed.
 */
function isOneOf<T extends string>(
  options: readonly T[],
  value?: string,
): value is T {
  return (options as readonly (string | undefined)[]).includes(value);
}

/**
 * Reads the period of the link page from its query string: `window` names the window and
 * `anchor=creation` measures it from the link's creation.
 *
 * @param window - Raw `window` parameter.
 * @param anchor - Raw `anchor` parameter.
 * @returns The period; anything unknown falls back to the default, every click of all time.
 */
export function parsePeriod(window?: string, anchor?: string): Period {
  return {
    windowId: isOneOf<PeriodWindowId>(PERIOD_WINDOW_IDS, window)
      ? window
      : DEFAULT_PERIOD.windowId,
    anchor: isOneOf<WindowAnchor>(WINDOW_ANCHORS, anchor)
      ? anchor
      : DEFAULT_PERIOD.anchor,
  };
}

/**
 * Builds the link page address for a period, leaving out what matches the default.
 *
 * @param basePath - Path of the link page.
 * @param period - The period.
 * @returns The address, e.g. `/admin/links/7?window=24h&anchor=creation`.
 */
export function periodHref(basePath: string, period: Period): string {
  if (period.windowId === ALL_TIME) {
    return basePath;
  }
  const anchor =
    period.anchor === DEFAULT_PERIOD.anchor ? '' : `&anchor=${period.anchor}`;
  return `${basePath}?window=${period.windowId}${anchor}`;
}
