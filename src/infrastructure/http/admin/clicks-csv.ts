import type { StoredClick } from '../../../application/analytics/types/link-insights.types';

/** A CSV cell: text, a number, a yes/no flag, or nothing. */
type CellValue = string | number | boolean | undefined;

/** Columns of the export, in order: a header and how to read it from a click. */
const COLUMNS: readonly (readonly [
  string,
  (click: StoredClick) => CellValue,
])[] = [
  ['id', c => c.id],
  ['clicked_at_utc', c => new Date(c.clickedAt).toISOString()],
  ['clicked_at_ms', c => c.clickedAt],
  ['is_bot', c => c.isBot],
  ['ip_address', c => c.ipAddress],
  ['visitor_id', c => c.visitorId],
  ['country', c => c.geo.country],
  ['region', c => c.geo.region],
  ['region_code', c => c.geo.regionCode],
  ['city', c => c.geo.city],
  ['postal_code', c => c.geo.postalCode],
  ['continent', c => c.geo.continent],
  ['latitude', c => c.geo.latitude],
  ['longitude', c => c.geo.longitude],
  ['timezone', c => c.geo.timezone],
  ['is_eu_country', c => c.geo.isEuCountry],
  ['asn', c => c.network.asn],
  ['as_organization', c => c.network.asOrganization],
  ['colo', c => c.network.colo],
  ['http_protocol', c => c.network.httpProtocol],
  ['tls_version', c => c.network.tlsVersion],
  ['referrer', c => c.source.referrer],
  ['referrer_host', c => c.source.referrerHost],
  ['referrer_type', c => c.source.referrerType],
  ['utm_source', c => c.source.utmSource],
  ['utm_medium', c => c.source.utmMedium],
  ['utm_campaign', c => c.source.utmCampaign],
  ['utm_term', c => c.source.utmTerm],
  ['utm_content', c => c.source.utmContent],
  ['query_string', c => c.source.queryString],
  ['user_agent', c => c.client.userAgent],
  ['browser_name', c => c.client.browserName],
  ['browser_version', c => c.client.browserVersion],
  ['engine_name', c => c.client.engineName],
  ['os_name', c => c.client.osName],
  ['os_version', c => c.client.osVersion],
  ['device_type', c => c.client.deviceType],
  ['device_vendor', c => c.client.deviceVendor],
  ['device_model', c => c.client.deviceModel],
  ['in_app_browser', c => c.client.inAppBrowser],
  ['accept_language', c => c.client.acceptLanguage],
  ['language', c => c.client.language],
  ['do_not_track', c => c.privacy.doNotTrack],
  ['global_privacy_control', c => c.privacy.globalPrivacyControl],
];

/**
 * Text a spreadsheet may read as a formula: an operator, also in its full-width form, after any
 * blanks, because some programs skip them; or a leading tab or line break.
 */
const FORMULA_START = /^(?:[\t\r\n]|\s*[=+\-@＝＋－＠])/;

/**
 * Writes one CSV cell (RFC 4180). Text a spreadsheet would run as a formula, such as a
 * referrer starting with `=`, gets a leading apostrophe, since visitors control that text.
 *
 * @param value - The value.
 * @returns The cell, quoted when needed.
 */
export function csvCell(value: CellValue): string {
  if (value === undefined) {
    return '';
  }
  if (typeof value === 'boolean') {
    return value ? 'true' : 'false';
  }
  if (typeof value === 'number') {
    return value.toString();
  }
  const text = FORMULA_START.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/**
 * Writes one CSV line, ended with CRLF as RFC 4180 asks.
 *
 * @param cells - The values.
 * @returns The line.
 */
function csvLine(cells: readonly CellValue[]): string {
  return `${cells.map(csvCell).join(',')}\r\n`;
}

/** Header line of the export. */
export const CSV_HEADER = csvLine(COLUMNS.map(([name]) => name));

/**
 * Streams clicks as CSV: a byte order mark so spreadsheets read UTF-8, the header, then one
 * line per click as each page arrives.
 *
 * @param pages - Pages of clicks, oldest first.
 * @returns The CSV body.
 */
export function clicksCsv(
  pages: AsyncIterable<StoredClick[]>,
): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  const iterator = pages[Symbol.asyncIterator]();
  return new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode(`\uFEFF${CSV_HEADER}`));
    },
    async pull(controller) {
      const result = await iterator.next();
      if (result.done === true) {
        controller.close();
        return;
      }
      const lines = result.value.map(click =>
        csvLine(COLUMNS.map(([, read]) => read(click))),
      );
      controller.enqueue(encoder.encode(lines.join('')));
    },
    async cancel() {
      await iterator.return?.(undefined);
    },
  });
}
