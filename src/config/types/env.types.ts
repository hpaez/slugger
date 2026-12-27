/** Bindings available to the Worker, as configured in `wrangler.jsonc` and secrets. */
export interface Env {
  /** D1 database holding links and clicks. */
  DB: D1Database;
  /** Limits the clicks stored per visitor network; every click is stored without it. */
  CLICK_RATE_LIMITER?: RateLimit;
  /** Secret mixed into visitor IDs; keep it stable once set. */
  VISITOR_ID_SALT?: string;
  /** Cloudflare Access team domain, e.g. `team.cloudflareaccess.com`. */
  ACCESS_TEAM_DOMAIN?: string;
  /** Application Audience (AUD) tag of the Access application that protects `/admin`. */
  ACCESS_AUD?: string;
  /** IANA time zone for dates in the admin panel, e.g. `America/Santiago`; UTC by default. */
  ADMIN_TIME_ZONE?: string;
  /** `disabled` turns sign-in off; honored only for requests to the local machine. */
  ADMIN_AUTH?: string;
  /** Unfinished features to turn on, separated by commas; all off by default. */
  FEATURE_FLAGS?: string;
}
