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

const EMPTY: ParsedUserAgent = {
  browserName: null,
  browserVersion: null,
  engineName: null,
  osName: null,
  osVersion: null,
  deviceType: null,
  deviceVendor: null,
  deviceModel: null,
};

/** Adapter: user-agent parsing with ua-parser-js 1.x (MIT). */
export class UaParserJsUserAgentParser implements UserAgentParser {
  parse(userAgent: string | null): ParsedUserAgent {
    if (!userAgent) {
      return { ...EMPTY };
    }

    const { browser, engine, os, device } = new UAParser(userAgent).getResult();
    let deviceType: DeviceType | null = device.type
      ? (DEVICE_TYPES[device.type] ?? 'other')
      : null;
    if (!deviceType && os.name && DESKTOP_OS.test(os.name)) {
      deviceType = 'desktop';
    }

    return {
      browserName: browser.name ?? null,
      browserVersion: browser.version ?? null,
      engineName: engine.name ?? null,
      osName: os.name ?? null,
      osVersion: os.version ?? null,
      deviceType,
      deviceVendor: device.vendor ?? null,
      deviceModel: device.model ?? null,
    };
  }
}
