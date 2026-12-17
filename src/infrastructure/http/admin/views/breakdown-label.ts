import type { BreakdownDimension } from '../../../../application/analytics/types/link-insights.types';
import { countryName, languageName } from '../../../i18n/formatters';
import type {
  Locale,
  MessageKey,
  Translator,
} from '../../../i18n/types/i18n.types';

const DEVICE_LABELS: Readonly<Record<string, MessageKey>> = {
  desktop: 'device.desktop',
  mobile: 'device.mobile',
  tablet: 'device.tablet',
  tv: 'device.tv',
  console: 'device.console',
  wearable: 'device.wearable',
  other: 'device.other',
};

/**
 * Names a breakdown value for people: country codes and language tags become names in the
 * page language, device types are translated, and a missing value says why it is missing.
 *
 * @param dimension - What the value is.
 * @param value - The stored value; undefined when unknown.
 * @param locale - Display language.
 * @param t - Translator.
 * @returns The label.
 */
export function breakdownLabel(
  dimension: BreakdownDimension,
  value: string | undefined,
  locale: Locale,
  t: Translator,
): string {
  if (value === undefined) {
    return t(dimension === 'referrer' ? 'insights.direct' : 'insights.unknown');
  }
  switch (dimension) {
    case 'country':
      return countryName(locale, value);
    case 'city': {
      // Stored as "City, CC": name the country in the page language.
      const match = /^(.*), ([A-Z]{2})$/.exec(value);
      return match
        ? `${match[1] ?? ''}, ${countryName(locale, match[2] ?? '')}`
        : value;
    }
    case 'language':
      return languageName(locale, value);
    case 'device': {
      const key = DEVICE_LABELS[value];
      return key ? t(key) : value;
    }
    default:
      return value;
  }
}
