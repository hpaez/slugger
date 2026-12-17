/** Port: derives a stable, non-reversible identifier for a visitor. */
export interface VisitorIdGenerator {
  /** Returns the same identifier for the same IP and user agent. */
  generate(ipAddress: string | null, userAgent: string | null): Promise<string>;
}
