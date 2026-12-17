import type { StoredClick } from '../../../../../application/analytics/types/link-insights.types';
import { formatDateTime } from '../../../../i18n/formatters';
import type { Locale, Translator } from '../../../../i18n/types/i18n.types';
import { breakdownLabel } from '../breakdown-label';

/** Properties of the latest clicks table. */
export interface LatestClicksProps {
  /** Clicks, newest first. */
  clicks: StoredClick[];
  /** Display language. */
  locale: Locale;
  /** IANA time zone of the panel. */
  timeZone: string;
  /** Translator. */
  t: Translator;
}

/**
 * Joins the known parts of a description.
 *
 * @param parts - Parts, some unknown.
 * @returns The known parts separated by " · ", or undefined when none is known.
 */
function join(...parts: (string | undefined)[]): string | undefined {
  const known = parts.filter(part => part !== undefined && part !== '');
  return known.length > 0 ? known.join(' · ') : undefined;
}

/**
 * The latest clicks, one row each, bots marked.
 *
 * @param props - The clicks and page settings.
 * @returns The table, or a note when there are no clicks.
 */
export function LatestClicks({
  clicks,
  locale,
  timeZone,
  t,
}: LatestClicksProps) {
  if (clicks.length === 0) {
    return <p class="muted card-body">{t('insights.latest.empty')}</p>;
  }
  const unknown = t('insights.unknown');
  return (
    <table class="links-table latest-table">
      <thead>
        <tr>
          <th scope="col">{t('insights.latest.column.time')}</th>
          <th scope="col">{t('insights.latest.column.location')}</th>
          <th scope="col">{t('insights.latest.column.source')}</th>
          <th scope="col">{t('insights.latest.column.client')}</th>
          <th scope="col">{t('insights.latest.column.ip')}</th>
        </tr>
      </thead>
      <tbody>
        {clicks.map(click => {
          const { geo, source, client } = click;
          const country =
            geo.country === undefined
              ? undefined
              : breakdownLabel('country', geo.country, locale, t);
          const device =
            client.deviceType === undefined
              ? undefined
              : breakdownLabel('device', client.deviceType, locale, t);
          const browser =
            client.browserName && client.browserVersion
              ? `${client.browserName} ${client.browserVersion}`
              : client.browserName;
          return (
            <tr>
              <td class="nowrap" data-label={t('insights.latest.column.time')}>
                <time datetime={new Date(click.clickedAt).toISOString()}>
                  {formatDateTime(locale, click.clickedAt, timeZone)}
                </time>
                {click.isBot ? (
                  <span class="badge badge-bot">{t('insights.bot')}</span>
                ) : undefined}
              </td>
              <td data-label={t('insights.latest.column.location')}>
                {[geo.city, country].filter(Boolean).join(', ') || unknown}
              </td>
              <td data-label={t('insights.latest.column.source')}>
                {source.referrerHost ?? t('insights.direct')}
                {source.utmCampaign ? (
                  <div class="cell-note">utm: {source.utmCampaign}</div>
                ) : undefined}
              </td>
              <td data-label={t('insights.latest.column.client')}>
                {join(browser, client.osName, device) ?? unknown}
                {client.inAppBrowser ? (
                  <div class="cell-note">{client.inAppBrowser}</div>
                ) : undefined}
              </td>
              <td data-label={t('insights.latest.column.ip')}>
                {click.ipAddress === undefined ? (
                  unknown
                ) : (
                  <span class="mono">{click.ipAddress}</span>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
