/* ============================================================
   page-register.js — samples register, sample card, labels, prints
   ============================================================ */
PAGES.register = {
  render: function (view) {
    var me = CURUSER();
    var lockMat = (!can("viewAll") && me.role === "site" && me.mat) ? me.mat : "";
    var f = { mat: lockMat, from: "", to: "", q: "" };
    var html = "";
    var headTitle = can("viewAll") ? t("reg.title") : t("reg.mine");
    var headSub = can("viewAll") ? (me.role === "lab" ? t("reg.labSub") : t("reg.sub")) : t("reg.mineSub");
    html += '<div class="phead"><div class="h"><h1>' + esc(headTitle) + "</h1><p>" + esc(headSub) + "</p></div>" +
      '<div class="acts">' +
      (can("io") ? '<button class="btn sm ghost" id="rDemo">' + IC.flask + esc(t("c.demo")) + "</button>" : "") +
      (can("io") ? '<button class="btn sm ghost" id="rReset">' + IC.reset + esc(t("c.reset")) + "</button>" : "") +
      (can("io") ? '<button class="btn sm ghost" id="rExport">' + IC.down + esc(t("c.export")) + "</button>" : "") +
      (can("io") ? '<button class="btn sm ghost" id="rImport">' + IC.up + esc(t("c.import")) + "</button>" : "") +
      "</div></div>";

    html += '<div class="card"><div class="toolbar" style="margin-bottom:0">' +
      '<div class="f grow"><label>' + esc(t("c.search")) + "</label>" +
      '<input type="text" id="rq" placeholder="' + esc(t("reg.searchPh")) + '" autocomplete="off"></div>' +
      '<div class="f"><label>' + esc(t("reg.from")) + '</label><input type="text" id="rfrom" placeholder="YYYY-MM-DD" autocomplete="off" spellcheck="false"></div>' +
      '<div class="f"><label>' + esc(t("reg.to")) + '</label><input type="text" id="rto" placeholder="YYYY-MM-DD" autocomplete="off" spellcheck="false"></div>' +
      '<div class="f" style="flex:0 0 auto;justify-content:flex-end"><button class="btn ghost" id="rClear">' + IC.reset + esc(t("c.reset")) + "</button></div>" +
      "</div>";
    html += lockMat
      ? '<div class="note" style="margin-top:11px">' + IC.lock + "<span>" + esc(t("new.lockedMat")) + "</span></div>"
      : ('<div class="tabs-mini" style="margin-top:11px" id="rmat">' +
        '<button data-m="" class="on">' + esc(t("c.all")) + "</button>" +
        '<button data-m="C">' + esc(t("new.concrete")) + "</button>" +
        '<button data-m="S">' + esc(t("new.soil")) + "</button>" +
        '<button data-m="A">' + esc(t("new.asphalt")) + "</button>" +
        "</div>");
    html += "</div>";

    html += '<div class="card pad0"><div class="card-h" style="padding:13px 16px 10px;margin-bottom:0">' +
      '<div class="ic">' + IC.list + "</div><h2>" + esc(t("reg.title")) + "</h2>" +
      '<div class="r"><span class="chip n" id="rcount"></span>' +
      '<button class="btn sm ghost" id="rPrint">' + IC.print + esc(t("reg.printReg")) + "</button></div></div>" +
      '<div id="rtable"></div></div>';

    view.innerHTML = html;

    function filtered() {
      var q = f.q.toLowerCase();
      return sortSamples(visibleSamples().filter(function (x) {
        if (f.mat && x.mat !== f.mat) return false;
        if (f.from && x.date < f.from) return false;
        if (f.to && x.date > f.to) return false;
        if (!q) return true;
        var hay = can("seeClient")
          ? [x.no, x.project, x.site, x.sampler, x.desc, x.client, x.remarks]
          : [x.no, matName(x.mat), x.date];
        return hay.join(" ").toLowerCase().indexOf(q) >= 0;
      }));
    }

    function draw() {
      var rows = filtered();
      $("#rcount", view).textContent = t("reg.count", { n: num(rows.length) });
      var box = $("#rtable", view);
      if (!rows.length) {
        box.innerHTML = '<div class="empty-state">' + IC.sample + "<b>" + esc(t("reg.empty")) + "</b>" +
          (can("create") ? '<button class="btn" id="rNew">' + IC.plus + esc(t("new.title")) + "</button>" : "") + "</div>";
        var nb = $("#rNew", box);
        if (nb) nb.onclick = function () { go("new"); };
        return;
      }
      var html = '<div class="tw"><table class="tbl resp"><thead><tr>' +
        "<th>" + esc(t("reg.colNo")) + "</th><th>" + esc(t("reg.colType")) + "</th>" +
        "<th>" + esc(t("reg.colDate")) + "</th>" +
        (can("seeClient") ? "<th>" + esc(t("reg.colProject")) + "</th><th>" + esc(t("reg.colSite")) + "</th>" : "") +
        "<th>" + esc(t("new.tests")) + "</th>" +
        "<th>" + esc(t("reg.colSampler")) + "</th>" +
        "<th>" + esc(t("reg.colStatus")) + "</th><th class=\"acts\">" + esc(t("c.actions")) + "</th></tr></thead><tbody>";
      rows.forEach(function (x) {
        html += "<tr>" +
          '<td data-h="' + esc(t("reg.colNo")) + '">' + (x.no
            ? '<span class="num">' + esc(x.no) + "</span>"
            : '<span class="chip o">' + esc(t("cu.pendingNo")) + "</span>") +
          (x.demo ? ' <span class="badge-demo">' + esc(t("c.demoBadge")) + "</span>" : "") + "</td>" +
          '<td data-h="' + esc(t("reg.colType")) + '"><span class="chip ' + matChipClass(x.mat) + '">' + esc(matName(x.mat)) + "</span></td>" +
          '<td data-h="' + esc(t("reg.colDate")) + '"><span style="direction:ltr;display:inline-block">' + esc(x.date) + "</span></td>" +
          (can("seeClient") ? '<td data-h="' + esc(t("reg.colProject")) + '">' + esc(x.project || "-") + "</td>" +
          '<td data-h="' + esc(t("reg.colSite")) + '">' + esc(x.site || "-") + "</td>" : "") +
          '<td class="tst-cell" data-h="' + esc(t("new.tests")) + '">' + (testsOf(x).length
            ? testsOf(x).map(function (tst) { return '<span class="chip n tst-chip">' + esc(testLabel(tst)) + "</span>"; }).join(" ")
            : '<span class="muted">—</span>') + "</td>" +
          '<td data-h="' + esc(t("reg.colSampler")) + '">' + esc(x.sampler || "-") + "</td>" +
          '<td data-h="' + esc(t("reg.colStatus")) + '">' + statusChip(x) + "</td>" +
          '<td class="acts" data-h="' + esc(t("c.actions")) + '">' +
          '<button class="btn sm ghost" data-card="' + x.id + '">' + IC.eye + esc(t("reg.view")) + "</button> " +
          '<button class="btn sm ghost" data-print="' + x.id + '">' + IC.print + "</button> " +
          (can("del") ? '<button class="btn sm ghost" data-del="' + x.id + '">' + IC.trash + "</button>" : "") +
          "</td></tr>";
      });
      html += "</tbody></table></div>";
      box.innerHTML = html;

      $$("[data-card]", box).forEach(function (b) { b.onclick = function () { PAGES.register.openCard(b.getAttribute("data-card")); }; });
      $$("[data-print]", box).forEach(function (b) { b.onclick = function () { printLabel(findSample(b.getAttribute("data-print"))); }; });
      $$("[data-del]", box).forEach(function (b) {
        b.onclick = function () {
          var s = findSample(b.getAttribute("data-del"));
          if (!s) return;
          confirmDlg(t("reg.delConfirmT"), esc(t("reg.delConfirm", { no: s.no })), t("c.delete"), function () {
            deleteSample(s.id);
            toast(t("reg.deleted"));
            draw();
            renderSidebar();
          });
        };
      });
    }

    $("#rq", view).addEventListener("input", function (e) { f.q = e.target.value.trim(); draw(); });
    $("#rfrom", view).addEventListener("input", function (e) {
      e.target.value = toLatinDigits(e.target.value).replace(/[^\d-]/g, "").slice(0, 10);
      f.from = isValidISO(e.target.value.trim()) ? e.target.value.trim() : "";
      draw();
    });
    $("#rto", view).addEventListener("input", function (e) {
      e.target.value = toLatinDigits(e.target.value).replace(/[^\d-]/g, "").slice(0, 10);
      f.to = isValidISO(e.target.value.trim()) ? e.target.value.trim() : "";
      draw();
    });
    $("#rClear", view).onclick = function () {
      f = { mat: "", from: "", to: "", q: "" };
      $("#rq", view).value = ""; $("#rfrom", view).value = ""; $("#rto", view).value = "";
      $$("#rmat button", view).forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-m") === ""); });
      draw();
    };
    $$("#rmat button", view).forEach(function (b) {
      b.onclick = function () {
        f.mat = b.getAttribute("data-m");
        $$("#rmat button", view).forEach(function (o) { o.classList.toggle("on", o === b); });
        draw();
      };
    });
    $("#rPrint", view).onclick = function () {
      var rows = filtered();
      if (!rows.length) { toast(t("reg.empty"), "err"); return; }
      printRegister(rows);
    };
    var bDemo = $("#rDemo", view);
    if (bDemo) bDemo.onclick = function () { loadDemoSamples(); draw(); renderSidebar(); };
    var bReset = $("#rReset", view);
    if (bReset) bReset.onclick = function () { clearDemoSamples(); draw(); renderSidebar(); };
    var bExp = $("#rExport", view);
    if (bExp) bExp.onclick = function () {
      if (!mySamples().length) { toast(LANG === "en" ? "No samples to export" : "لا توجد عينات للتصدير", "err"); return; }
      downloadJSON("samples-register-" + todayISO() + ".json", { type: "samples", version: 1, exported: new Date().toISOString(), samples: DB.samples });
      toast(t("set.exported"));
    };
    var bImp = $("#rImport", view);
    if (bImp) bImp.onclick = function () {
      pickJSON(function (data) {
        var rows = data && Array.isArray(data.samples) ? data.samples : (Array.isArray(data) ? data : null);
        if (!rows) { toast(t("set.importErr"), "err"); return; }
        confirmDlg(t("c.import"), esc(t("set.importConfirm")), t("c.yes"), function () {
          importSamplesIntoActiveLab(rows);
          draw(); renderSidebar(); toast(t("set.importedSamples"));
        }, false);
      });
    };

    draw();
  },

  openCard: function (id) {
    var s = findSample(id);
    if (!s) return;
    var foot = [];
    var st = sampleStatus(s);
    if (can("recvOffice") && st === "site") {
      foot.push({ label: t("cu.recvNumber"), icon: IC.check, onClick: function () { closeModal(); assignNumber(s.id); } });
    }
    if (can("recvOffice") && st === "office") {
      foot.push({ label: t("cu.handLab"), icon: IC.up, onClick: function () { closeModal(); handToLab(s.id); } });
    }
    if (can("recvLab") && st === "to_lab") {
      foot.push({ label: t("cu.recvLab"), icon: IC.check, onClick: function () { closeModal(); receiveInLab(s.id); } });
    }
    if (can("recvLab") && st === "lab" && !s.started) {
      foot.push({ label: t("cu.start"), icon: IC.flask, onClick: function () { closeModal(); startTest(s.id); } });
    }
    if (can("recvLab") && s.started && !s.finished) {
      foot.push({ label: t("cu.finish"), icon: IC.check, onClick: function () { closeModal(); finishSample(s.id); } });
    }
    var stNow = sampleStatus(s);
    if (can("recvLab") && (stNow === "lab" || stNow === "draft" || stNow === "returned")) {
      foot.push({ label: t(hasReport(s) ? "rp.editDraft" : "rp.makeDraft"), icon: IC.sample, onClick: function () { closeModal(); openDraft(s.id); } });
      if (stNow === "draft" || stNow === "returned") foot.push({ label: t("rp.submit"), icon: IC.up, onClick: function () { closeModal(); submitDraft(s.id); } });
    }
    if (isManager() && stNow === "submitted") {
      foot.push({ label: t("rp.approve"), icon: IC.check, onClick: function () { closeModal(); approveDraft(s.id); } });
      foot.push({ label: t("rp.returnBtn"), cls: "red", icon: IC.reset, onClick: function () { closeModal(); openReturn(s.id); } });
    }
    if (hasReport(s)) foot.push({ label: t("rp.preview"), cls: "ghost", icon: IC.eye, onClick: function () { previewReport(s.id); } });
    foot.push({ label: t("reg.printCard"), cls: "ghost", icon: IC.print, onClick: function () { printLabel(s); } });
    foot.push({ label: t("reg.printSheet"), cls: "ghost", icon: IC.sample, onClick: function () { printSheet(s); } });
    foot.push({ label: t("c.close"), cls: "ghost", onClick: closeModal });
    openModal({
      title: t("reg.sampleCard"),
      wide: true,
      body: sampleCardHTML(s),
      footer: foot,
      after: function (box) {
        $$("[data-ph]", box).forEach(function (b) {
          b.onclick = function () { showPhoto((s.photos || [])[+b.getAttribute("data-ph")]); };
        });
      }
    });
  }
};

/* ---------------- sample card (shared) ---------------- */
function testsBlock(s) {
  var list = testsOf(s);
  if (!list.length) return '<div class="tst-w" style="margin-top:12px"><div class="ph-t">' + esc(t("new.tests")) +
    '</div><div class="muted">' + esc(t("new.testsEmpty")) + "</div></div>";
  return '<div class="tst-w" style="margin-top:12px"><div class="ph-t">' + esc(t("new.tests")) + "</div>" +
    list.map(function (x) { return '<span class="chip n tst-chip">' + esc(testLabel(x)) + "</span>"; }).join("") + "</div>";
}
function ageText(s) {
  var a = sampleAge(s);
  if (a === null) return "—";
  return num(a) + " " + t("reg.ageUnit");
}
function sampleCardHTML(s) {
  var lab = LAB();
  var labTitle = LANG === "en" ? (lab.nameEn || lab.nameAr) : (lab.nameAr || lab.nameEn);
  /* values are HTML-ready here: escaped text, or iso() spans for dates */
  var hide = !can("seeClient");
  var kv = [
    [t("reg.colType"), esc(matName(s.mat))],
    [t("new.cast"), iso(s.cast || s.date || "-")],
    [t("new.date"), iso(s.date) + (s.time ? "  " + iso(s.time) : "")],
    [t("reg.received"), s.received ? iso(String(s.received).replace("T", " ").slice(0, 16)) : "—"],
    [t("reg.age"), ageText(s)],
    [t("new.qty"), esc(s.qty || "-")]
  ];
  specRows(s).forEach(function (r) { kv.push([r[0], bdi(r[1])]); });
  if (s.started) kv.push([t("cu.started"), iso(String(s.started).replace("T", " ").slice(0, 16))]);
  if (s.finished) kv.push([t("cu.finished"), iso(String(s.finished).replace("T", " ").slice(0, 16))]);
  if (!hide) {
    kv.splice(5, 0,
      [t("new.project"), esc(s.project || "-")],
      [t("new.client"), esc(s.client || "-")],
      [t("new.site"), esc(s.site || "-")],
      [t("new.sampler"), esc(s.sampler || "-")],
      [t("new.desc"), esc(s.desc || "-")]);
    (lab.fields || []).forEach(function (f) {
      var v = (s.custom || {})[f.id];
      if (v) kv.push([fieldLabel(f), esc(v)]);
    });
    if (s.remarks) kv.push([t("new.remarks"), esc(s.remarks)]);
  }

  var html = '<div class="scard">' +
    '<div class="sc-top"><div class="qr">' + qrSvg(qrText(s)) + "</div>" +
    "<div style=\"min-width:0\">" +
    '<div class="sc-no">' + esc(s.no) + "</div>" +
    '<div class="sc-sub">' + esc(labTitle || t("app.title")) + "</div>" +
    '<div style="margin-top:6px"><span class="chip ' + matChipClass(s.mat) + '">' + esc(matName(s.mat)) + "</span> " +
    statusChip(s) + (s.demo ? ' <span class="badge-demo">' + esc(t("c.demoBadge")) + "</span>" : "") + "</div>" +
    "</div></div>" +
    '<div class="sc-body"><div class="kv">' +
    kv.map(function (r) { return "<div><b>" + esc(r[0]) + "</b><span>" + r[1] + "</span></div>"; }).join("") +
    '</div><div class="bc">' + (s.no ? barcodeSvg(s.no, { height: 46, width: 2 }) : "") +
    '<div class="bc-t">' + esc(s.no || t("cu.pendingNo")) + "</div></div></div>" +
    testsBlock(s) + ((stageOf(s) || hasReport(s)) ? reportBlock(s) : "") +
    (can("seeClient") ? photosBlock(s) : "") + custodyBlock(s) + "</div>";
  return html;
}

/* ---------------- print: label / QR only / A4 sheet / register ---------------- */
function labelHTML(s, small) {
  var lab = LAB();
  var labTitle = LANG === "en" ? (lab.nameEn || lab.nameAr) : (lab.nameAr || lab.nameEn);
  var lines = [];
  lines.push("<b>" + esc(t("new.project")) + ":</b> " + esc(s.project || "-"));
  lines.push("<b>" + esc(t("new.site")) + ":</b> " + esc(s.site || "-"));
  lines.push("<b>" + esc(t("new.date")) + ":</b> " + iso(s.date) + (s.time ? " " + iso(s.time) : "") +
    " &nbsp; <b>" + esc(t("new.sampler")) + ":</b> " + esc(s.sampler || "-"));
  if (s.desc) lines.push("<b>" + esc(t("new.desc")) + ":</b> " + esc(s.desc));
  var html = '<div class="print-label">' +
    '<div class="pl-top">' +
    '<div class="pl-id">' +
    '<div class="pl-no">' + esc(s.no) + "</div>" +
    '<div class="pl-type">' + esc(matName(s.mat)) + "</div>" +
    (labTitle ? '<div class="pl-lab">' + esc(labTitle) + "</div>" : "") +
    "</div>" +
    '<div class="pl-qr">' + qrSvg(qrText(s)) + "</div>" +
    "</div>" +
    '<div class="pl-l">' + lines.join("<br>") + "</div>" +
    (small ? "" : '<div class="pl-bc">' + barcodeSvg(s.no, { height: 30, width: 1.5 }) + '<div class="t">' + esc(s.no) + "</div></div>") +
    "</div>";
  return html;
}
function printLabel(s) {
  if (!s) return;
  printHTML('<div class="print-label-page">' + labelHTML(s) + "</div>");
}
function printQrOnly(s) {
  if (!s) return;
  var html = '<div class="print-label-page" style="width:58mm;padding:3mm">' +
    '<div style="text-align:center">' +
    '<div style="display:inline-block;width:34mm;height:34mm">' + qrSvg(qrText(s)) + "</div>" +
    '<div style="font-size:12pt;font-weight:800;color:#1e3a5f;direction:ltr;margin-top:1.5mm">' + esc(s.no) + "</div>" +
    '<div style="font-size:8pt;color:#333">' + esc(matName(s.mat)) + " · " + esc(s.date) + "</div>" +
    '<div style="margin-top:1.5mm">' + barcodeSvg(s.no, { height: 26, width: 1.3 }) + "</div>" +
    "</div></div>";
  printHTML(html);
}
function printSheet(s) {
  var lab = LAB();
  var labTitle = LANG === "en" ? (lab.nameEn || lab.nameAr) : (lab.nameAr || lab.nameEn);
  var rows = [
    [t("reg.colNo"), iso(s.no)], [t("reg.colType"), esc(matName(s.mat))],
    [t("new.date"), iso(s.date)], [t("new.time"), iso(s.time || "-")],
    [t("new.project"), esc(s.project || "-")], [t("new.client"), esc(s.client || "-")],
    [t("new.site"), esc(s.site || "-")], [t("new.sampler"), esc(s.sampler || "-")],
    [t("new.desc"), esc(s.desc || "-")], [t("new.qty"), esc(s.qty || "-")]
  ];
  (lab.fields || []).forEach(function (f) {
    var v = (s.custom || {})[f.id];
    if (v) rows.push([fieldLabel(f), esc(v)]);
  });
  if (s.remarks) rows.push([t("new.remarks"), esc(s.remarks)]);
  var html = '<div class="print-sheet">' +
    '<div class="ps-h"><div><h1>' + esc(labTitle || t("app.title")) + "</h1>" +
    '<div class="lab">' + esc(t("reg.sampleCard")) + "</div></div>" +
    '<div style="text-align:end"><div style="font-size:14pt;font-weight:800;color:#1e3a5f;direction:ltr">' + esc(s.no) + "</div>" +
    '<div style="font-size:8pt;color:#333">' + esc(t("reg.printedOn")) + " " + iso(todayISO()) + "</div></div></div>" +
    '<table><tbody>' + rows.map(function (r) {
      return "<tr><th style=\"width:32%\">" + esc(r[0]) + "</th><td>" + r[1] + "</td></tr>";
    }).join("") + "</tbody></table>" +
    '<div style="margin-top:4mm;display:flex;gap:6mm;align-items:flex-start">' +
    '<div style="width:32mm">' + qrSvg(qrText(s)) + "</div>" +
    '<div style="flex:1"><div style="font-size:8pt;color:#333">' + esc(s.no) + "</div>" +
    '<div style="margin-top:1mm">' + barcodeSvg(s.no, { height: 34, width: 1.6 }) + "</div></div></div>" +
    "</div>";
  printHTML(html);
}
function printRegister(rows) {
  var lab = LAB();
  var labTitle = LANG === "en" ? (lab.nameEn || lab.nameAr) : (lab.nameAr || lab.nameEn);
  var html = '<div class="print-sheet">' +
    '<div class="ps-h"><div><h1>' + esc(labTitle || t("app.title")) + "</h1>" +
    '<div class="lab">' + esc(t("reg.regTitle")) + "</div></div>" +
    '<div style="text-align:end;font-size:8pt;color:#333">' + esc(t("reg.printedOn")) + " " + iso(todayISO()) +
    "<br>" + esc(t("reg.count", { n: num(rows.length) })) + "</div></div>" +
    '<table><thead><tr><th style="width:15%">' + esc(t("reg.colNo")) + "</th><th style=\"width:9%\">" + esc(t("reg.colType")) +
    "</th><th style=\"width:10%\">" + esc(t("reg.colDate")) + "</th><th style=\"width:20%\">" + esc(t("reg.colProject")) +
    "</th><th style=\"width:18%\">" + esc(t("reg.colSite")) + "</th><th style=\"width:14%\">" + esc(t("reg.colSampler")) +
    "</th><th>" + esc(t("reg.colDesc")) + "</th></tr></thead><tbody>" +
    rows.map(function (x) {
      return "<tr><td style=\"direction:ltr;font-weight:700\">" + esc(x.no) + "</td><td>" + esc(matName(x.mat)) +
        "</td><td>" + iso(x.date) + "</td><td>" + esc(x.project || "-") + "</td><td>" + esc(x.site || "-") +
        "</td><td>" + esc(x.sampler || "-") + "</td><td>" + esc(x.desc || "-") + "</td></tr>";
    }).join("") +
    "</tbody></table></div>";
  printHTML(html);
}

/* ---------------- demo samples ---------------- */
function loadDemoSamples() {
  var d = todayISO();
  var demo = [
    { mat: "C", date: d, time: "09:20", project: LANG === "en" ? "Demo project - Tower B" : "مشروع تجريبي - برج B", client: LANG === "en" ? "Demo consultant" : "استشاري تجريبي", site: LANG === "en" ? "Building B - 2nd floor - axis 5" : "مبنى B - الدور الثاني - محور 5", sampler: LANG === "en" ? "Demo technician" : "فني تجريبي", desc: LANG === "en" ? "Concrete C35 - column C5" : "خرسانة C35 - عمود C5", qty: "3" },
    { mat: "C", date: d, time: "10:05", project: LANG === "en" ? "Demo project - Tower B" : "مشروع تجريبي - برج B", client: LANG === "en" ? "Demo consultant" : "استشاري تجريبي", site: LANG === "en" ? "Building B - slab" : "مبنى B - بلاطة السقف", sampler: LANG === "en" ? "Demo technician" : "فني تجريبي", desc: LANG === "en" ? "Concrete C30 - slab" : "خرسانة C30 - بلاطة", qty: "6" },
    { mat: "S", date: d, time: "11:40", project: LANG === "en" ? "Demo project - Tower B" : "مشروع تجريبي - برج B", client: LANG === "en" ? "Demo consultant" : "استشاري تجريبي", site: LANG === "en" ? "Borehole BH-03 - 3.0 m" : "جسة BH-03 - عمق 3.0 م", sampler: LANG === "en" ? "Demo technician" : "فني تجريبي", desc: LANG === "en" ? "Disturbed soil sample" : "عينة تربة مقلقلة", qty: "2" }
  ];
  var added = 0;
  demo.forEach(function (r) { r.demo = true; addSample(r); added++; });
  toast((LANG === "en" ? "Demo samples loaded: " : "تم تحميل عينات تجريبية: ") + num(added));
}
function clearDemoSamples() {
  var before = mySamples().length;
  DB.samples = mySamples().filter(function (x) { return !x.demo; });
  saveDB();
  toast(t("set.cleared") + " (" + num(before - mySamples().length) + ")");
}

/* ---------------- file helpers ---------------- */
function downloadJSON(name, obj) {
  var blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json;charset=utf-8" });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800);
}
function pickJSON(cb) {
  var inp = document.createElement("input");
  inp.type = "file";
  inp.accept = ".json,application/json";
  inp.onchange = function () {
    var file = inp.files && inp.files[0];
    if (!file) return;
    var fr = new FileReader();
    fr.onload = function () {
      var data = null;
      try { data = JSON.parse(String(fr.result)); } catch (e) { data = null; }
      cb(data);
    };
    fr.readAsText(file, "utf-8");
  };
  inp.click();
}
