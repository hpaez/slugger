import {
  ALL_TIME,
  PERIOD_WINDOW_IDS,
  WINDOW_ANCHORS,
} from '../../../../../domain/analytics/period';
import type {
  Period,
  ResolvedPeriod,
} from '../../../../../domain/analytics/types/period.types';
import { formatDateTime } from '../../../../i18n/formatters';
import type { Locale, Translator } from '../../../../i18n/types/i18n.types';
import { periodHref } from '../../period-query';

/** Properties of the period filter. */
export interface PeriodFilterProps extends ResolvedPeriod {
  /** Path of the link page. */
  basePath: string;
  /** The period shown. */
  period: Period;
  /** Display language. */
  locale: Locale;
  /** IANA time zone of the panel. */
  timeZone: string;
  /** Translator. */
  t: Translator;
}

/** Windows that start a new group in the bar: hours after all time, months after hours. */
const GROUP_STARTS: ReadonlySet<string> = new Set(['1h', '1mo']);

/**
 * Row of links that pick the period the whole link page reports on: every click of all time
 * or one window, counted back from now or forward from the link's creation.
 *
 * @param props - The period, its range and the page settings.
 * @returns The filter card.
 */
export function PeriodFilter({
  basePath,
  period,
  range,
  progress,
  locale,
  timeZone,
  t,
}: PeriodFilterProps) {
  const isWindow = period.windowId !== ALL_TIME;
  return (
    <section class="period-bar" aria-label={t('period.label')}>
      <nav
        class="segmented period-windows"
        aria-label={t('period.window.label')}
      >
        {PERIOD_WINDOW_IDS.map(windowId => (
          <a
            class={GROUP_STARTS.has(windowId) ? 'group-start' : undefined}
            href={periodHref(basePath, { ...period, windowId })}
            aria-current={windowId === period.windowId ? 'true' : undefined}
            title={t(`window.${windowId}`)}
          >
            {t(`window.short.${windowId}`)}
          </a>
        ))}
      </nav>
      {isWindow ? (
        <nav class="segmented" aria-label={t('period.anchor.label')}>
          {WINDOW_ANCHORS.map(anchor => (
            <a
              href={periodHref(basePath, { ...period, anchor })}
              aria-current={anchor === period.anchor ? 'true' : undefined}
              title={t(`period.anchor.${anchor}.help`)}
            >
              {t(`period.anchor.${anchor}`)}
            </a>
          ))}
        </nav>
      ) : undefined}
      <p class="period-range">
        {t('period.range', {
          from: formatDateTime(locale, range.from, timeZone),
          to: formatDateTime(locale, range.to - 1, timeZone),
        })}
        {isWindow ? (
          <span class="period-note" title={t('period.months')}>
            {' '}
            · {t('period.months')}
          </span>
        ) : undefined}
        {progress === 'in-progress' ? (
          <span
            class="badge badge-progress"
            title={t('period.inProgress.help')}
          >
            {t('period.inProgress')}
          </span>
        ) : undefined}
      </p>
    </section>
  );
}
