import type { DeviceType } from '../../domain/click/types/click.types';

/** Browser, engine, operating system and device read from a User-Agent; undefined when unknown. */
export interface ParsedUserAgent {
  /** Browser name, e.g. "Chrome". */
  browserName?: string;
  /** Browser version. */
  browserVersion?: string;
  /** Rendering engine, e.g. "Blink". */
  engineName?: string;
  /** Operating system name. */
  osName?: string;
  /** Operating system version. */
  osVersion?: string;
  /** Kind of device. */
  deviceType?: DeviceType;
  /** Device maker. */
  deviceVendor?: string;
  /** Device model. */
  deviceModel?: string;
}

/** Port: turns a User-Agent header into structured client details. */
export interface UserAgentParser {
  /** Parses a User-Agent header; every field is undefined when it cannot be read. */
  parse(userAgent?: string): ParsedUserAgent;
}
