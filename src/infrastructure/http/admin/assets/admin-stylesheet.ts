/**
 * Admin panel stylesheet, served at `/admin/assets/styles.css`.
 * Colors are CSS variables with a light palette by default and a dark palette applied
 * either by the system preference or by an explicit data-theme attribute on <html>.
 */
export const ADMIN_STYLESHEET = /* css */ `
:root {
  color-scheme: light;
  --bg: #f6f7f9;
  --surface: #ffffff;
  --surface-muted: #f0f1f4;
  --text: #16171d;
  --text-muted: #5c5f6e;
  --border: #e2e4ea;
  --accent: #4f46e5;
  --accent-hover: #4338ca;
  --accent-contrast: #ffffff;
  --accent-soft: #eef0ff;
  --focus: #6366f1;
  --shadow: 0 1px 2px rgb(16 24 40 / 0.06), 0 1px 3px rgb(16 24 40 / 0.08);
  --radius: 10px;
  --font: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  --mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}

:root[data-theme="dark"] {
  color-scheme: dark;
  --bg: #0e0f13;
  --surface: #16171d;
  --surface-muted: #1d1f26;
  --text: #ececf1;
  --text-muted: #a1a4b2;
  --border: #2a2c35;
  --accent: #818cf8;
  --accent-hover: #a5b4fc;
  --accent-contrast: #0e0f13;
  --accent-soft: #1f2140;
  --focus: #a5b4fc;
  --shadow: 0 1px 2px rgb(0 0 0 / 0.4);
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    color-scheme: dark;
    --bg: #0e0f13;
    --surface: #16171d;
    --surface-muted: #1d1f26;
    --text: #ececf1;
    --text-muted: #a1a4b2;
    --border: #2a2c35;
    --accent: #818cf8;
    --accent-hover: #a5b4fc;
    --accent-contrast: #0e0f13;
    --accent-soft: #1f2140;
    --focus: #a5b4fc;
    --shadow: 0 1px 2px rgb(0 0 0 / 0.4);
  }
}

*, *::before, *::after { box-sizing: border-box; }

html, body { margin: 0; }

body {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--bg);
  color: var(--text);
  font: 15px/1.5 var(--font);
  -webkit-font-smoothing: antialiased;
}

a { color: var(--accent); text-decoration: none; }
a:hover { color: var(--accent-hover); text-decoration: underline; }

:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; border-radius: 4px; }

.skip-link {
  position: absolute;
  left: -9999px;
  top: 8px;
  padding: 8px 12px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}
.skip-link:focus { left: 8px; z-index: 10; }

.topbar {
  position: sticky;
  top: 0;
  z-index: 5;
  background: color-mix(in srgb, var(--surface) 88%, transparent);
  backdrop-filter: saturate(180%) blur(8px);
  border-bottom: 1px solid var(--border);
}

.topbar-inner, .container {
  width: 100%;
  max-width: 1120px;
  margin: 0 auto;
  padding: 0 24px;
}

.topbar-inner {
  display: flex;
  align-items: center;
  gap: 24px;
  height: 60px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--text);
  font-weight: 650;
  letter-spacing: -0.01em;
}
.brand:hover { color: var(--text); text-decoration: none; }

.brand-mark {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background: var(--accent);
  color: var(--accent-contrast);
  font: 700 14px/1 var(--mono);
}

.nav { display: flex; gap: 4px; }

.nav a {
  padding: 6px 10px;
  border-radius: 8px;
  color: var(--text-muted);
  font-weight: 500;
}
.nav a:hover { background: var(--surface-muted); color: var(--text); text-decoration: none; }
.nav a[aria-current="page"] { background: var(--accent-soft); color: var(--accent); }

.controls { margin-left: auto; display: flex; align-items: center; gap: 12px; }

.control { display: flex; align-items: center; gap: 6px; color: var(--text-muted); font-size: 13px; }

select, .segmented a {
  font: inherit;
  font-size: 13px;
  color: var(--text);
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 8px;
}

select { padding: 5px 8px; }

.segmented { display: inline-flex; }
.segmented a { padding: 5px 10px; color: var(--text-muted); }
.segmented a:first-child { border-radius: 8px 0 0 8px; }
.segmented a:last-child { border-radius: 0 8px 8px 0; border-left: 0; }
.segmented a[aria-current="true"] { background: var(--accent-soft); color: var(--accent); font-weight: 600; }
.segmented a:hover { text-decoration: none; color: var(--text); }

main { flex: 1; padding: 32px 0 48px; }

.page-header { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 20px; }

h1 { margin: 0; font-size: 24px; line-height: 1.25; letter-spacing: -0.02em; }

.card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
}

.empty-state { padding: 56px 24px; text-align: center; }
.empty-state h2 { margin: 0 0 6px; font-size: 17px; }
.empty-state p { margin: 0 auto; max-width: 420px; color: var(--text-muted); }

.footer { border-top: 1px solid var(--border); color: var(--text-muted); font-size: 13px; }
.footer .container { display: flex; justify-content: space-between; padding-top: 16px; padding-bottom: 16px; }

@media (max-width: 640px) {
  .topbar-inner { gap: 12px; padding: 0 16px; }
  .container { padding: 0 16px; }
  .control-label { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  .brand-name { display: none; }
}
`;
