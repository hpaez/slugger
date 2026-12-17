import type { ClickRepository } from '../../../domain/click/click.repository';
import type { Click } from '../../../domain/click/types/click.types';
import { toSqlBoolean } from './sql-boolean';

/**
 * Column values for a click, in table order; unknown values are stored as NULL. Column names are constants here, never built
 * from input, so the statement is always the same and fully parameterized.
 *
 * @param click - Click to store.
 * @returns Pairs of column name and value.
 */
function toColumns(click: Click): readonly (readonly [string, unknown])[] {
  const { geo, network, source, client, privacy } = click;
  return [
    ['link_id', click.linkId],
    ['clicked_at', click.clickedAt],
    ['ip_address', click.ipAddress],
    ['visitor_id', click.visitorId],
    ['is_bot', toSqlBoolean(click.isBot)],
    ['country', geo.country],
    ['region', geo.region],
    ['region_code', geo.regionCode],
    ['city', geo.city],
    ['postal_code', geo.postalCode],
    ['continent', geo.continent],
    ['latitude', geo.latitude],
    ['longitude', geo.longitude],
    ['timezone', geo.timezone],
    ['is_eu_country', toSqlBoolean(geo.isEuCountry)],
    ['asn', network.asn],
    ['as_organization', network.asOrganization],
    ['colo', network.colo],
    ['http_protocol', network.httpProtocol],
    ['tls_version', network.tlsVersion],
    ['referrer', source.referrer],
    ['referrer_host', source.referrerHost],
    ['referrer_type', source.referrerType],
    ['utm_source', source.utmSource],
    ['utm_medium', source.utmMedium],
    ['utm_campaign', source.utmCampaign],
    ['utm_term', source.utmTerm],
    ['utm_content', source.utmContent],
    ['query_string', source.queryString],
    ['user_agent', client.userAgent],
    ['browser_name', client.browserName],
    ['browser_version', client.browserVersion],
    ['engine_name', client.engineName],
    ['os_name', client.osName],
    ['os_version', client.osVersion],
    ['device_type', client.deviceType],
    ['device_vendor', client.deviceVendor],
    ['device_model', client.deviceModel],
    ['in_app_browser', client.inAppBrowser],
    ['accept_language', client.acceptLanguage],
    ['language', client.language],
    ['do_not_track', toSqlBoolean(privacy.doNotTrack)],
    ['global_privacy_control', toSqlBoolean(privacy.globalPrivacyControl)],
  ];
}

/** Adapter: clicks stored in Cloudflare D1. */
export class D1ClickRepository implements ClickRepository {
  constructor(private readonly db: D1Database) {}

  async save(click: Click): Promise<void> {
    const columns = toColumns(click);
    const names = columns.map(([name]) => name).join(', ');
    const placeholders = columns.map(() => '?').join(', ');
    await this.db
      .prepare(`INSERT INTO clicks (${names}) VALUES (${placeholders})`)
      .bind(...columns.map(([, value]) => value ?? null))
      .run();
  }
}
