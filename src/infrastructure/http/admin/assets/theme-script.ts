/** Storage key for the theme chosen in the selector. */
export const THEME_STORAGE_KEY = 'slugger-theme';

/**
 * Theme script, served at `/admin/assets/theme.js` and loaded in `<head>` before the first
 * paint so a saved theme applies without a flash. `system` removes the `data-theme`
 * attribute and lets `prefers-color-scheme` decide.
 */
export const THEME_SCRIPT = /* js */ `
(function () {
  var KEY = '${THEME_STORAGE_KEY}';
  var root = document.documentElement;

  function read() {
    try { return localStorage.getItem(KEY) || 'system'; } catch (e) { return 'system'; }
  }

  function apply(theme) {
    if (theme === 'light' || theme === 'dark') root.setAttribute('data-theme', theme);
    else root.removeAttribute('data-theme');
  }

  apply(read());

  document.addEventListener('DOMContentLoaded', function () {
    var select = document.getElementById('theme-select');
    if (!select) return;
    select.value = read();
    select.addEventListener('change', function () {
      try { localStorage.setItem(KEY, select.value); } catch (e) {}
      apply(select.value);
    });
  });
})();
`;
