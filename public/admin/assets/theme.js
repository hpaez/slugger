/*
 * Admin panel theme script, loaded in <head> before the first paint so a saved theme
 * applies without a flash. "system" removes the data-theme attribute and lets
 * prefers-color-scheme decide.
 */
(() => {
  const STORAGE_KEY = "slugger-theme";
  const THEMES = ["system", "light", "dark"];
  const root = document.documentElement;

  /**
   * Reads the saved theme.
   *
   * @returns {string} The saved theme, or "system".
   */
  function read() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return THEMES.includes(saved) ? saved : "system";
    } catch {
      return "system";
    }
  }

  /**
   * Applies a theme to the document.
   *
   * @param {string} theme - "system", "light" or "dark".
   */
  function apply(theme) {
    if (theme === "light" || theme === "dark") {
      root.setAttribute("data-theme", theme);
    } else {
      root.removeAttribute("data-theme");
    }
  }

  apply(read());

  document.addEventListener("DOMContentLoaded", () => {
    const select = document.getElementById("theme-select");
    if (!(select instanceof HTMLSelectElement)) {
      return;
    }
    select.value = read();
    select.addEventListener("change", () => {
      try {
        localStorage.setItem(STORAGE_KEY, select.value);
      } catch {
        // Storage can be blocked; the theme still applies for this page.
      }
      apply(select.value);
    });
  });
})();
