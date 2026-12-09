/* ============================================================
   page-notifs.js — notification centre + event log
   ============================================================ */
PAGES.notifs = {
  render: function (view) {
    var mine = myNotifs();
    var unread = unreadCount();
    var isMgmt = ["gm", "admin", "quality"].indexOf(CURUSER().role) >= 0;

    var html = "";
    html += '<div class="phead"><div class="h"><h1>' + esc(t("nf.title")) + "</h1><p>" + esc(t("nf.sub")) + "</p></div>" +
      '<div class="acts">' + (unread ? '<button class="btn sm ghost" id="nfRead">' + IC.check + esc(t("nf.markAll")) + "</button>" : "") + "</div></div>";

    html += '<div class="card pad0" style="margin-bottom:14px"><div class="card-h" style="padding:13px 16px 10px;margin-bottom:0">' +
      '<div class="ic">' + IC.bell + "</div><h2>" + esc(t("nf.mine")) + "</h2>" +
      '<div class="r"><span class="chip n">' + esc(t("nf.unread", { n: num(unread) })) + "</span></div></div>";

    if (!mine.length) {
      html += '<div class="empty-state">' + IC.bell + "<b>" + esc(t("nf.empty")) + "</b></div></div>";
    } else {
      html += '<div class="nf-w">' + mine.map(function (n) {
        var un = (n.readBy || []).indexOf(CURUSER().id) < 0;
        return '<div class="nf' + (un ? " un" : "") + '" data-nf="' + esc(n.id) + '">' +
          '<span class="nf-ic k-' + esc(n.kind) + '">' + nfIcon(n.kind) + "</span>" +
          '<div class="nf-tx"><b>' + esc(nfTitle(n)) + "</b>" +
          "<small>" + esc(nfBody(n)) + "</small>" +
          '<span class="nf-at">' + iso(String(n.at).replace("T", " ").slice(0, 16)) + "</span></div>" +
          (un ? '<span class="nf-dot"></span>' : "") +
          "</div>";
      }).join("") + "</div></div>";
    }

    /* management: the whole log across roles */
    if (isMgmt) {
      var all = notifList().slice().sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
      html += '<div class="card pad0"><div class="card-h" style="padding:13px 16px 10px;margin-bottom:0">' +
        '<div class="ic">' + IC.list + "</div><h2>" + esc(t("nf.log")) + "</h2>" +
        '<div class="r"><span class="chip n">' + esc(t("nf.count", { n: num(all.length) })) + "</span></div></div>";
      if (!all.length) {
        html += '<div class="empty-state">' + IC.list + "<b>" + esc(t("nf.empty")) + "</b></div></div>";
      } else {
        html += '<div class="tw"><table class="tbl resp"><thead><tr>' +
          "<th>" + esc(t("nf.colWhen")) + "</th><th>" + esc(t("nf.colWhat")) + "</th>" +
          "<th>" + esc(t("nf.colSample")) + "</th><th>" + esc(t("nf.colTo")) + "</th></tr></thead><tbody>";
        all.forEach(function (n) {
          html += "<tr>" +
            '<td data-h="' + esc(t("nf.colWhen")) + '"><span style="direction:ltr;display:inline-block">' +
              esc(String(n.at).replace("T", " ").slice(0, 16)) + "</span></td>" +
            '<td data-h="' + esc(t("nf.colWhat")) + '">' + esc(nfTitle(n)) + "</td>" +
            '<td data-h="' + esc(t("nf.colSample")) + '">' + (n.no ? '<span class="num">' + esc(n.no) + "</span>" : "—") + "</td>" +
            '<td data-h="' + esc(t("nf.colTo")) + '">' + esc(n.to.map(function (r) { return roleName(r); }).join(" · ")) + "</td>" +
            "</tr>";
        });
        html += "</tbody></table></div></div>";
      }
    }

    view.innerHTML = html;

    var rb = $("#nfRead", view);
    if (rb) rb.onclick = function () { markAllRead(); applyChrome(); renderRoute(); };
    $$("[data-nf]", view).forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute("data-nf");
        markRead(id);
        var n = notifList().filter(function (x) { return x.id === id; })[0];
        applyChrome();
        if (n && n.sampleId) { go("register"); PAGES.register.openCard(n.sampleId); }
        else renderRoute();
      };
    });
  }
};

function nfIcon(kind) {
  if (kind === "wait") return IC.plus;
  if (kind === "numbered") return IC.check;
  if (kind === "toLab" || kind === "inLab") return IC.swap;
  if (kind === "start") return IC.flask;
  if (kind === "done") return IC.check;
  if (kind === "submit") return IC.up;
  if (kind === "approve") return IC.check;
  if (kind === "return") return IC.reset;
  return IC.warn;
}
function nfTitle(n) {
  var mat = matName(n.mat);
  if (n.kind === "wait") return t("nf.k.wait", { type: mat });
  if (n.kind === "numbered") return t("nf.k.numbered", { type: mat, no: n.no });
  if (n.kind === "toLab") return t("nf.k.toLab", { no: n.no || "-" });
  if (n.kind === "inLab") return t("nf.k.inLab", { no: n.no || "-" });
  if (n.kind === "start") return t("nf.k.start", { no: n.no || "-" });
  if (n.kind === "done") return t("nf.k.done", { no: n.no || "-" });
  if (n.kind === "submit") return t("nf.k.submit", { no: n.no || "-" });
  if (n.kind === "approve") return t("nf.k.approve", { no: n.no || "-" });
  if (n.kind === "return") return t("nf.k.return", { no: n.no || "-" });
  if (n.kind === "due7") return t("nf.k.due", { no: n.no || "-", d: "7" });
  if (n.kind === "due28") return t("nf.k.due", { no: n.no || "-", d: "28" });
  return n.kind;
}
function nfBody(n) {
  var parts = [];
  if (n.no) parts.push(n.no);
  parts.push(matName(n.mat));
  var list = testsOf({ mat: n.mat, tests: n.tests || [] });
  if (list.length) parts.push(list.map(testLabel).join(" · "));
  return parts.join("  |  ");
}
