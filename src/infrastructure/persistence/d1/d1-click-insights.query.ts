import {
  BREAKDOWN_DIMENSIONS,
  type BreakdownDimension,
  type Breakdowns,
  type HourlyClicks,
  type StoredClick,
} from '../../../application/analytics/types/link-insights.types';
import type { ClickInsightsQuery } from '../../../application/ports/click-insights.query';
import type { TimeRange } from '../../../domain/analytics/types/time-window.types';
import type {
  DeviceType,
  ReferrerType,
} from '../../../domain/click/types/click.types';
import { fromSqlBoolean } from './sql-boolean';
import type { BreakdownRow, ClickRow, HourRow } from './types/d1-rows.types';

const HOUR = 60 * 60 * 1000;

/** SQL expression for each dimension; only these constants ever reach a statement. */
const DIMENSION_SQL: Readonly<Record<BreakdownDimension, string>> = {
  country: 'country',
  city: "CASE WHEN city IS NULL THEN NULL ELSE city || ', ' || COALESCE(country, '?') END",
  referrer: 'referrer_host',
  browser: 'browser_name',
  os: 'os_name',
  device: 'device_type',
  language: 'language',
};

/**
 * Turns an optional column into an optional property.
 *
 * @param value - Column value.
 * @returns The value, or undefined for NULL.
 */
function opt<T>(value: T | null): T | undefined {
  return value ?? undefined;
}

/**
 * Maps a `clicks` row to a stored click.
 *
 * @param row - The row.
 * @returns The click.
 */
export function toStoredClick(row: ClickRow): StoredClick {
  return {
    id: row.id,
    linkId: row.link_id,
    clickedAt: row.clicked_at,
    ipAddress: opt(row.ip_address),
    visitorId: opt(row.visitor_id),
    isBot: row.is_bot === 1,
    geo: {
      country: opt(row.country),
      region: opt(row.region),
      regionCode: opt(row.region_code),
      city: opt(row.city),
      postalCode: opt(row.postal_code),
      continent: opt(row.continent),
      latitude: opt(row.latitude),
      longitude: opt(row.longitude),
      timezone: opt(row.timezone),
      isEuCountry: fromSqlBoolean(row.is_eu_country),
    },
    network: {
      asn: opt(row.asn),
      asOrganization: opt(row.as_organization),
      colo: opt(row.colo),
      httpProtocol: opt(row.http_protocol),
      tlsVersion: opt(row.tls_version),
    },
    source: {
      referrer: opt(row.referrer),
      referrerHost: opt(row.referrer_host),
      // Storage only ever holds values the domain wrote.
      referrerType: (row.referrer_type ?? 'direct') as ReferrerType,
      utmSource: opt(row.utm_source),
      utmMedium: opt(row.utm_medium),
      utmCampaign: opt(row.utm_campaign),
      utmTerm: opt(row.utm_term),
      utmContent: opt(row.utm_content),
      queryString: opt(row.query_string),
    },
    client: {
      userAgent: opt(row.user_agent),
      browserName: opt(row.browser_name),
      browserVersion: opt(row.browser_version),
      engineName: opt(row.engine_name),
      osName: opt(row.os_name),
      osVersion: opt(row.os_version),
      deviceType: opt(row.device_type) as DeviceType | undefined,
      deviceVendor: opt(row.device_vendor),
      deviceModel: opt(row.device_model),
      inAppBrowser: opt(row.in_app_browser),
      acceptLanguage: opt(row.accept_language),
      language: opt(row.language),
    },
    privacy: {
      doNotTrack: fromSqlBoolean(row.do_not_track),
      globalPrivacyControl: fromSqlBoolean(row.global_privacy_control),
    },
  };
}

/** Adapter: breakdowns, hourly counts and click listings from D1. */
export class D1ClickInsightsQuery implements ClickInsightsQuery {
  constructor(private readonly db: D1Database) {}

  async breakdowns(linkId: number, limit: number): Promise<Breakdowns> {
    // One statement per dimension, sent together in a single round trip.
    const statements = BREAKDOWN_DIMENSIONS.map(dimension =>
      this.db
        .prepare(
          `SELECT ?1 AS dimension, ${DIMENSION_SQL[dimension]} AS value,
                  COUNT(*) AS clicks, COUNT(DISTINCT visitor_id) AS visitors
             FROM clicks
            WHERE link_id = ?2 AND is_bot = 0
            GROUP BY value
            ORDER BY clicks DESC, value IS NULL, value
            LIMIT ?3`,
        )
        .bind(dimension, linkId, limit),
    );
    const results = await this.db.batch<BreakdownRow>(statements);

    const breakdowns = Object.fromEntries(
      BREAKDOWN_DIMENSIONS.map(dimension => [dimension, []]),
    ) as unknown as Breakdowns;
    for (const { results: rows } of results) {
      for (const row of rows) {
        breakdowns[row.dimension as BreakdownDimension].push({
          value: opt(row.value),
          clicks: row.clicks,
          visitors: row.visitors,
        });
      }
    }
    return breakdowns;
  }

  async hourlyClicks(
    linkId: number,
    range: TimeRange,
  ): Promise<HourlyClicks[]> {
    const { results } = await this.db
      .prepare(
        `SELECT clicked_at / ${HOUR.toString()} AS hour, COUNT(*) AS clicks
           FROM clicks
          WHERE link_id = ?1 AND is_bot = 0
            AND clicked_at >= ?2 AND clicked_at < ?3
          GROUP BY hour
          ORDER BY hour`,
      )
      .bind(linkId, range.from, range.to)
      .all<HourRow>();
    return results.map(row => ({ hour: row.hour * HOUR, clicks: row.clicks }));
  }

  async latestClicks(linkId: number, limit: number): Promise<StoredClick[]> {
    const { results } = await this.db
      .prepare(
        'SELECT * FROM clicks WHERE link_id = ?1 ORDER BY id DESC LIMIT ?2',
      )
      .bind(linkId, limit)
      .all<ClickRow>();
    return results.map(toStoredClick);
  }

  async clicksAfter(
    linkId: number,
    afterId: number,
    limit: number,
  ): Promise<StoredClick[]> {
    const { results } = await this.db
      .prepare(
        'SELECT * FROM clicks WHERE link_id = ?1 AND id > ?2 ORDER BY id LIMIT ?3',
      )
      .bind(linkId, afterId, limit)
      .all<ClickRow>();
    return results.map(toStoredClick);
  }
}
