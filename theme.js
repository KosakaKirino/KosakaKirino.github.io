(() => {
  const storageKey = "kosakakirino-theme";
  const root = document.documentElement;

  function readTheme() {
    try {
      return localStorage.getItem(storageKey) === "light" ? "light" : "dark";
    } catch {
      return root.dataset.theme || "dark";
    }
  }

  function applyTheme(theme) {
    root.dataset.theme = theme;
    const button = document.getElementById("theme-switch");
    if (button) {
      button.textContent = theme === "dark" ? "Light mode" : "Dark mode";
    }
  }

  applyTheme(readTheme());
  document.addEventListener("DOMContentLoaded", () => {
    const button = document.getElementById("theme-switch");
    if (!button) return;
    applyTheme(readTheme());
    button.hidden = false;
    button.addEventListener("click", () => {
      const next = root.dataset.theme === "dark" ? "light" : "dark";
      applyTheme(next);
      try {
        localStorage.setItem(storageKey, next);
      } catch {
        // The current page can still switch if browser storage is disabled.
      }
    });
  });

  window.addEventListener("pageshow", () => applyTheme(readTheme()));
  window.addEventListener("storage", (event) => {
    if (event.key === storageKey || event.key === null) applyTheme(readTheme());
  });
})();
