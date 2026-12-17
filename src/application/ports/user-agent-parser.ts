import type { DeviceType } from '../../domain/click/types/click.types';

/** Browser, engine, operating system and device read from a User-Agent; null when unknown. */
export interface ParsedUserAgent {
  /** Browser name, e.g. "Chrome". */
  browserName: string | null;
  /** Browser version. */
  browserVersion: string | null;
  /** Rendering engine, e.g. "Blink". */
  engineName: string | null;
  /** Operating system name. */
  osName: string | null;
  /** Operating system version. */
  osVersion: string | null;
  /** Kind of device. */
  deviceType: DeviceType | null;
  /** Device maker. */
  deviceVendor: string | null;
  /** Device model. */
  deviceModel: string | null;
}

/** Port: turns a User-Agent header into structured client details. */
export interface UserAgentParser {
  /** Parses a User-Agent header; every field is null when it cannot be read. */
  parse(userAgent: string | null): ParsedUserAgent;
}
