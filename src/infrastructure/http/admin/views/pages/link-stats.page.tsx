import type { LinkInsights } from '../../../../../application/analytics/types/link-insights.types';
import type { LinkAnalytics } from '../../../../../application/analytics/types/link-analytics.types';
import { ALL_TIME } from '../../../../../domain/analytics/period';
import { DAY, WEEK } from '../../../../../domain/analytics/time-window';
import type { MessageKey } from '../../../../i18n/types/i18n.types';
import {
  countryFlag,
  formatDate,
  formatDateTime,
  formatNumber,
  formatPercent,
} from '../../../../i18n/formatters';
import type { PageProps } from '../../types/admin.types';
import { breakdownLabel } from '../breakdown-label';
import { BreakdownsSection } from '../components/breakdowns';
import { CopyButton } from '../components/copy-button';
import { CsrfField } from '../components/csrf-field';
import { LatestClicks } from '../components/latest-clicks';
import { PeriodFilter } from '../components/period-filter';
import { TimelineChart } from '../components/timeline-chart';
import { timelineBars } from '../timeline';

/** Properties of the link statistics page. */
export interface LinkStatsPageProps extends PageProps {
  /** The link and its counts for the period. */
  analytics: LinkAnalytics;
  /** Clicks over time, breakdowns and the latest clicks for the period. */
  insights: LinkInsights;
  /** Host the short links live on, e.g. `hpaez.link`. */
  shortHost: string;
  /** The request's CSRF token, for the pause and resume button. */
  csrfToken: string;
}

/**
 * Names what one bar of the chart covers, for the header of its table.
 *
 * @param bucketSize - Time each bar covers, in milliseconds.
 * @returns The translation key.
 */
export function bucketColumnKey(bucketSize: number): MessageKey {
  if (bucketSize < DAY) {
    return 'insights.chart.column.time';
  }
  if (bucketSize === DAY) {
    return 'insights.chart.column.day';
  }
  return bucketSize === WEEK
    ? 'insights.chart.column.week'
    : 'insights.chart.column.period';
}

/**
 * A link's details and its clicks in the period the admin picked: totals, clicks over time,
 * where they come from and the latest ones.
 *
 * @param props - The report and page settings.
 * @returns The page content.
 */
export function LinkStatsPage({
  analytics,
  insights,
  shortHost,
  csrfToken,
  locale,
  t,
  timeZone,
}: LinkStatsPageProps) {
  const { link, count, total, generatedAt, period } = analytics;
  const basePath = `/admin/links/${link.id.toString()}`;
  const ofTotal =
    period.windowId === ALL_TIME
      ? undefined
      : (value: number) => (
          <p class="hint">
            {t('stats.total.ofAll', { count: formatNumber(locale, value) })}
          </p>
        );
  const topCountry = insights.breakdowns.country[0];
  const slug = link.slug.value;
  const destination = link.destinationUrl.value;
  const status = link.statusAt(generatedAt);
  return (
    <>
      <p class="breadcrumb">
        <a href="/admin">← {t('stats.back')}</a>
      </p>
      <div class="page-header detail-header">
        <div>
          <h1>
            <a
              class="short-link"
              href={`/${slug}`}
              target="_blank"
              rel="noopener"
            >
              <span class="short-host">{shortHost}/</span>
              {slug}
            </a>
            <CopyButton text={`https://${shortHost}/${slug}`} t={t} />{' '}
            <span class={`badge badge-${status}`}>
              {t(`links.status.${status}`)}
            </span>
          </h1>
          {link.title ? <p class="muted">{link.title}</p> : undefined}
          <p class="destination-line">
            <a href={destination} rel="noopener noreferrer">
              {destination}
            </a>
          </p>
          <p class="muted">
            <time
              datetime={new Date(link.createdAt).toISOString()}
              title={formatDateTime(locale, link.createdAt, timeZone)}
            >
              {t('stats.created', {
                date: formatDate(locale, link.createdAt, timeZone),
              })}
            </time>
            {link.expiresAt === undefined
              ? undefined
              : ` · ${t(status === 'expired' ? 'links.expired' : 'links.expires', { date: formatDateTime(locale, link.expiresAt, timeZone) })}`}
          </p>
        </div>
        <div class="row-actions">
          <a class="button-secondary" href={`${basePath}/edit`}>
            {t('links.action.edit')}
          </a>
          <form
            method="post"
            action={`${basePath}/${link.isActive ? 'pause' : 'resume'}`}
          >
            <CsrfField token={csrfToken} />
            <button type="submit" class="button-secondary">
              {t(link.isActive ? 'links.action.pause' : 'links.action.resume')}
            </button>
          </form>
          <a
            class="button-secondary"
            href={`${basePath}/clicks.csv`}
            download
            title={t('insights.export.help')}
          >
            {t('insights.export')}
          </a>
          <a class="button-secondary danger" href={`${basePath}/delete`}>
            {t('links.action.delete')}
          </a>
        </div>
      </div>

      <PeriodFilter
        basePath={basePath}
        period={period}
        range={analytics.range}
        progress={analytics.progress}
        locale={locale}
        timeZone={timeZone}
        t={t}
      />

      <div class="stat-tiles">
        <section class="card stat-tile">
          <h2>{t('stats.total.clicks')}</h2>
          <p class="stat-value">{formatNumber(locale, count.clicks)}</p>
          {ofTotal?.(total.clicks)}
        </section>
        <section class="card stat-tile">
          <h2>{t('stats.total.visitors')}</h2>
          <p class="stat-value">{formatNumber(locale, count.visitors)}</p>
          {ofTotal?.(total.visitors)}
        </section>
        <section class="card stat-tile">
          <h2>{t('stats.topCountry')}</h2>
          {topCountry ? (
            <>
              <p class="stat-value stat-text">
                {topCountry.value === undefined ? undefined : (
                  <span class="flag" aria-hidden="true">
                    {countryFlag(topCountry.value)}
                  </span>
                )}
                {breakdownLabel('country', topCountry.value, locale, t)}
              </p>
              <p class="hint">
                {t('insights.share', {
                  share: formatPercent(
                    locale,
                    count.clicks > 0 ? topCountry.clicks / count.clicks : 0,
                  ),
                })}
              </p>
            </>
          ) : (
            <p class="stat-value stat-none">{t('links.summary.none')}</p>
          )}
        </section>
        <section class="card stat-tile">
          <h2>{t('stats.bots')}</h2>
          <p class="stat-value">{formatNumber(locale, insights.botClicks)}</p>
          <p class="hint">{t('stats.bots.help')}</p>
        </section>
      </div>

      <section class="card">
        <TimelineChart
          bars={timelineBars(insights, locale, timeZone)}
          column={t(bucketColumnKey(insights.series.bucketSize))}
          locale={locale}
          t={t}
        />
      </section>

      <section class="section">
        <div class="section-header">
          <h2>{t('insights.breakdowns.title')}</h2>
          <p class="hint">{t('insights.breakdowns.help')}</p>
        </div>
        <BreakdownsSection
          breakdowns={insights.breakdowns}
          totalClicks={count.clicks}
          locale={locale}
          t={t}
        />
      </section>

      <section class="card table-wrap section">
        <div class="card-header">
          <h2>{t('insights.latest.title')}</h2>
          <p class="hint">{t('insights.latest.help')}</p>
        </div>
        <LatestClicks
          clicks={insights.latest}
          locale={locale}
          timeZone={timeZone}
          now={generatedAt}
          t={t}
        />
      </section>
    </>
  );
}
