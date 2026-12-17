/*
 * Admin panel behavior that needs a script: copy buttons and closing action menus. Every
 * page works without it; copy buttons stay hidden until it runs.
 */
(() => {
  const COPIED_FOR_MS = 1500;

  /**
   * Shows copy buttons and copies their `data-copy` text when pressed.
   */
  function setUpCopyButtons() {
    for (const button of document.querySelectorAll("button[data-copy]")) {
      if (!navigator.clipboard) {
        continue;
      }
      button.hidden = false;
      button.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(button.dataset.copy ?? "");
        } catch {
          return;
        }
        const label = button.getAttribute("aria-label");
        button.classList.add("copied");
        button.setAttribute("aria-label", button.dataset.copied ?? "");
        setTimeout(() => {
          button.classList.remove("copied");
          button.setAttribute("aria-label", label ?? "");
        }, COPIED_FOR_MS);
      });
    }
  }

  /**
   * Closes open action menus on a click elsewhere or on Escape, and keeps one open at a time.
   */
  function setUpMenus() {
    const menus = () => document.querySelectorAll("details.menu[open]");
    document.addEventListener("click", event => {
      for (const menu of menus()) {
        if (!menu.contains(event.target)) {
          menu.open = false;
        }
      }
    });
    document.addEventListener("keydown", event => {
      if (event.key !== "Escape") {
        return;
      }
      for (const menu of menus()) {
        menu.open = false;
        menu.querySelector("summary")?.focus();
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    setUpCopyButtons();
    setUpMenus();
  });
})();
