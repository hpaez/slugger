/** Port: derives a stable, non-reversible identifier for a visitor. */
export interface VisitorIdGenerator {
  /** Returns the same identifier for the same IP and user agent. */
  generate(ipAddress?: string, userAgent?: string): Promise<string>;
}
