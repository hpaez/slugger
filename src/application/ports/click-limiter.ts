/** Port: decides whether a visitor may have one more click stored. */
export interface ClickLimiter {
  /** Counts a click from the address and returns false once it is over the limit. */
  allows(ipAddress?: string): Promise<boolean>;
}
