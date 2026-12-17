import type {
  LinkListItem,
  LinkSortKey,
  ListLinksResult,
} from '../../../../../application/link/types/list-links.types';
import {
  formatDate,
  formatDateTime,
  formatNumber,
} from '../../../../i18n/formatters';
import type { MessageKey, Translator } from '../../../../i18n/types/i18n.types';
import { linksListHref } from '../../list-links-params';
import { CsrfField } from '../components/csrf-field';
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
  const expiresAt = link.expiresAt;
  return (
    <tr>
      <td data-label={t('links.column.link')}>
        <a
          class="short-link"
          href={`/${slug}`}
          target="_blank"
          rel="noopener"
          title={`${shortHost}/${slug}`}
        >
          <span class="short-host">/</span>
          {slug}
        </a>
        {link.title ? <div class="cell-note">{link.title}</div> : undefined}
      </td>
      <td class="destination" data-label={t('links.column.destination')}>
        <a href={destination} rel="noopener noreferrer" title={destination}>
          {destination}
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
      <td class="nowrap" data-label={t('links.column.created')}>
        <time
          datetime={new Date(link.createdAt).toISOString()}
          title={formatDateTime(locale, link.createdAt, timeZone)}
        >
          {formatDate(locale, link.createdAt, timeZone)}
        </time>
      </td>
      <td class="numeric" data-label={t('links.column.clicks')}>
        {formatNumber(locale, item.totalClicks)}
      </td>
      <td class="numeric" data-label={t('links.column.recent')}>
        {formatNumber(locale, item.recentClicks)}
      </td>
      <td class="actions" data-label={t('links.column.actions')}>
        <div class="row-actions">
          <a href={`/admin/links/${id}`}>{t('links.action.stats')}</a>
          <a href={`/admin/links/${id}/edit`}>{t('links.action.edit')}</a>
          <form
            method="post"
            action={`/admin/links/${id}/${link.isActive ? 'pause' : 'resume'}`}
          >
            <CsrfField token={csrfToken} />
            <button type="submit" class="link-button">
              {t(link.isActive ? 'links.action.pause' : 'links.action.resume')}
            </button>
          </form>
          <a class="danger" href={`/admin/links/${id}/delete`}>
            {t('links.action.delete')}
          </a>
        </div>
      </td>
    </tr>
  );
}

const SORTABLE: Readonly<Record<LinkSortKey, SortableColumn>> = {
  slug: { key: 'slug', label: 'links.column.link' },
  created: { key: 'created', label: 'links.column.created' },
  clicks: { key: 'clicks', label: 'links.column.clicks', numeric: true },
  recent: { key: 'recent', label: 'links.column.recent', numeric: true },
};

/**
 * Links page: search, a sortable table of every link with its status and click counts,
 * or an empty state.
 *
 * @param props - Rows, criteria, page settings and translator.
 * @returns The page content.
 */
export function LinksPage(props: LinksPageProps) {
  const { result, locale, t, notice } = props;
  const { items, criteria } = result;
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

  if (items.length === 0 && search === undefined) {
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
            {t('links.count', { count: formatNumber(locale, items.length) })}
          </span>
        </h1>
        {newLink}
      </div>
      {banner}
      <form class="toolbar" method="get" action="/admin" role="search">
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
        {criteria.sort === 'created' ? undefined : (
          <input type="hidden" name="sort" value={criteria.sort} />
        )}
        {criteria.sort === 'created' ? undefined : (
          <input type="hidden" name="dir" value={criteria.direction} />
        )}
        <button type="submit">{t('links.search.submit')}</button>
        {search === undefined ? undefined : (
          <a
            class="button-secondary"
            href={linksListHref(
              criteria.sort === 'created'
                ? {}
                : { sort: criteria.sort, direction: criteria.direction },
            )}
          >
            {t('links.search.clear')}
          </a>
        )}
      </form>
      {items.length === 0 ? (
        <section class="card empty-state">
          <h2>{t('links.noResults.title', { query: search ?? '' })}</h2>
          <p>{t('links.noResults.body')}</p>
        </section>
      ) : (
        <div class="card table-wrap">
          <table class="links-table">
            <thead>
              <tr>
                <SortHeader column={SORTABLE.slug} criteria={criteria} t={t} />
                <th scope="col">{t('links.column.destination')}</th>
                <th scope="col">{t('links.column.status')}</th>
                <SortHeader
                  column={SORTABLE.created}
                  criteria={criteria}
                  t={t}
                />
                <SortHeader
                  column={SORTABLE.clicks}
                  criteria={criteria}
                  t={t}
                />
                <SortHeader
                  column={SORTABLE.recent}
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
    </>
  );
}
