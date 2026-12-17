-- Sample links and clicks for local development. Safe to run more than once:
-- the sample links are deleted first, and their clicks go with them (ON DELETE CASCADE).
-- Apply with `npm run db:seed:local`. Never run it against the production database.

DELETE FROM links
WHERE slug IN ('launch', 'docs', 'newsletter', 'black-friday', 'old-promo', 'github');

INSERT INTO links (slug, destination_url, title, is_active, expires_at, created_at, updated_at)
VALUES
  ('launch', 'https://example.com/blog/launching-slugger', 'Launch announcement', 1, NULL,
   CAST(strftime('%s', 'now', '-40 days') AS INTEGER) * 1000,
   CAST(strftime('%s', 'now', '-40 days') AS INTEGER) * 1000),
  ('docs', 'https://example.com/docs/getting-started?ref=short-link', 'Getting started guide', 1, NULL,
   CAST(strftime('%s', 'now', '-12 days') AS INTEGER) * 1000,
   CAST(strftime('%s', 'now', '-12 days') AS INTEGER) * 1000),
  ('newsletter', 'https://example.com/newsletter/2026-12', NULL, 1,
   CAST(strftime('%s', 'now', '+20 days') AS INTEGER) * 1000,
   CAST(strftime('%s', 'now', '-3 hours') AS INTEGER) * 1000,
   CAST(strftime('%s', 'now', '-3 hours') AS INTEGER) * 1000),
  ('black-friday', 'https://shop.example.com/sale', 'Black Friday sale', 0, NULL,
   CAST(strftime('%s', 'now', '-25 days') AS INTEGER) * 1000,
   CAST(strftime('%s', 'now', '-20 days') AS INTEGER) * 1000),
  ('old-promo', 'https://shop.example.com/promo/spring', 'Spring promo', 1,
   CAST(strftime('%s', 'now', '-60 days') AS INTEGER) * 1000,
   CAST(strftime('%s', 'now', '-200 days') AS INTEGER) * 1000,
   CAST(strftime('%s', 'now', '-200 days') AS INTEGER) * 1000),
  ('github', 'https://github.com/hpaez/slugger', 'Source code', 1, NULL,
   CAST(strftime('%s', 'now', '-1 days') AS INTEGER) * 1000,
   CAST(strftime('%s', 'now', '-1 days') AS INTEGER) * 1000);

-- Clicks spread over each link's life: n clicks, the i-th one i * step minutes after creation
-- (capped at now), one in ten from a bot, countries and browsers in rotation.
WITH RECURSIVE
  plan(slug, total, step_minutes) AS (
    VALUES ('launch', 420, 130), ('docs', 180, 90), ('newsletter', 36, 4),
           ('black-friday', 75, 60), ('old-promo', 240, 400), ('github', 28, 45)
  ),
  seq(slug, i, total, step_minutes) AS (
    SELECT slug, 1, total, step_minutes FROM plan
    UNION ALL
    SELECT slug, i + 1, total, step_minutes FROM seq WHERE i < total
  )
INSERT INTO clicks (link_id, clicked_at, ip_address, visitor_id, is_bot, country, city,
                    referrer_type, browser_name, os_name, device_type, language)
SELECT l.id,
       MIN(l.created_at + seq.i * seq.step_minutes * 60000,
           CAST(strftime('%s', 'now') AS INTEGER) * 1000 - seq.i * 1000),
       '203.0.113.' || (seq.i % 250),
       printf('%032x', seq.i % 97),
       CASE WHEN seq.i % 10 = 0 THEN 1 ELSE 0 END,
       CASE seq.i % 4 WHEN 0 THEN 'CL' WHEN 1 THEN 'AR' WHEN 2 THEN 'US' ELSE 'ES' END,
       CASE seq.i % 4 WHEN 0 THEN 'Santiago' WHEN 1 THEN 'Buenos Aires' WHEN 2 THEN 'Austin' ELSE 'Madrid' END,
       CASE seq.i % 3 WHEN 0 THEN 'direct' WHEN 1 THEN 'social' ELSE 'search' END,
       CASE seq.i % 3 WHEN 0 THEN 'Chrome' WHEN 1 THEN 'Safari' ELSE 'Firefox' END,
       CASE seq.i % 3 WHEN 0 THEN 'Windows' WHEN 1 THEN 'iOS' ELSE 'Android' END,
       CASE seq.i % 2 WHEN 0 THEN 'desktop' ELSE 'mobile' END,
       CASE seq.i % 2 WHEN 0 THEN 'es-CL' ELSE 'en-US' END
FROM seq
JOIN links l ON l.slug = seq.slug;
