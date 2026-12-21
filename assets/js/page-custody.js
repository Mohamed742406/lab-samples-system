/* ============================================================
   page-custody.js — handover & receipt (chain of custody)
   ============================================================ */
PAGES.custody = {
  render: function (view) {
    var me = CURUSER();
    var showOffice = can("recvOffice"), showLab = can("recvLab");
    if (!showOffice && !showLab) { toast(t("new.noPerm"), "err"); go("home"); return; }

    var html = "";
    html += '<div class="phead"><div class="h"><h1>' + esc(t("cu.title")) + "</h1><p>" + esc(t("cu.sub")) + "</p></div></div>";

    if (showOffice) html += queueCard("office", t("cu.officeQueue"), pendingOffice());
    if (showLab) html += queueCard("lab", t("cu.labQueue"), pendingLab());
    if (showLab) html += workCard("lab", t("rp.workQueue"), labWorkQueue(), IC.flask);
    if (isManager() || CURUSER().role === "gm" || CURUSER().role === "quality") {
      html += workCard("review", t("rp.reviewQueue"), reviewQueue(), IC.check);
    }

    view.innerHTML = html;

    $$("[data-assign]", view).forEach(function (b) { b.onclick = function () { assignNumber(b.getAttribute("data-assign")); }; });
    $$("[data-hand]", view).forEach(function (b) { b.onclick = function () { handToLab(b.getAttribute("data-hand")); }; });
    $$("[data-recv]", view).forEach(function (b) { b.onclick = function () { receiveInLab(b.getAttribute("data-recv")); }; });
    $$("[data-open]", view).forEach(function (b) { b.onclick = function () { PAGES.register.openCard(b.getAttribute("data-open")); }; });
    wireWorkQueues(view);
  }
};

function queueCard(kind, title, rows) {
  var html = '<div class="card pad0" style="margin-bottom:14px">' +
    '<div class="card-h" style="padding:13px 16px 10px;margin-bottom:0"><div class="ic">' + IC.swap + "</div>" +
    "<h2>" + esc(title) + '</h2><div class="r"><span class="chip n">' + num(rows.length) + "</span></div></div>";
  if (!rows.length) {
    html += '<div class="empty-state">' + IC.check + "<b>" + esc(t("cu.none")) + "</b></div></div>";
    return html;
  }
  var full = can("seeClient");
  html += '<div class="tw"><table class="tbl resp"><thead><tr>' +
    "<th>" + esc(t("reg.colNo")) + "</th><th>" + esc(t("reg.colType")) + "</th>" +
    (full ? "<th>" + esc(t("reg.colProject")) + "</th><th>" + esc(t("reg.colSite")) + "</th>" : "") +
    "<th>" + esc(t("new.tests")) + "</th>" +
    (full ? "<th>" + esc(t("cu.photos")) + "</th><th>" + esc(t("reg.colSampler")) + "</th>" : "") +
    "<th>" + esc(full ? t("reg.colDate") : t("reg.received")) + "</th><th class=\"acts\">" + esc(t("c.actions")) + "</th></tr></thead><tbody>";
  rows.forEach(function (s) {
    var action = "";
    if (kind === "office") action = '<button class="btn sm" data-assign="' + esc(s.id) + '">' + IC.check + esc(t("cu.recvNumber")) + "</button>";
    else action = '<button class="btn sm" data-recv="' + esc(s.id) + '">' + IC.check + esc(t("cu.recvLab")) + "</button>";
    html += "<tr>" +
      '<td data-h="' + esc(t("reg.colNo")) + '">' + (s.no
        ? '<span class="num">' + esc(s.no) + "</span>"
        : '<span class="chip o">' + esc(t("cu.pendingNo")) + "</span>") + "</td>" +
      '<td data-h="' + esc(t("reg.colType")) + '"><span class="chip ' + matChipClass(s.mat) + '">' + esc(matName(s.mat)) + "</span></td>" +
      (full ? '<td data-h="' + esc(t("reg.colProject")) + '">' + esc(s.project || "-") + "</td>" +
      '<td data-h="' + esc(t("reg.colSite")) + '">' + esc(s.site || "-") + "</td>" : "") +
      '<td data-h="' + esc(t("new.tests")) + '">' + (testsOf(s).length
        ? testsOf(s).map(function (x) { return '<span class="chip n tst-chip">' + esc(testLabel(x)) + "</span>"; }).join(" ")
        : '<span class="muted">—</span>') + "</td>" +
      (full ? '<td data-h="' + esc(t("cu.photos")) + '">' + num((s.photos || []).length) + "</td>" +
      '<td data-h="' + esc(t("reg.colSampler")) + '">' + esc(s.sampler || "-") + "</td>" : "") +
      '<td data-h="' + esc(t("reg.received")) + '"><span style="direction:ltr;display:inline-block">' +
        esc(full ? s.date : (s.received ? String(s.received).slice(0, 10) : "—")) + "</span></td>" +
      '<td class="acts" data-h="' + esc(t("c.actions")) + '">' +
      '<button class="btn sm ghost" data-open="' + esc(s.id) + '">' + IC.eye + esc(t("reg.view")) + "</button> " + action +
      "</td></tr>";
  });
  html += "</tbody></table></div></div>";
  return html;
}

/* ---------- officer: receive + assign the number ---------- */
function assignNumber(id) {
  var s = findSample(id);
  if (!s || !can("recvOffice")) return;
  if (!codingReady()) {
    openModal({
      title: t("cu.noCodingT"),
      body: '<div class="note amber">' + IC.warn + "<span>" + esc(t("cu.noCoding")) + "</span></div>",
      footer: [{ label: t("c.close"), cls: "ghost", onClick: closeModal }]
    });
    return;
  }
  var suggest = nextNumber(s.mat, LAB().numFrom === "sample" ? s.date : todayISO());
  openModal({
    title: t("cu.assignTitle"),
    body: '<div class="note blue" style="margin-bottom:12px">' + IC.warn + "<span>" + esc(t("cu.assignHint")) + "</span></div>" +
      '<div class="f" id="asF"><label>' + esc(t("reg.colNo")) + ' <span class="req">*</span></label>' +
      '<input type="text" id="asNo" value="' + esc(suggest) + '" autocomplete="off" spellcheck="false" dir="ltr"></div>' +
      '<div class="muted" style="margin-top:8px">' + esc(t("cu.receiveBy")) + ": " + esc((CURUSER().name || roleName(CURUSER().role))) + "</div>",
    footer: [
      { label: t("c.cancel"), cls: "ghost", onClick: closeModal },
      {
        label: t("cu.recvNumber"), icon: IC.check, onClick: function () {
          var v = toLatinDigits($("#asNo").value).trim();
          if (!v) { $("#asF").classList.add("err"); toast(t("cu.assignErr"), "err"); return; }
          if (numberTaken(v, s.id)) { $("#asF").classList.add("err"); toast(t("cu.dupNo"), "err"); return; }
          s.no = v;
          s.received = new Date().toISOString();
          s.status = "office";
          custodyStamp(s, "receive", "office");
          notify("numbered", s, ["officer", "admin"]);
          saveDB();
          closeModal();
          toast(t("cu.done"));
          renderSidebar();
          renderRoute();
          /* the label belongs to the moment the number is given: offer it right away */
          openModal({
            title: t("lbl.print"),
            body: '<div class="note blue" style="margin-bottom:12px">' + IC.warn + "<span>" + esc(t("lbl.afterReceive")) + "</span></div>" +
              LBL.html(s),
            footer: [
              { label: t("c.close"), cls: "ghost", onClick: closeModal },
              { label: t("lbl.print"), icon: IC.print, onClick: function () { LBL.printOne(s); } }
            ]
          });
        }
      }
    ],
    after: function () {
      var i = $("#asNo");
      if (i) { i.focus(); i.select(); }
    }
  });
}

/* ---------- officer: hand the sample to the lab ---------- */
function handToLab(id) {
  var s = findSample(id);
  if (!s || !can("recvOffice")) return;
  s.status = "to_lab";
  custodyStamp(s, "handover", "lab");
  notify("toLab", s, ["lab", "admin"]);
  saveDB();
  toast(t("cu.done"));
  renderSidebar();
  renderRoute();
}

/* ---------- lab: confirm receipt ---------- */
function receiveInLab(id) {
  var s = findSample(id);
  if (!s || !can("recvLab")) return;
  s.status = "lab";
  custodyStamp(s, "receive", "lab");
  notify("inLab", s, ["officer", "admin", "quality", "gm"]);
  saveDB();
  toast(t("cu.done"));
  renderSidebar();
  renderRoute();
}

/* ---------- lab: start crushing / testing, then finish ---------- */
function startTest(id) {
  var s = findSample(id);
  if (!s || !can("recvLab")) return;
  s.started = new Date().toISOString();
  notify("start", s, ["officer", "admin"]);
  saveDB();
  toast(t("cu.done"));
  renderRoute();
}
function finishSample(id) {
  var s = findSample(id);
  if (!s || !can("recvLab")) return;
  s.finished = new Date().toISOString();
  notify("done", s, ["officer", "admin", "quality", "gm"]);
  saveDB();
  toast(t("cu.done"));
  renderRoute();
}

/* ---------- shared blocks: status chip, photos, custody timeline ---------- */
function statusChip(s) {
  var st = sampleStatus(s);
  var cls = st === "lab" ? "g" : st === "to_lab" ? "b" : st === "office" ? "n"
    : st === "draft" ? "n" : st === "submitted" ? "b" : st === "approved" ? "g" : st === "returned" ? "r" : "o";
  return '<span class="chip st-chip ' + cls + '">' + esc(statusLabel(s)) + "</span>";
}
function photosBlock(s) {
  var list = s.photos || [];
  if (!list.length) return "";
  return '<div class="ph-w"><div class="ph-t">' + esc(t("cu.photos")) + "</div><div class=\"ph-l\">" +
    list.map(function (src, i) {
      return '<button class="ph" data-ph="' + i + '"><img src="' + esc(src) + '" alt=""></button>';
    }).join("") + "</div></div>";
}
function custodyBlock(s) {
  var list = s.custody || [];
  var steps = list.slice();
  if (!steps.length) {
    return '<div class="cu-w"><div class="ph-t">' + esc(t("cu.timeline")) + '</div><div class="muted">' + esc(t("cu.noCustody")) + "</div></div>";
  }
  return '<div class="cu-w"><div class="ph-t">' + esc(t("cu.timeline")) + "</div>" +
    steps.map(function (c) {
      var acts = {
        handover: ["cu.handoverBy", "h", IC.up], receive: ["cu.receiveBy", "r", IC.down],
        draft: ["cu.draftBy", "h", IC.sample], submit: ["cu.submitBy", "h", IC.up],
        approve: ["cu.approveBy", "r", IC.check], return: ["cu.returnBy", "h", IC.reset]
      };
      var m = acts[c.act] || acts.receive;
      var act = t(m[0]);
      var d = String(c.at || "").replace("T", " ").slice(0, 16);
      return '<div class="cu-row"><span class="cu-ic ' + m[1] + '">' + m[2] + "</span>" +
        '<span class="cu-tx"><b>' + esc(act) + "</b><small>" + esc(c.name || "-") + " · " + esc(roleName(c.role)) + "</small></span>" +
        '<span class="cu-at">' + iso(d) + "</span></div>";
    }).join("") + "</div>";
}
/* open a photo full size */
function showPhoto(src) {
  openModal({ title: t("cu.photos"), wide: true, body: '<img src="' + esc(src) + '" style="width:100%;border-radius:12px;display:block" alt="">', footer: [{ label: t("c.close"), onClick: closeModal }] });
}
