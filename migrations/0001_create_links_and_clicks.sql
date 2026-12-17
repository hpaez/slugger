-- Short links and the clicks they receive.
-- All timestamps are Unix epoch milliseconds (UTC).

CREATE TABLE links (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  slug            TEXT    NOT NULL UNIQUE COLLATE NOCASE, -- path after the domain, e.g. "launch"
  destination_url TEXT    NOT NULL,                       -- http(s) URL the slug redirects to
  title           TEXT,                                   -- optional label shown in the admin panel
  is_active       INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)), -- paused links return 404
  expires_at      INTEGER,                                -- optional; expired links return 404
  created_at      INTEGER NOT NULL,
  updated_at      INTEGER NOT NULL
);

-- One row per click, with every piece of metadata the request carries, so any
-- time window or breakdown can be computed at query time.
CREATE TABLE clicks (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  link_id          INTEGER NOT NULL REFERENCES links (id) ON DELETE CASCADE,
  clicked_at       INTEGER NOT NULL,

  -- Visitor
  ip_address       TEXT,              -- raw client IP (CF-Connecting-IP)
  visitor_id       TEXT,              -- stable anonymous hash used to count unique visitors
  is_bot           INTEGER NOT NULL DEFAULT 0 CHECK (is_bot IN (0, 1)), -- crawlers and link previewers

  -- Location (Cloudflare request.cf)
  country          TEXT,              -- ISO 3166-1 alpha-2
  region           TEXT,
  region_code      TEXT,
  city             TEXT,
  postal_code      TEXT,
  continent        TEXT,
  latitude         REAL,
  longitude        REAL,
  timezone         TEXT,              -- IANA name, e.g. "America/Santiago"
  is_eu_country    INTEGER CHECK (is_eu_country IN (0, 1)),

  -- Network (Cloudflare request.cf)
  asn              INTEGER,
  as_organization  TEXT,              -- ISP or network owner
  colo             TEXT,              -- Cloudflare data center that served the request
  http_protocol    TEXT,
  tls_version      TEXT,

  -- Source
  referrer         TEXT,
  referrer_host    TEXT,
  referrer_type    TEXT,              -- direct | social | search | email | other
  utm_source       TEXT,
  utm_medium       TEXT,
  utm_campaign     TEXT,
  utm_term         TEXT,
  utm_content      TEXT,
  query_string     TEXT,              -- full query string of the short link request

  -- Client
  user_agent       TEXT,
  browser_name     TEXT,
  browser_version  TEXT,
  engine_name      TEXT,
  os_name          TEXT,
  os_version       TEXT,
  device_type      TEXT,              -- desktop | mobile | tablet | tv | console | wearable | other
  device_vendor    TEXT,
  device_model     TEXT,
  in_app_browser   TEXT,              -- e.g. Instagram, WhatsApp, Facebook, TikTok
  accept_language  TEXT,              -- raw Accept-Language header
  language         TEXT,              -- preferred language, e.g. "es-CL"

  -- Privacy signals
  do_not_track     INTEGER CHECK (do_not_track IN (0, 1)),
  global_privacy_control INTEGER CHECK (global_privacy_control IN (0, 1))
);

CREATE INDEX idx_clicks_link_clicked_at ON clicks (link_id, clicked_at);
CREATE INDEX idx_clicks_clicked_at ON clicks (clicked_at);
