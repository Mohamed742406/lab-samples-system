/* ============================================================
   page-report.js — closing stage: draft report, handover to the
   technical manager, approval or return with a note.
   every material carries its own specimen fields and its own
   draft report layout.
   ============================================================ */

/* ---------------- specimen fields per material ---------------- */
var SPEC_DEFS = {
  C: [],
  S: [
    { k: "depthFrom", ar: "العمق من (م)", en: "Depth from (m)", type: "num" },
    { k: "depthTo", ar: "العمق إلى (م)", en: "Depth to (m)", type: "num" },
    { k: "sType", ar: "نوع العينة", en: "Sample type", type: "select", opts: [["dist", "مقلقلة", "Disturbed"], ["undist", "غير مقلقلة", "Undisturbed"], ["shelby", "أسطوانة (Shelby)", "Shelby tube"]] },
    { k: "loc", ar: "الموقع / الإحداثيات", en: "Location / coordinates", type: "text" }
  ],
  A: [
    { k: "kind", ar: "نوع العينة", en: "Sample type", type: "select", opts: [["core", "لُب أسطواني", "Core"], ["loose", "عينة مفكوكة", "Loose"]] },
    { k: "dia", ar: "قطر اللُب (مم)", en: "Core diameter (mm)", type: "num" },
    { k: "thick", ar: "سُمك الطبقة (مم)", en: "Layer thickness (mm)", type: "num" },
    { k: "station", ar: "الموقع / المحطة", en: "Location / station", type: "text" }
  ]
};
/* keeps a number or a mixed value in reading order inside an RTL line */
function bdi(v) { return "<bdi>" + esc(v) + "</bdi>"; }
function specDefs(mat) { return SPEC_DEFS[mat] || []; }
function specDef(def) { return LANG === "en" ? def.en : def.ar; }
function specOptLabel(o) { return LANG === "en" ? (o[2] || o[1]) : o[1]; }
function specValueText(mat, key, val) {
  var defs = specDefs(mat);
  for (var i = 0; i < defs.length; i++) {
    if (defs[i].k !== key) continue;
    if (defs[i].type === "select") {
      var o = defs[i].opts || [];
      for (var j = 0; j < o.length; j++) if (o[j][0] === val) return specOptLabel(o[j]);
      return val;
    }
    return val;
  }
  return val;
}
/* rows of [label, value] for the card and the print sheets */
function specRows(s) {
  var out = [];
  var sp = s.spec || {};
  specDefs(s.mat).forEach(function (d) {
    var v = sp[d.k];
    if (v === undefined || v === null || String(v).trim() === "") return;
    out.push([specDef(d), String(specValueText(s.mat, d.k, v))]);
  });
  return out;
}
/* the site form block for the chosen material */
function specFormHTML(mat, cur) {
  var defs = specDefs(mat);
  if (!defs.length) return "";
  cur = cur || {};
  return '<div class="grid c2" style="margin-top:11px">' + defs.map(function (d) {
    var v = cur[d.k] === undefined ? "" : cur[d.k];
    if (d.type === "select") {
      return '<div class="f"><label>' + esc(specDef(d)) + "</label>" +
        '<select data-sp="' + esc(d.k) + '"><option value="">—</option>' +
        d.opts.map(function (o) {
          return '<option value="' + esc(o[0]) + '"' + (String(v) === o[0] ? " selected" : "") + ">" + esc(specOptLabel(o)) + "</option>";
        }).join("") + "</select></div>";
    }
    return '<div class="f"><label>' + esc(specDef(d)) + "</label>" +
      '<input type="text"' + (d.type === "num" ? ' inputmode="decimal"' : "") + ' data-sp="' + esc(d.k) + '" value="' + esc(v) + '" autocomplete="off"></div>';
  }).join("") + "</div>";
}
function readSpecForm(root) {
  var out = {};
  $$("[data-sp]", root).forEach(function (inp) {
    var v = String(inp.value || "").trim();
    if (v) out[inp.getAttribute("data-sp")] = v;
  });
  return out;
}

/* ---------------- report record ---------------- */
function reportOf(s) {
  if (!s.report || typeof s.report !== "object") s.report = { results: [], concl: "", note: "", tech: null, mgr: null, returns: [] };
  var r = s.report;
  if (!Array.isArray(r.results)) r.results = [];
  if (!Array.isArray(r.returns)) r.returns = [];
  return r;
}
function resultFor(s, testId) {
  var r = reportOf(s);
  for (var i = 0; i < r.results.length; i++) if (r.results[i].testId === testId) return r.results[i];
  return null;
}
function hasReport(s) { return !!(s.report && Array.isArray(s.report.results) && s.report.results.length); }
function verdictChip(v) {
  if (v === "ok") return '<span class="chip g">' + esc(t("rp.ok")) + "</span>";
  if (v === "no") return '<span class="chip o">' + esc(t("rp.no")) + "</span>";
  return '<span class="muted">—</span>';
}
function stageOf(s) {
  var st = sampleStatus(s);
  return st === "draft" || st === "submitted" || st === "approved" || st === "returned" ? st : "";
}

/* ---------------- lab technician: fill / update the draft ---------------- */
function openDraft(id) {
  var s = findSample(id);
  if (!s) return;
  if (!can("recvLab")) { toast(t("new.noPerm"), "err"); return; }
  var tests = testsOf(s);
  var rep = reportOf(s);
  var last = rep.returns.length ? rep.returns[rep.returns.length - 1] : null;

  var body = "";
  if (last) {
    body += '<div class="note amber" style="margin-bottom:12px">' + IC.warn + "<span><b>" + esc(t("rp.mgrNote")) + ":</b> " +
      esc(last.note) + '<br><small>' + esc(last.name || "-") + " · " + iso(String(last.at).replace("T", " ").slice(0, 16)) + "</small></span></div>";
  }
  var sp = specRows(s);
  if (sp.length) {
    body += '<div class="ph-t">' + esc(t("rp.specimen")) + '</div><div class="kv rp-kv">' +
      sp.map(function (r) { return "<div><b>" + esc(r[0]) + "</b><span>" + esc(r[1]) + "</span></div>"; }).join("") + "</div>";
  }
  body += '<div class="ph-t" style="margin-top:14px">' + esc(t("rp.results")) + "</div>";
  if (!tests.length) {
    body += '<div class="muted">' + esc(t("rp.noTests")) + "</div>";
  } else {
    body += '<div class="tw"><table class="tbl resp rp-tbl"><thead><tr>' +
      "<th>" + esc(t("rp.test")) + "</th><th>" + esc(t("rp.val")) + "</th><th>" + esc(t("rp.unit")) + "</th>" +
      "<th>" + esc(t("rp.spec")) + "</th><th>" + esc(t("rp.verdict")) + "</th><th>" + esc(t("rp.note")) + "</th>" +
      "</tr></thead><tbody>";
    tests.forEach(function (x) {
      var r = resultFor(s, x.id) || { val: "", unit: x.unit || "", spec: x.spec || "", ok: "", note: "" };
      var tid = esc(x.id);
      body += "<tr>" +
        '<td data-h="' + esc(t("rp.test")) + '">' + esc(testLabel(x)) + "</td>" +
        '<td data-h="' + esc(t("rp.val")) + '"><input class="rp-in" data-r-val="' + tid + '" value="' + esc(r.val || "") + '" autocomplete="off" inputmode="decimal"></td>' +
        '<td data-h="' + esc(t("rp.unit")) + '"><input class="rp-in" data-r-unit="' + tid + '" value="' + esc(r.unit || "") + '" autocomplete="off"></td>' +
        '<td data-h="' + esc(t("rp.spec")) + '"><input class="rp-in" data-r-spec="' + tid + '" value="' + esc(r.spec || "") + '" autocomplete="off"></td>' +
        '<td data-h="' + esc(t("rp.verdict")) + '"><select class="rp-in" data-r-ok="' + tid + '">' +
        '<option value=""' + (!r.ok ? " selected" : "") + ">—</option>" +
        '<option value="ok"' + (r.ok === "ok" ? " selected" : "") + ">" + esc(t("rp.ok")) + "</option>" +
        '<option value="no"' + (r.ok === "no" ? " selected" : "") + ">" + esc(t("rp.no")) + "</option>" +
        "</select></td>" +
        '<td data-h="' + esc(t("rp.note")) + '"><input class="rp-in" data-r-note="' + tid + '" value="' + esc(r.note || "") + '" autocomplete="off"></td>' +
        "</tr>";
    });
    body += "</tbody></table></div>";
  }
  body += '<div class="f" style="margin-top:12px"><label for="rpConcl">' + esc(t("rp.concl")) + "</label>" +
    '<textarea id="rpConcl" placeholder="' + esc(t("rp.conclPh")) + '">' + esc(rep.concl || "") + "</textarea></div>";
  body += '<div class="f" style="margin-top:10px"><label for="rpNote">' + esc(t("rp.techNote")) + "</label>" +
    '<textarea id="rpNote" placeholder="' + esc(t("rp.techNotePh")) + '">' + esc(rep.note || "") + "</textarea></div>";

  var foot = [{ label: t("c.close"), cls: "ghost", onClick: closeModal }];
  foot.push({
    label: t("rp.save"), icon: IC.sample, onClick: function () { saveDraft(id, false); }
  });
  foot.push({
    label: t("rp.saveSubmit"), icon: IC.up, onClick: function () { saveDraft(id, true); }
  });
  openModal({ title: t("rp.formTitle", { no: s.no || "-" }), wide: true, body: body, footer: foot });
}

function readDraft(box) {
  var out = { results: [], concl: "", note: "" };
  $$("[data-r-val]", box).forEach(function (inp) {
    var id = inp.getAttribute("data-r-val");
    function gv(attr) {
      var el = box.querySelector("[" + attr + '="' + id + '"]');
      return el ? String(el.value || "").trim() : "";
    }
    out.results.push({ testId: id, val: String(inp.value || "").trim(), unit: gv("data-r-unit"), spec: gv("data-r-spec"), ok: gv("data-r-ok"), note: gv("data-r-note") });
  });
  var c = box.querySelector("#rpConcl"), n = box.querySelector("#rpNote");
  out.concl = c ? String(c.value || "").trim() : "";
  out.note = n ? String(n.value || "").trim() : "";
  return out;
}
function saveDraft(id, submit) {
  var s = findSample(id);
  if (!s || !can("recvLab")) return;
  var box = document.getElementById("modalBox");
  var data = readDraft(box);
  var tests = testsOf(s);
  if (submit && tests.length) {
    var missing = tests.filter(function (x) {
      var r = null;
      data.results.forEach(function (d) { if (d.testId === x.id) r = d; });
      return !r || !r.val;
    });
    if (missing.length) { toast(t("rp.missingVal"), "err"); return; }
  }
  var rep = reportOf(s);
  rep.results = data.results;
  rep.concl = data.concl;
  rep.note = data.note;
  rep.tech = { name: CURUSER().name || roleName(CURUSER().role), id: CURUSER().id, at: new Date().toISOString() };
  s.finished = s.finished || rep.tech.at;
  if (submit) {
    s.status = "submitted";
    rep.mgr = null;
    custodyStamp(s, "submit", "admin");
    notify("submit", s, ["admin", "gm"]);
    toast(t("rp.submitted"));
  } else {
    if (sampleStatus(s) !== "approved" && sampleStatus(s) !== "submitted") s.status = "draft";
    if (!(s.custody || []).some(function (c) { return c.act === "draft"; })) custodyStamp(s, "draft", "");
    toast(t("rp.saved"));
  }
  saveDB();
  closeModal();
  renderSidebar();
  renderRoute();
}
function submitDraft(id) {
  var s = findSample(id);
  if (!s || !can("recvLab")) return;
  var tests = testsOf(s);
  var rep = reportOf(s);
  if (tests.length && rep.results.length < tests.length) { openDraft(id); return; }
  var missing = tests.filter(function (x) { var r = resultFor(s, x.id); return !r || !r.val; });
  if (missing.length) { openDraft(id); return; }
  confirmDlg(t("rp.submit"), esc(t("rp.submitConfirm", { no: s.no || "-" })), t("rp.submit"), function () {
    s.status = "submitted";
    rep.mgr = null;
    custodyStamp(s, "submit", "admin");
    notify("submit", s, ["admin", "gm"]);
    saveDB();
    toast(t("rp.submitted"));
    renderSidebar();
    renderRoute();
  }, false);
}

/* ---------------- technical manager: approve or return ---------------- */
function approveDraft(id) {
  var s = findSample(id);
  if (!s || CURUSER().role !== "admin") return;
  var rep = reportOf(s);
  s.status = "approved";
  rep.mgr = { name: CURUSER().name || roleName(CURUSER().role), id: CURUSER().id, at: new Date().toISOString() };
  custodyStamp(s, "approve", "lab");
  notify("approve", s, ["lab"]);
  saveDB();
  toast(t("rp.approved"));
  renderSidebar();
  renderRoute();
}
function openReturn(id) {
  var s = findSample(id);
  if (!s || CURUSER().role !== "admin") return;
  var body = '<div class="muted" style="margin-bottom:9px">' + esc(t("rp.returnHint")) + "</div>" +
    '<div class="f"><label for="rpRetNote">' + esc(t("rp.returnNote")) + "</label>" +
    '<textarea id="rpRetNote" placeholder="' + esc(t("rp.returnPh")) + '"></textarea>' +
    '<span class="msg">' + esc(t("rp.returnErr")) + "</span></div>";
  openModal({
    title: t("rp.returnTitle", { no: s.no || "-" }), body: body,
    footer: [
      { label: t("c.cancel"), cls: "ghost", onClick: closeModal },
      { label: t("rp.returnBtn"), cls: "red", icon: IC.reset, onClick: function () {
        var box = document.getElementById("modalBox");
        var ta = box.querySelector("#rpRetNote");
        var note = ta ? String(ta.value || "").trim() : "";
        if (!note) {
          var m = box.querySelector(".f .msg");
          if (m) m.style.display = "block";
          if (ta) ta.focus();
          return;
        }
        returnDraft(id, note);
      } }
    ]
  });
}
function returnDraft(id, note) {
  var s = findSample(id);
  if (!s || CURUSER().role !== "admin") return;
  var rep = reportOf(s);
  s.status = "returned";
  rep.returns.push({ note: note, name: CURUSER().name || roleName(CURUSER().role), id: CURUSER().id, at: new Date().toISOString() });
  rep.mgr = null;
  custodyStamp(s, "return", "lab");
  notify("return", s, ["lab"]);
  saveDB();
  closeModal();
  toast(t("rp.returned"));
  renderSidebar();
  renderRoute();
}

/* ---------------- the draft report sheet (screen + print) ---------------- */
function reportTitle(mat) {
  if (mat === "S") return t("rp.titleSoil");
  if (mat === "A") return t("rp.titleAsphalt");
  return t("rp.titleConcrete");
}
function reportStamp(s) {
  var st = sampleStatus(s);
  if (st === "approved") return { cls: "ok", txt: t("rp.stampApproved") };
  if (st === "submitted") return { cls: "wait", txt: t("rp.stampSubmitted") };
  if (st === "returned") return { cls: "no", txt: t("rp.stampReturned") };
  return { cls: "wait", txt: t("rp.stampDraft") };
}
function reportSheetHTML(s) {
  var lab = LAB();
  var labTitle = LANG === "en" ? (lab.nameEn || lab.nameAr) : (lab.nameAr || lab.nameEn);
  var rep = reportOf(s);
  var full = can("seeClient");
  var stamp = reportStamp(s);
  var rows = [
    [t("reg.colNo"), '<span style="direction:ltr;display:inline-block;font-weight:700">' + esc(s.no || "-") + "</span>"],
    [t("reg.colType"), esc(matName(s.mat))],
    [t("new.date"), iso(s.date || "-")],
    [t("reg.received"), iso(String(s.received || "-").replace("T", " ").slice(0, 16))],
    [t("reg.age"), esc(ageText(s))]
  ];
  specRows(s).forEach(function (r) { rows.push([r[0], bdi(r[1])]); });
  if (full) {
    rows.push([t("new.project"), esc(s.project || "-")]);
    rows.push([t("new.client"), esc(s.client || "-")]);
    rows.push([t("new.site"), esc(s.site || "-")]);
    rows.push([t("new.sampler"), esc(s.sampler || "-")]);
  }
  if (s.desc) rows.push([t("new.desc"), esc(s.desc)]);

  var tests = testsOf(s);
  var tbl = "";
  if (tests.length) {
    tbl = '<table class="rp-print-tbl"><thead><tr><th style="width:38%">' + esc(t("rp.test")) + "</th>" +
      "<th>" + esc(t("rp.val")) + "</th><th>" + esc(t("rp.unit")) + "</th><th>" + esc(t("rp.spec")) + "</th>" +
      "<th>" + esc(t("rp.verdict")) + "</th></tr></thead><tbody>";
    tests.forEach(function (x) {
      var r = resultFor(s, x.id) || {};
      tbl += "<tr><td>" + esc(testLabel(x)) + "</td>" +
        "<td>" + bdi(r.val || "—") + "</td><td>" + bdi(r.unit || "—") + "</td>" +
        "<td>" + bdi(r.spec || "—") + "</td>" +
        "<td>" + (r.ok === "ok" ? esc(t("rp.ok")) : r.ok === "no" ? esc(t("rp.no")) : "—") + "</td></tr>";
      if (r.note) tbl += '<tr class="rp-print-note"><td colspan="5">' + esc(t("rp.note")) + ": " + esc(r.note) + "</td></tr>";
    });
    tbl += "</tbody></table>";
  } else {
    tbl = '<div class="muted">' + esc(t("rp.noTests")) + "</div>";
  }

  var sign = '<div class="rp-sign">' +
    '<div class="rp-sg"><b>' + esc(t("rp.techSign")) + "</b>" +
    '<span>' + esc((rep.tech && rep.tech.name) || "—") + "</span>" +
    '<span class="rp-sg-at">' + iso(rep.tech ? String(rep.tech.at).replace("T", " ").slice(0, 16) : "—") + "</span></div>" +
    '<div class="rp-sg"><b>' + esc(t("rp.mgrSign")) + "</b>" +
    '<span>' + esc((rep.mgr && rep.mgr.name) || "—") + "</span>" +
    '<span class="rp-sg-at">' + iso(rep.mgr ? String(rep.mgr.at).replace("T", " ").slice(0, 16) : "—") + "</span></div>" +
    "</div>";

  return '<div class="print-sheet rp-sheet">' +
    '<div class="ps-h"><div><h1>' + esc(labTitle || t("app.title")) + "</h1>" +
    '<div class="lab">' + esc(reportTitle(s.mat)) + "</div></div>" +
    '<div style="text-align:end"><div style="font-size:13pt;font-weight:800;color:#1e3a5f;direction:ltr">' + esc(s.no || "-") + "</div>" +
    '<div class="rp-stamp ' + stamp.cls + '">' + esc(stamp.txt) + "</div></div></div>" +
    '<table class="rp-print-info"><tbody>' +
    rows.map(function (r) { return "<tr><th>" + esc(r[0]) + "</th><td>" + r[1] + "</td></tr>"; }).join("") +
    "</tbody></table>" +
    '<div class="rp-print-h">' + esc(t("rp.results")) + "</div>" + tbl +
    '<div class="rp-print-h">' + esc(t("rp.concl")) + "</div>" +
    '<div class="rp-concl">' + esc(rep.concl || "—") + "</div>" +
    (rep.note ? '<div class="rp-print-h">' + esc(t("rp.techNote")) + "</div><div class=\"rp-concl\">" + esc(rep.note) + "</div>" : "") +
    (rep.returns.length ? '<div class="rp-print-h">' + esc(t("rp.returnsLog")) + "</div>" +
      rep.returns.map(function (r) {
        return '<div class="rp-ret">' + iso(String(r.at).replace("T", " ").slice(0, 16)) + " · " + esc(r.name || "-") + ": " + esc(r.note) + "</div>";
      }).join("") : "") +
    sign + "</div>";
}
function previewReport(id) {
  var s = findSample(id);
  if (!s) return;
  openModal({
    title: t("rp.previewTitle", { no: s.no || "-" }), wide: true,
    body: '<div class="rp-prev">' + reportSheetHTML(s) + "</div>",
    footer: [
      { label: t("c.close"), cls: "ghost", onClick: closeModal },
      { label: t("rp.print"), icon: IC.print, onClick: function () { printReport(id); } }
    ]
  });
}
function printReport(id) {
  var s = findSample(id);
  if (!s) return;
  printHTML(reportSheetHTML(s));
}

/* ---------------- card block: the closing stage ---------------- */
function reportBlock(s) {
  var st = sampleStatus(s);
  var rep = reportOf(s);
  var tests = testsOf(s);
  var html = '<div class="rp-w"><div class="ph-t">' + esc(t("rp.stage")) + " " + statusChip(s) + "</div>";
  if (!hasReport(s)) {
    html += '<div class="muted">' + esc(t("rp.stageHint")) + "</div>";
    return html + "</div>";
  }
  html += '<div class="tw"><table class="tbl resp rp-sum"><thead><tr>' +
    "<th>" + esc(t("rp.test")) + "</th><th>" + esc(t("rp.val")) + "</th><th>" + esc(t("rp.unit")) + "</th>" +
    "<th>" + esc(t("rp.spec")) + "</th><th>" + esc(t("rp.verdict")) + "</th></tr></thead><tbody>";
  tests.forEach(function (x) {
    var r = resultFor(s, x.id) || {};
    html += "<tr>" +
      '<td data-h="' + esc(t("rp.test")) + '">' + esc(testLabel(x)) + "</td>" +
      '<td data-h="' + esc(t("rp.val")) + '">' + bdi(r.val || "—") + "</td>" +
      '<td data-h="' + esc(t("rp.unit")) + '">' + bdi(r.unit || "—") + "</td>" +
      '<td data-h="' + esc(t("rp.spec")) + '">' + bdi(r.spec || "—") + "</td>" +
      '<td data-h="' + esc(t("rp.verdict")) + '">' + verdictChip(r.ok) + "</td></tr>";
  });
  html += "</tbody></table></div>";
  if (rep.concl) html += '<div class="rp-line"><b>' + esc(t("rp.concl")) + ":</b> " + esc(rep.concl) + "</div>";
  if (rep.note) html += '<div class="rp-line"><b>' + esc(t("rp.techNote")) + ":</b> " + esc(rep.note) + "</div>";
  if (rep.tech) html += '<div class="rp-line muted">' + esc(t("rp.byTech")) + " " + esc(rep.tech.name || "-") + " · " +
    iso(String(rep.tech.at).replace("T", " ").slice(0, 16)) + "</div>";
  if (rep.mgr) html += '<div class="rp-line muted">' + esc(t("rp.byMgr")) + " " + esc(rep.mgr.name || "-") + " · " +
    iso(String(rep.mgr.at).replace("T", " ").slice(0, 16)) + "</div>";
  if (rep.returns.length) {
    var last = rep.returns[rep.returns.length - 1];
    html += '<div class="note amber" style="margin-top:10px">' + IC.warn + "<span><b>" + esc(t("rp.mgrNote")) + ":</b> " +
      esc(last.note) + "</span></div>";
  }
  if (st === "approved") html += '<div class="rp-okline">' + IC.check + "<span>" + esc(t("rp.approvedLine")) + "</span></div>";
  return html + "</div>";
}

/* ---------------- queues: lab work and manager review ---------------- */
function labWorkQueue() {
  return sortSamples(mySamples().filter(function (s) {
    var st = sampleStatus(s);
    return st === "lab" || st === "draft" || st === "returned";
  }));
}
function reviewQueue() {
  return sortSamples(mySamples().filter(function (s) { return sampleStatus(s) === "submitted"; }));
}
function stageActions(s, kind) {
  var st = sampleStatus(s);
  var out = '<button class="btn sm ghost" data-open="' + esc(s.id) + '">' + IC.eye + esc(t("reg.view")) + "</button> ";
  if (kind === "lab") {
    if (st === "lab" && !s.started) out += '<button class="btn sm" data-start="' + esc(s.id) + '">' + IC.flask + esc(t("cu.start")) + "</button> ";
    out += '<button class="btn sm' + (st === "lab" && !s.started ? " ghost" : "") + '" data-draft="' + esc(s.id) + '">' + IC.sample + esc(hasReport(s) ? t("rp.editDraft") : t("rp.makeDraft")) + "</button> ";
    if (st === "draft" || st === "returned") out += '<button class="btn sm" data-submit="' + esc(s.id) + '">' + IC.up + esc(t("rp.submit")) + "</button>";
  } else {
    out = '<button class="btn sm" data-review="' + esc(s.id) + '">' + IC.eye + esc(t("rp.review")) + "</button>";
  }
  return out;
}
function workCard(kind, title, rows, icon) {
  var html = '<div class="card pad0" style="margin-bottom:14px">' +
    '<div class="card-h" style="padding:13px 16px 10px;margin-bottom:0"><div class="ic">' + (icon || IC.sample) + "</div>" +
    "<h2>" + esc(title) + '</h2><div class="r"><span class="chip n">' + num(rows.length) + "</span></div></div>";
  if (!rows.length) {
    html += '<div class="empty-state">' + IC.check + "<b>" + esc(t("cu.none")) + "</b></div></div>";
    return html;
  }
  var full = can("seeClient");
  html += '<div class="tw"><table class="tbl resp"><thead><tr>' +
    "<th>" + esc(t("reg.colNo")) + "</th><th>" + esc(t("reg.colType")) + "</th>" +
    (full ? "<th>" + esc(t("reg.colProject")) + "</th>" : "") +
    "<th>" + esc(t("new.tests")) + "</th><th>" + esc(t("rp.stage")) + "</th>" +
    "<th class=\"acts\">" + esc(t("c.actions")) + "</th></tr></thead><tbody>";
  rows.forEach(function (s) {
    html += "<tr>" +
      '<td data-h="' + esc(t("reg.colNo")) + '"><span class="num">' + esc(s.no || "-") + "</span></td>" +
      '<td data-h="' + esc(t("reg.colType")) + '"><span class="chip ' + matChipClass(s.mat) + '">' + esc(matName(s.mat)) + "</span></td>" +
      (full ? '<td data-h="' + esc(t("reg.colProject")) + '">' + esc(s.project || "-") + "</td>" : "") +
      '<td data-h="' + esc(t("new.tests")) + '">' + (testsOf(s).length
        ? testsOf(s).map(function (x) { return '<span class="chip n tst-chip">' + esc(testLabel(x)) + "</span>"; }).join(" ")
        : '<span class="muted">—</span>') + "</td>" +
      '<td data-h="' + esc(t("rp.stage")) + '">' + statusChip(s) + "</td>" +
      '<td class="acts" data-h="' + esc(t("c.actions")) + '">' + stageActions(s, kind) + "</td></tr>";
  });
  return html + "</tbody></table></div></div>";
}
function wireWorkQueues(view) {
  $$("[data-draft]", view).forEach(function (b) { b.onclick = function () { openDraft(b.getAttribute("data-draft")); }; });
  $$("[data-submit]", view).forEach(function (b) { b.onclick = function () { submitDraft(b.getAttribute("data-submit")); }; });
  $$("[data-start]", view).forEach(function (b) { b.onclick = function () { startTest(b.getAttribute("data-start")); }; });
  $$("[data-review]", view).forEach(function (b) { b.onclick = function () { PAGES.register.openCard(b.getAttribute("data-review")); }; });
}
function isManager() { return CURUSER().role === "admin"; }
