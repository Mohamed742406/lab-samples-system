/* ============================================================
   boot.js — start the app and wire the shell
   ============================================================ */
(function () {
  loadDB();
  LANG = DB.ui.lang === "en" ? "en" : "ar";
  if (DB.ui.sun === undefined || DB.ui.sun === null) DB.ui.sun = defaultSun();
  applyChrome();

  /* header buttons */
  $("#btnLang").onclick = function () {
    LANG = LANG === "ar" ? "en" : "ar";
    DB.ui.lang = LANG;
    saveDB();
    applyChrome();
    dueReminders();
  renderRoute();
  };
  $("#btnMode").onclick = function () {
    DB.ui.mode = DB.ui.mode === "dark" ? "light" : "dark";
    saveDB();
    applyChrome();
  };
  $("#btnTheme").onclick = function () {
    var order = ["blue", "teal", "graphite"];
    var i = order.indexOf(DB.ui.theme);
    DB.ui.theme = order[(i + 1) % order.length];
    saveDB();
    applyChrome();
    if (currentRoute() === "settings") renderRoute();
  };
  $("#btnSun").onclick = toggleSun;
  $("#btnHelp").onclick = function () { go("guide"); };
  $("#btnUser").onclick = function () { openUserSwitch(); };
  $("#btnBell").onclick = function () { go("notifs"); };
  $("#burger").onclick = function () {
    if ($("#side").classList.contains("open")) closeDrawer(); else openDrawer();
  };
  $("#veil").onclick = closeDrawer;
  window.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { closeModal(); closeDrawer(); }
  });
  document.addEventListener("click", function (e) {
    var m = document.getElementById("modal");
    if (m && m.classList.contains("on") && e.target === m) closeModal();
  });

  window.addEventListener("hashchange", renderRoute);
  if (!location.hash) location.replace("#/home");
  renderRoute();
})();
