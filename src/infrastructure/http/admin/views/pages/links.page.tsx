import { LINK_STATUSES } from '../../../../../application/link/list-links.use-case';
import type {
  LinkListItem,
  LinkSortKey,
  ListLinksResult,
} from '../../../../../application/link/types/list-links.types';
import type { LinkStatus } from '../../../../../domain/link/types/link.types';
import {
  formatDate,
  formatDateTime,
  formatNumber,
} from '../../../../i18n/formatters';
import type {
  Locale,
  MessageKey,
  Translator,
} from '../../../../i18n/types/i18n.types';
import { linksListHref } from '../../list-links-params';
import { CopyButton } from '../components/copy-button';
import { CsrfField } from '../components/csrf-field';
import { Sparkline } from '../components/sparkline';
import type { LinksPageProps } from '../../types/admin.types';

/** A sortable column header. */
interface SortableColumn {
  /** Sort key of the column. */
  key: LinkSortKey;
  /** Header text. */
  label: MessageKey;
  /** Right-aligns numbers. */
  numeric?: boolean;
}

/** Properties of a sortable header cell. */
interface SortHeaderProps {
  /** The column. */
  column: SortableColumn;
  /** Criteria the list was built with. */
  criteria: ListLinksResult['criteria'];
  /** Translator bound to the page's language. */
  t: Translator;
}

/** Properties of a link row. */
interface LinkRowProps extends Omit<LinksPageProps, 'result' | 'notice'> {
  /** The link and its counts. */
  item: LinkListItem;
}

/**
 * Header cell that sorts the list by its column; a second click reverses the order.
 *
 * @param props - Column, current criteria and translator.
 * @returns The header cell.
 */
function SortHeader({ column, criteria, t }: SortHeaderProps) {
  const active = criteria.sort === column.key;
  const next = active
    ? criteria.direction === 'asc'
      ? 'desc'
      : 'asc'
    : undefined;
  return (
    <th
      scope="col"
      class={column.numeric ? 'numeric' : undefined}
      aria-sort={
        active
          ? criteria.direction === 'asc'
            ? 'ascending'
            : 'descending'
          : undefined
      }
    >
      <a
        class="sort"
        href={linksListHref({
          search: criteria.search,
          status: criteria.status,
          sort: column.key,
          direction: next,
        })}
      >
        {t(column.label)}
        <span class="sort-indicator" aria-hidden="true">
          {active ? (criteria.direction === 'asc' ? '▲' : '▼') : ''}
        </span>
      </a>
    </th>
  );
}

/** A destination split for display. */
interface DestinationParts {
  /** Host without `www.`. */
  host: string;
  /** Path, query and fragment; empty for the bare host. */
  rest: string;
}

/**
 * Splits a destination into its host, shown in full, and the rest, shown faint.
 *
 * @param destination - The destination URL.
 * @returns The host without `www.`, and the path, query and fragment.
 */
export function splitDestination(destination: string): DestinationParts {
  const url = new URL(destination);
  const rest = `${url.pathname}${url.search}${url.hash}`;
  return {
    host: url.host.replace(/^www\./, ''),
    rest: rest === '/' ? '' : rest,
  };
}

/**
 * Table row for one link.
 *
 * @param props - The row, page settings and translator.
 * @returns The row.
 */
function LinkRow({
  item,
  shortHost,
  locale,
  t,
  timeZone,
  csrfToken,
}: LinkRowProps) {
  const { link } = item;
  const id = link.id.toString();
  const slug = link.slug.toString();
  const destination = link.destinationUrl.toString();
  const { host, rest } = splitDestination(destination);
  const expiresAt = link.expiresAt;
  const monthClicks = item.dailyClicks.reduce((sum, n) => sum + n, 0);
  return (
    <tr>
      <td data-label={t('links.column.link')}>
        <div class="slug-cell">
          <a
            class="short-link"
            href={`/admin/links/${id}`}
            title={t('links.action.stats')}
          >
            <span class="short-host">/</span>
            {slug}
          </a>
          <CopyButton text={`https://${shortHost}/${slug}`} t={t} />
        </div>
        {link.title ? <div class="cell-note">{link.title}</div> : undefined}
      </td>
      <td class="destination" data-label={t('links.column.destination')}>
        <a href={destination} rel="noopener noreferrer" title={destination}>
          <span class="destination-host">{host}</span>
          <span class="destination-rest">{rest}</span>
        </a>
      </td>
      <td class="status" data-label={t('links.column.status')}>
        <div>
          <span class={`badge badge-${item.status}`}>
            {t(`links.status.${item.status}`)}
          </span>
          {expiresAt !== undefined ? (
            <div class="cell-note">
              {t(
                item.status === 'expired' ? 'links.expired' : 'links.expires',
                {
                  date: formatDateTime(locale, expiresAt, timeZone),
                },
              )}
            </div>
          ) : undefined}
        </div>
      </td>
      <td class="nowrap col-created" data-label={t('links.column.created')}>
        <time
          datetime={new Date(link.createdAt).toISOString()}
          title={formatDateTime(locale, link.createdAt, timeZone)}
        >
          {formatDate(locale, link.createdAt, timeZone)}
        </time>
      </td>
      <td class="spark-cell" data-label={t('links.column.daily')}>
        <Sparkline
          values={item.dailyClicks}
          label={t('links.daily', { count: formatNumber(locale, monthClicks) })}
        />
      </td>
      <td class="numeric col-recent" data-label={t('links.column.recent')}>
        {formatNumber(locale, item.recentClicks)}
      </td>
      <td class="numeric strong" data-label={t('links.column.clicks')}>
        {formatNumber(locale, item.totalClicks)}
      </td>
      <td class="actions">
        <details class="menu">
          <summary class="icon-button" aria-label={t('links.column.actions')}>
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
              <circle cx="12" cy="5" r="1.6" />
              <circle cx="12" cy="12" r="1.6" />
              <circle cx="12" cy="19" r="1.6" />
            </svg>
          </summary>
          <div class="menu-list">
            <a href={`/admin/links/${id}`}>{t('links.action.stats')}</a>
            <a href={`/${slug}`} target="_blank" rel="noopener">
              {t('links.action.open')}
            </a>
            <a href={`/admin/links/${id}/edit`}>{t('links.action.edit')}</a>
            <form
              method="post"
              action={`/admin/links/${id}/${link.isActive ? 'pause' : 'resume'}`}
            >
              <CsrfField token={csrfToken} />
              <button type="submit" class="link-button">
                {t(
                  link.isActive ? 'links.action.pause' : 'links.action.resume',
                )}
              </button>
            </form>
            <a class="danger" href={`/admin/links/${id}/delete`}>
              {t('links.action.delete')}
            </a>
          </div>
        </details>
      </td>
    </tr>
  );
}

/** Properties of the summary strip. */
interface SummaryProps {
  /** The list. */
  result: ListLinksResult;
  /** Display language. */
  locale: Locale;
  /** Translator. */
  t: Translator;
}

/**
 * Key figures across every link: clicks in the last day and month, links by state and the
 * busiest link.
 *
 * @param props - The list, language and translator.
 * @returns The strip.
 */
function Summary({ result, locale, t }: SummaryProps) {
  const { summary } = result;
  const { top, counts } = summary;
  return (
    <div class="stat-tiles">
      <section class="card stat-tile">
        <h2>{t('links.summary.recent')}</h2>
        <p class="stat-value">{formatNumber(locale, summary.recentClicks)}</p>
      </section>
      <section class="card stat-tile">
        <h2>{t('links.summary.month')}</h2>
        <p class="stat-value">
          {formatNumber(locale, summary.dailyClicksTotal)}
        </p>
        <Sparkline
          values={summary.dailyClicks}
          label={t('links.daily', {
            count: formatNumber(locale, summary.dailyClicksTotal),
          })}
        />
      </section>
      <section class="card stat-tile">
        <h2>{t('links.summary.active')}</h2>
        <p class="stat-value">{formatNumber(locale, counts.active)}</p>
        <p class="hint">
          {t('links.summary.inactive', {
            paused: formatNumber(locale, counts.paused),
            expired: formatNumber(locale, counts.expired),
          })}
        </p>
      </section>
      <section class="card stat-tile">
        <h2>{t('links.summary.top')}</h2>
        {top ? (
          <>
            <p class="stat-value stat-slug">
              <a href={`/admin/links/${top.link.id.toString()}`}>
                /{top.link.slug.toString()}
              </a>
            </p>
            <p class="hint">
              {t('links.summary.topClicks', {
                count: formatNumber(locale, top.recentClicks),
              })}
            </p>
          </>
        ) : (
          <p class="stat-value stat-none">{t('links.summary.none')}</p>
        )}
      </section>
    </div>
  );
}

/**
 * Criteria to carry into another link of the list, leaving out the default order.
 *
 * @param criteria - Criteria the list was built with.
 * @returns Search, status and, unless it is the default, the order.
 */
function carried(criteria: ListLinksResult['criteria']) {
  const { search, status, sort, direction } = criteria;
  return sort === 'created'
    ? { search, status }
    : { search, status, sort, direction };
}

/** Properties of the state tabs. */
interface StatusTabsProps {
  /** The list. */
  result: ListLinksResult;
  /** Display language. */
  locale: Locale;
  /** Translator. */
  t: Translator;
}

/**
 * Links that show only the links in one state, each with how many there are.
 *
 * @param props - The list, language and translator.
 * @returns The tabs.
 */
function StatusTabs({ result, locale, t }: StatusTabsProps) {
  const { criteria, summary } = result;
  const options: (LinkStatus | undefined)[] = [undefined, ...LINK_STATUSES];
  return (
    <nav class="tabs" aria-label={t('links.filter.label')}>
      {options.map(status => (
        <a
          class="tab"
          href={linksListHref({ ...carried(criteria), status })}
          aria-current={status === criteria.status ? 'true' : undefined}
        >
          {status === undefined
            ? t('links.filter.all')
            : t(`links.status.${status}`)}
          <span class="tab-count">
            {formatNumber(locale, summary.counts[status ?? 'all'])}
          </span>
        </a>
      ))}
    </nav>
  );
}

const SORTABLE: Readonly<Record<LinkSortKey, SortableColumn>> = {
  slug: { key: 'slug', label: 'links.column.link' },
  created: { key: 'created', label: 'links.column.created' },
  clicks: { key: 'clicks', label: 'links.column.clicks', numeric: true },
  recent: { key: 'recent', label: 'links.column.recent', numeric: true },
};

/**
 * Keeps the sort order in a form that changes the other criteria.
 *
 * @param props - The criteria.
 * @returns Hidden inputs, unless the order is the default.
 */
function KeepCriteria({
  criteria,
}: {
  /** Criteria the list was built with. */
  criteria: ListLinksResult['criteria'];
}) {
  return (
    <>
      {criteria.status === undefined ? undefined : (
        <input type="hidden" name="status" value={criteria.status} />
      )}
      {criteria.sort === 'created' ? undefined : (
        <>
          <input type="hidden" name="sort" value={criteria.sort} />
          <input type="hidden" name="dir" value={criteria.direction} />
        </>
      )}
    </>
  );
}

/**
 * Links page: key figures, tabs by state, search and a sortable table of every link with its
 * clicks, or an empty state.
 *
 * @param props - Rows, criteria, page settings and translator.
 * @returns The page content.
 */
export function LinksPage(props: LinksPageProps) {
  const { result, locale, t, notice } = props;
  const { items, criteria, summary } = result;
  const search = criteria.search;
  const banner = notice ? (
    <p class="notice" role="status">
      {t(`notice.${notice.kind}`, { slug: notice.slug })}
    </p>
  ) : undefined;
  const newLink = (
    <a class="button" href="/admin/links/new">
      {t('links.new')}
    </a>
  );

  if (summary.counts.all === 0 && search === undefined) {
    return (
      <>
        <div class="page-header">
          <h1>{t('links.title')}</h1>
          {newLink}
        </div>
        {banner}
        <section class="card empty-state">
          <h2>{t('links.empty.title')}</h2>
          <p>{t('links.empty.body')}</p>
        </section>
      </>
    );
  }

  return (
    <>
      <div class="page-header">
        <h1>
          {t('links.title')}{' '}
          <span class="muted">
            {t('links.count', {
              count: formatNumber(locale, summary.counts.all),
            })}
          </span>
        </h1>
        {newLink}
      </div>
      {banner}
      {search === undefined ? (
        <Summary result={result} locale={locale} t={t} />
      ) : undefined}
      <div class="card list-card">
        <div class="list-toolbar">
          <StatusTabs result={result} locale={locale} t={t} />
          <form class="search-form" method="get" action="/admin" role="search">
            <label class="visually-hidden" for="link-search">
              {t('links.search.label')}
            </label>
            <input
              id="link-search"
              type="search"
              name="q"
              value={search ?? ''}
              placeholder={t('links.search.placeholder')}
              maxlength={200}
            />
            <KeepCriteria criteria={criteria} />
            <button type="submit" class="button-secondary">
              {t('links.search.submit')}
            </button>
            {search === undefined ? undefined : (
              <a
                class="button-secondary"
                href={linksListHref({
                  ...carried(criteria),
                  search: undefined,
                })}
              >
                {t('links.search.clear')}
              </a>
            )}
          </form>
        </div>
        {items.length === 0 ? (
          <section class="empty-state">
            {search === undefined ? (
              <h2>{t('links.noneInStatus')}</h2>
            ) : (
              <>
                <h2>{t('links.noResults.title', { query: search })}</h2>
                <p>{t('links.noResults.body')}</p>
              </>
            )}
          </section>
        ) : (
          <div class="table-wrap">
            <table class="links-table list-table">
              <thead>
                <tr>
                  <SortHeader
                    column={SORTABLE.slug}
                    criteria={criteria}
                    t={t}
                  />
                  <th scope="col">{t('links.column.destination')}</th>
                  <th scope="col">{t('links.column.status')}</th>
                  <SortHeader
                    column={SORTABLE.created}
                    criteria={criteria}
                    t={t}
                  />
                  <th scope="col">{t('links.column.daily')}</th>
                  <SortHeader
                    column={SORTABLE.recent}
                    criteria={criteria}
                    t={t}
                  />
                  <SortHeader
                    column={SORTABLE.clicks}
                    criteria={criteria}
                    t={t}
                  />
                  <th scope="col">
                    <span class="visually-hidden">
                      {t('links.column.actions')}
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map(item => (
                  <LinkRow {...props} item={item} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
