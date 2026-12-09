/* ============================================================
   page-guide.js
   ============================================================ */
PAGES.guide = {
  render: function (view) {
    var keys = [
      ["gd.g1", "gd.g1b"],
      ["gd.g2", "gd.g2b"],
      ["gd.g3", "gd.g3b"],
      ["gd.g4", "gd.g4b"],
      ["gd.g5", "gd.g5b"],
      ["gd.g6", "gd.g6b"],
      ["gd.g7", "gd.g7b"],
      ["gd.g8", "gd.g8b"]
    ];
    var html = '<div class="phead"><div class="h"><h1>' + esc(t("gd.title")) + "</h1><p>" + esc(t("gd.sub")) + "</p></div>" +
      '<div class="acts"><button class="btn sm ghost" id="gdPrint">' + IC.print + esc(t("c.print")) + "</button></div></div>";
    html += '<div class="card">';
    keys.forEach(function (k, i) {
      html += '<details class="guide"' + (i === 0 ? " open" : "") + "><summary>" + esc(t(k[0])) + "</summary>" +
        '<div class="gbody">' + t(k[1]) + "</div></details>";
    });
    html += "</div>";
    view.innerHTML = html;

    $("#gdPrint", view).onclick = function () {
      var body = keys.map(function (k) {
        return '<h2 style="font-size:12pt;margin:4mm 0 1.5mm;color:#1e3a5f">' + esc(t(k[0])) + "</h2><div style=\"font-size:9.5pt;line-height:1.9\">" + t(k[1]) + "</div>";
      }).join("");
      printHTML('<div class="print-sheet"><div class="ps-h"><div><h1>' + esc(t("gd.title")) + "</h1>" +
        '<div class="lab">' + esc(t("app.title")) + "</div></div>" +
        '<div style="font-size:8pt;color:#333">' + esc(todayISO()) + "</div></div>" + body + "</div>");
    };
  }
};
