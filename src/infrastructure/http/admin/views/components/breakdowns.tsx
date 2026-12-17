import {
  BREAKDOWN_DIMENSIONS,
  type BreakdownDimension,
  type BreakdownEntry,
  type Breakdowns,
} from '../../../../../application/analytics/types/link-insights.types';
import {
  countryFlag,
  formatNumber,
  formatPercent,
} from '../../../../i18n/formatters';
import type { Locale, Translator } from '../../../../i18n/types/i18n.types';
import { breakdownLabel } from '../breakdown-label';

/** Dimensions shown in tabs beside the countries, in tab order. */
export const TABBED_DIMENSIONS: readonly BreakdownDimension[] =
  BREAKDOWN_DIMENSIONS.filter(dimension => dimension !== 'country');

/** Properties of one breakdown list. */
export interface BreakdownListProps {
  /** What the clicks are grouped by. */
  dimension: BreakdownDimension;
  /** The most common values. */
  entries: BreakdownEntry[];
  /** Every human click in the period, to compute shares. */
  totalClicks: number;
  /** Display language. */
  locale: Locale;
  /** Translator. */
  t: Translator;
}

/**
 * The most common values of one dimension: each with a bar behind it as long as its share
 * of the largest, its clicks and its share of every click.
 *
 * @param props - The entries and language.
 * @returns The list, or a note when there are no clicks.
 */
export function BreakdownList({
  dimension,
  entries,
  totalClicks,
  locale,
  t,
}: BreakdownListProps) {
  if (entries.length === 0) {
    return <p class="muted card-body">{t('insights.breakdowns.empty')}</p>;
  }
  const largest = Math.max(...entries.map(entry => entry.clicks));
  return (
    <ol class="barlist">
      {entries.map(entry => {
        const share = totalClicks > 0 ? entry.clicks / totalClicks : 0;
        const label = breakdownLabel(dimension, entry.value, locale, t);
        const flag =
          dimension === 'country' && entry.value !== undefined
            ? countryFlag(entry.value)
            : '';
        return (
          <li>
            <svg class="barlist-fill" aria-hidden="true">
              <rect
                width={`${((entry.clicks / largest) * 100).toFixed(2)}%`}
                height="100%"
                rx="5"
              />
            </svg>
            <span class="barlist-label">
              {flag ? (
                <span class="flag" aria-hidden="true">
                  {flag}
                </span>
              ) : undefined}
              {entry.value === undefined ? (
                <span class="muted">{label}</span>
              ) : (
                label
              )}
            </span>
            <span class="barlist-value">
              {formatNumber(locale, entry.clicks)}
            </span>
            <span class="barlist-share">{formatPercent(locale, share)}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** Properties of the breakdowns section. */
export interface BreakdownsSectionProps {
  /** The most common values of each dimension. */
  breakdowns: Breakdowns;
  /** Every human click in the period, to compute shares. */
  totalClicks: number;
  /** Display language. */
  locale: Locale;
  /** Translator. */
  t: Translator;
}

/**
 * Where the clicks come from: countries on one side, and the other dimensions in tabs on the
 * other. The tabs are radio buttons, so they switch without a script.
 *
 * @param props - Breakdowns, total and language.
 * @returns The two cards.
 */
export function BreakdownsSection({
  breakdowns,
  totalClicks,
  locale,
  t,
}: BreakdownsSectionProps) {
  return (
    <div class="breakdowns">
      <section class="card">
        <div class="card-header">
          <h3>{t('breakdown.country')}</h3>
        </div>
        <BreakdownList
          dimension="country"
          entries={breakdowns.country}
          totalClicks={totalClicks}
          locale={locale}
          t={t}
        />
      </section>
      <section class="card breakdown-tabs">
        {TABBED_DIMENSIONS.map((dimension, i) => (
          <input
            class="tab-radio"
            type="radio"
            name="breakdown"
            id={`breakdown-${dimension}`}
            checked={i === 0}
          />
        ))}
        <div class="card-header tab-strip">
          {TABBED_DIMENSIONS.map(dimension => (
            <label class="tab" for={`breakdown-${dimension}`}>
              {t(`breakdown.${dimension}`)}
            </label>
          ))}
        </div>
        <div class="tab-panels">
          {TABBED_DIMENSIONS.map(dimension => (
            <div class="tab-panel">
              <h3 class="visually-hidden">{t(`breakdown.${dimension}`)}</h3>
              <BreakdownList
                dimension={dimension}
                entries={breakdowns[dimension]}
                totalClicks={totalClicks}
                locale={locale}
                t={t}
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
