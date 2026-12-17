import type {
  BreakdownDimension,
  BreakdownEntry,
} from '../../../../../application/analytics/types/link-insights.types';
import { formatNumber, formatPercent } from '../../../../i18n/formatters';
import type { Locale, Translator } from '../../../../i18n/types/i18n.types';
import { breakdownLabel } from '../breakdown-label';

/** Properties of one breakdown list. */
export interface BreakdownCardProps {
  /** What the clicks are grouped by. */
  dimension: BreakdownDimension;
  /** The most common values. */
  entries: BreakdownEntry[];
  /** Every human click, to compute shares. */
  totalClicks: number;
  /** Display language. */
  locale: Locale;
  /** Translator. */
  t: Translator;
}

/**
 * The most common values of one dimension, each with its clicks and a bar for its share.
 *
 * @param props - The entries and language.
 * @returns The card.
 */
export function BreakdownCard({
  dimension,
  entries,
  totalClicks,
  locale,
  t,
}: BreakdownCardProps) {
  return (
    <section class="card breakdown">
      <h3>{t(`breakdown.${dimension}`)}</h3>
      {entries.length === 0 ? (
        <p class="muted">{t('insights.breakdowns.empty')}</p>
      ) : (
        <ol>
          {entries.map(entry => {
            const share = totalClicks > 0 ? entry.clicks / totalClicks : 0;
            const label = breakdownLabel(dimension, entry.value, locale, t);
            const percent = formatPercent(locale, share);
            return (
              <li title={t('insights.share', { share: percent })}>
                <span class="breakdown-label">
                  {entry.value === undefined ? (
                    <span class="muted">{label}</span>
                  ) : (
                    label
                  )}
                </span>
                <span class="breakdown-value">
                  {formatNumber(locale, entry.clicks)}
                </span>
                <svg
                  class="share"
                  viewBox="0 0 100 4"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <rect class="share-track" width="100" height="4" rx="2" />
                  <rect
                    class="share-fill"
                    width={(share * 100).toFixed(2)}
                    height="4"
                    rx="2"
                  />
                </svg>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
