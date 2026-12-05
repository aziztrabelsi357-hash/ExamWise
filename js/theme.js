/* =========================================
   EXAMWISE - THEME LOADER
   Loaded in the <head> of every app page so
   the saved theme is applied before the page
   is painted (no "flash" of the light theme).
   It only reads LocalStorage; it never writes.
========================================= */

(() => {
    try {
        const email = localStorage.getItem("examwise_current_user");

        if (!email) return;

        const data = JSON.parse(
            localStorage.getItem("examwise_data_" + encodeURIComponent(email))
        );

        const theme = data && data.settings && data.settings.theme === "dark"
            ? "dark"
            : "light";

        document.documentElement.setAttribute("data-theme", theme);

    } catch (error) {
        document.documentElement.setAttribute("data-theme", "light");
    }
})();
