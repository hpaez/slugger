import { UAParser } from 'ua-parser-js';
import type {
  ParsedUserAgent,
  UserAgentParser,
} from '../../application/ports/user-agent-parser';
import type { DeviceType } from '../../domain/click/types/click.types';

const DEVICE_TYPES: Readonly<Record<string, DeviceType>> = {
  mobile: 'mobile',
  tablet: 'tablet',
  smarttv: 'tv',
  console: 'console',
  wearable: 'wearable',
};

/** ua-parser-js leaves the device type empty for desktops; these systems confirm one. */
const DESKTOP_OS =
  /^(Windows|Mac OS|macOS|Linux|Ubuntu|Debian|Fedora|Chrome OS|Chromium OS)/;

/** Adapter: user-agent parsing with ua-parser-js 1.x (MIT). */
export class UaParserJsUserAgentParser implements UserAgentParser {
  parse(userAgent?: string): ParsedUserAgent {
    if (!userAgent) {
      return {};
    }

    const { browser, engine, os, device } = new UAParser(userAgent).getResult();
    let deviceType: DeviceType | undefined = device.type
      ? (DEVICE_TYPES[device.type] ?? 'other')
      : undefined;
    if (!deviceType && os.name && DESKTOP_OS.test(os.name)) {
      deviceType = 'desktop';
    }

    return {
      browserName: browser.name,
      browserVersion: browser.version,
      engineName: engine.name,
      osName: os.name,
      osVersion: os.version,
      deviceType,
      deviceVendor: device.vendor,
      deviceModel: device.model,
    };
  }
}
