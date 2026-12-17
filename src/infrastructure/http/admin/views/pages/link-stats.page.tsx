import {
  BREAKDOWN_DIMENSIONS,
  type LinkInsights,
} from '../../../../../application/analytics/types/link-insights.types';
import type {
  ClickCount,
  LinkAnalytics,
  WindowReport,
} from '../../../../../application/analytics/types/link-analytics.types';
import {
  formatDate,
  formatDateTime,
  formatNumber,
} from '../../../../i18n/formatters';
import type { Locale, Translator } from '../../../../i18n/types/i18n.types';
import type { PageProps } from '../../types/admin.types';
import { BreakdownCard } from '../components/breakdown-card';
import { CsrfField } from '../components/csrf-field';
import { LatestClicks } from '../components/latest-clicks';
import { TimelineChart } from '../components/timeline-chart';
import { timelineBars } from '../timeline';

/** Properties of the link statistics page. */
export interface LinkStatsPageProps extends PageProps {
  /** The link and its counts. */
  analytics: LinkAnalytics;
  /** Breakdowns, clicks over time and the latest clicks. */
  insights: LinkInsights;
  /** Host the short links live on, e.g. `hpaez.link`. */
  shortHost: string;
  /** The request's CSRF token, for the pause and resume button. */
  csrfToken: string;
}

/** Properties of a window row. */
interface WindowRowProps {
  /** The window and its counts. */
  report: WindowReport;
  /** Language of the page. */
  locale: Locale;
  /** Translator bound to the page's language. */
  t: Translator;
}

/** Properties of the cells for one reading. */
interface CountCellsProps {
  /** The counts. */
  count: ClickCount;
  /** Header of the reading, for the labels on narrow screens. */
  reading: string;
  /** Language of the page. */
  locale: Locale;
  /** Translator bound to the page's language. */
  t: Translator;
}

/**
 * Clicks and visitors cells for one reading of a window.
 *
 * @param props - Counts, reading, language and translator.
 * @returns Two cells.
 */
function CountCells({ count, reading, locale, t }: CountCellsProps) {
  return (
    <>
      <td
        class="numeric"
        data-label={`${reading} · ${t('stats.column.clicks')}`}
      >
        {formatNumber(locale, count.clicks)}
      </td>
      <td
        class="numeric"
        data-label={`${reading} · ${t('stats.column.visitors')}`}
      >
        {formatNumber(locale, count.visitors)}
      </td>
    </>
  );
}

/**
 * Table row for one window, with both readings.
 *
 * @param props - The window report, language and translator.
 * @returns The row.
 */
function WindowRow({ report, locale, t }: WindowRowProps) {
  const { window, sinceCreation, last } = report;
  return (
    <tr>
      <th scope="row" data-label={t('stats.column.window')}>
        {t(`window.${window.id}`)}
        {sinceCreation.progress === 'in-progress' ? (
          <span class="badge badge-progress" title={t('stats.inProgress.hint')}>
            {t('stats.inProgress')}
          </span>
        ) : undefined}
      </th>
      <CountCells
        count={sinceCreation}
        reading={t('stats.column.sinceCreation')}
        locale={locale}
        t={t}
      />
      <CountCells
        count={last}
        reading={t('stats.column.last')}
        locale={locale}
        t={t}
      />
    </tr>
  );
}

/**
 * A link's details and its clicks in every analytics window.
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
  const { link, total, windows, generatedAt } = analytics;
  const id = link.id.toString();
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
            </a>{' '}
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
          <a class="button-secondary" href={`/admin/links/${id}/edit`}>
            {t('links.action.edit')}
          </a>
          <form
            method="post"
            action={`/admin/links/${id}/${link.isActive ? 'pause' : 'resume'}`}
          >
            <CsrfField token={csrfToken} />
            <button type="submit" class="button-secondary">
              {t(link.isActive ? 'links.action.pause' : 'links.action.resume')}
            </button>
          </form>
          <a
            class="button-secondary"
            href={`/admin/links/${id}/clicks.csv`}
            download
            title={t('insights.export.help')}
          >
            {t('insights.export')}
          </a>
          <a class="button-secondary danger" href={`/admin/links/${id}/delete`}>
            {t('links.action.delete')}
          </a>
        </div>
      </div>

      <div class="stat-tiles">
        <section class="card stat-tile">
          <h2>{t('stats.total.clicks')}</h2>
          <p class="stat-value">{formatNumber(locale, total.clicks)}</p>
        </section>
        <section class="card stat-tile">
          <h2>{t('stats.total.visitors')}</h2>
          <p class="stat-value">{formatNumber(locale, total.visitors)}</p>
        </section>
      </div>

      <section class="card table-wrap">
        <div class="card-header">
          <h2>{t('stats.windows.title')}</h2>
          <p class="hint">{t('stats.windows.help')}</p>
        </div>
        <table class="links-table windows-table">
          <thead>
            <tr>
              <th scope="col" rowspan={2}>
                {t('stats.column.window')}
              </th>
              <th scope="colgroup" colspan={2} class="numeric">
                {t('stats.column.sinceCreation')}
              </th>
              <th scope="colgroup" colspan={2} class="numeric">
                {t('stats.column.last')}
              </th>
            </tr>
            <tr>
              <th scope="col" class="numeric">
                {t('stats.column.clicks')}
              </th>
              <th scope="col" class="numeric">
                {t('stats.column.visitors')}
              </th>
              <th scope="col" class="numeric">
                {t('stats.column.clicks')}
              </th>
              <th scope="col" class="numeric">
                {t('stats.column.visitors')}
              </th>
            </tr>
          </thead>
          <tbody>
            {windows.map(report => (
              <WindowRow report={report} locale={locale} t={t} />
            ))}
          </tbody>
        </table>
      </section>

      <section class="card section">
        <TimelineChart
          basePath={`/admin/links/${id}`}
          period={insights.period}
          bars={timelineBars(insights, locale, timeZone)}
          locale={locale}
          t={t}
        />
      </section>

      <section class="section">
        <div class="section-header">
          <h2>{t('insights.breakdowns.title')}</h2>
          <p class="hint">{t('insights.breakdowns.help')}</p>
        </div>
        <div class="breakdowns">
          {BREAKDOWN_DIMENSIONS.map(dimension => (
            <BreakdownCard
              dimension={dimension}
              entries={insights.breakdowns[dimension]}
              totalClicks={total.clicks}
              locale={locale}
              t={t}
            />
          ))}
        </div>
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
          t={t}
        />
      </section>
    </>
  );
}
