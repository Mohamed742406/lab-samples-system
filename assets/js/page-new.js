/* ============================================================
   page-new.js — site sample registration (phase 1)
   ============================================================ */
PAGES.new = {
  render: function (view) {
    if (!can("create")) { toast(t("new.noPerm"), "err"); go("register"); return; }
    var me = CURUSER();
    var lockMat = (me.role === "site" && me.mat) ? me.mat : "";
    var lab = LAB();
    var mats = [
      { c: "C", name: t("new.concrete"), en: t("new.concreteEn"), icon: IC.cube },
      { c: "S", name: t("new.soil"), en: t("new.soilEn"), icon: IC.soil },
      { c: "A", name: t("new.asphalt"), en: t("new.asphaltEn"), icon: IC.road }
    ];
    if (lockMat) mats = mats.filter(function (m) { return m.c === lockMat; });
    var projects = uniq(DB.samples.map(function (x) { return x.project; }));
    var sites = uniq(DB.samples.map(function (x) { return x.site; }));
    var samplers = lab.samplers.slice();
    if (lab.defaultSampler && samplers.indexOf(lab.defaultSampler) < 0) samplers.push(lab.defaultSampler);

    var html = "";
    html += '<div class="phead"><div class="h"><h1>' + esc(t("new.title")) + "</h1><p>" + esc(t("new.sub")) + "</p></div>" +
      '<div class="acts">' +
      (can("io") ? '<button class="btn sm ghost" id="nDemo">' + IC.flask + esc(t("c.demo")) + "</button>" : "") +
      '<button class="btn sm ghost" id="nReset">' + IC.reset + esc(t("c.reset")) + "</button>" +
      (can("io") ? '<button class="btn sm ghost" id="nExport">' + IC.down + esc(t("c.export")) + "</button>" : "") +
      (can("io") ? '<button class="btn sm ghost" id="nImport">' + IC.up + esc(t("c.import")) + "</button>" : "") +
      "</div></div>";

    html += '<form id="sampleForm" novalidate>';

    /* --- sample data --- */
    html += '<div class="card"><div class="card-h"><div class="ic">' + IC.sample + '</div><h2>' + esc(t("new.section1")) + "</h2></div>";
    html += '<div class="f" style="margin-bottom:12px"><label>' + esc(t("new.material")) + ' <span class="req">*</span></label>' +
      '<div class="seg" id="segMat">' +
      mats.map(function (m) {
        return '<button type="button" data-mat="' + m.c + '">' + m.icon + "<span>" + esc(m.name) + "<small>" + esc(m.en) + "</small></span></button>";
      }).join("") + "</div>" +
      '<span class="msg">' + esc(t("new.typeErr")) + "</span>" +
      (lockMat ? '<div class="note" style="margin-top:9px">' + IC.lock + "<span>" + esc(t("new.lockedMat")) + "</span></div>" : "") +
      "</div>";

    html += '<div class="numstrip"><span class="ns-l">' + esc(t("new.next")) + '</span><span id="noPrev" class="ns-v ns-hint">' + esc(t("new.noPending")) + "</span></div>";

    html += '<div class="grid c3">' +
      fieldText("fDate", t("new.date"), true, todayISO(), "YYYY-MM-DD") +
      fieldText("fCast", t("new.cast"), false, todayISO(), "YYYY-MM-DD") +
      fieldText("fTime", t("new.time"), false, nowHM(), "HH:MM") +
      "</div>";
    html += '<div class="muted" style="margin-top:6px">' + esc(t("new.castHint")) + "</div>";

    html += '<div class="grid c2" style="margin-top:11px">' +
      fieldText("fDesc", t("new.desc"), false, "", t("new.descPh")) +
      fieldText("fQty", t("new.qty"), false, "", t("new.qtyHint"), "num") +
      "</div>";
    html += "</div>";

    /* --- required tests --- */
    html += '<div class="card"><div class="card-h"><div class="ic">' + IC.flask + '</div><h2>' + esc(t("new.tests")) + "</h2></div>" +
      '<div class="tst-w" id="testBox"></div>' +
      '<div class="muted" style="margin-top:9px">' + esc(t("new.testsHint")) + "</div></div>";

    /* --- specimen fields (change with the material) --- */
    html += '<div class="card" id="specCard" style="display:none"><div class="card-h"><div class="ic">' + IC.soil + '</div><h2>' + esc(t("new.specTitle")) + "</h2></div>" +
      '<div class="muted" style="margin-bottom:9px">' + esc(t("new.specHint")) + "</div>" +
      '<div id="specBox"></div></div>';

    /* --- site data --- */
    html += '<div class="card"><div class="card-h"><div class="ic">' + IC.users + '</div><h2>' + esc(t("new.section2")) + "</h2></div>";
    html += '<div class="grid c2">' +
      fieldText("fProject", t("new.project"), true, "", t("new.projectPh"), "text", projects) +
      clientField() +
      "</div>";
    html += '<div class="grid c2" style="margin-top:11px">' +
      fieldText("fSite", t("new.site"), true, "", t("new.sitePh"), "text", sites) +
      fieldText("fSampler", t("new.sampler"), true, me.role === "site" ? (me.name || "") : (lab.defaultSampler || ""), t("new.samplerPh"), "text", samplers) +
      "</div>";
    if (!samplers.length) {
      html += '<div class="note" style="margin-top:10px">' + esc(LANG === "en"
        ? "Add the sampler names once in Settings and they appear here as a pick list."
        : "سجّل أسماء اللي بيسحبوا العينات مرة واحدة في الإعدادات وهتظهر هنا كقائمة اختيار.") + "</div>";
    }
    html += "</div>";

    /* --- photos --- */
    html += '<div class="card"><div class="card-h"><div class="ic">' + IC.eye + '</div><h2>' + esc(t("new.photos")) + "</h2></div>";
    html += '<div class="muted" style="margin-bottom:9px">' + esc(t("new.photosHint")) + "</div>";
    html += '<label class="ph-add"><input type="file" id="fPhotos" accept="image/*" capture="environment" multiple hidden>' +
      IC.plus + "<span>" + esc(t("new.addPhoto")) + "</span></label>";
    html += '<div class="ph-l" id="phList"></div></div>';

    /* --- extra fields + remarks --- */
    html += '<div class="card"><div class="card-h"><div class="ic">' + IC.list + '</div><h2>' + esc(t("new.section3")) + "</h2></div>";
    if (lab.fields.length) {
      html += '<div class="grid c2" style="margin-bottom:11px">' + lab.fields.map(function (f) {
        return '<div class="f"><label>' + esc(fieldLabel(f)) + '</label><input type="text" data-cf="' + esc(f.id) + '" autocomplete="off"></div>';
      }).join("") + "</div>";
    }
    html += '<div class="f"><label>' + esc(t("new.remarks")) + '</label><textarea id="fRemarksi" placeholder="' + esc(t("new.remarksPh")) + '"></textarea></div>';
    html += "</div>";

    /* --- save bar --- */
    html += '<div class="card" style="background:var(--accSoft);border-color:var(--acc)">' +
      '<div class="row" style="justify-content:space-between;align-items:center;gap:12px">' +
      '<div class="muted" style="margin:0;color:var(--acc2);font-weight:700;max-width:60%">' + esc(t("new.handoverHint")) + "</div>" +
      '<button type="submit" class="btn" style="min-width:170px">' + IC.check + esc(t("new.handover")) + "</button>" +
      "</div></div>";

    html += "</form>";
    view.innerHTML = html;

    /* ---------- behaviour ---------- */
    var chosen = { mat: lockMat || "" };
    if (lockMat) {
      var lockedBtn = $('button[data-mat="' + lockMat + '"]', seg);
      if (lockedBtn) lockedBtn.classList.add("on");
    }
    if (me.role === "site" && $("#fSampleri", view)) $("#fSampleri", view).readOnly = true;
    drawTests();
    var qb = $("#clQuick", view);
    if (qb) qb.onclick = function () {
      quickAddClient(function (name) {
        var sel = $("#fClienti", view);
        if (sel && !Array.prototype.some.call(sel.options, function (o) { return o.value === name; })) {
          var o = document.createElement("option"); o.value = name; o.textContent = name; sel.appendChild(o);
        }
        if (sel) sel.value = name;
        toast(t("cl.saved"));
      });
    };
    var demoPending = false;

    var seg = $("#segMat", view);
    $$("button[data-mat]", seg).forEach(function (b) {
      b.onclick = function () {
        chosen.mat = b.getAttribute("data-mat");
        $$("button[data-mat]", seg).forEach(function (o) { o.classList.toggle("on", o === b); });
        seg.parentNode.classList.remove("err");
        updatePreview();
        drawTests();
        drawSpec();
      };
    });

    function updatePreview() { /* the number is assigned by the registration officer on receipt */ }

    function drawTests() {
      var box = $("#testBox", view);
      if (!box) return;
      if (!chosen.mat) { box.innerHTML = '<div class="muted">' + esc(t("new.testsPickType")) + "</div>"; return; }
      var cat = testList(chosen.mat);
      if (!cat.length) { box.innerHTML = '<div class="muted">' + esc(t("new.testsEmpty")) + "</div>"; return; }
      box.innerHTML = cat.map(function (tst) {
        return '<label class="tst"><input type="checkbox" data-t="' + esc(tst.id) + '" checked><span>' + esc(testLabel(tst)) + "</span></label>";
      }).join("");
    }
    function drawSpec() {
      var card = $("#specCard", view), box = $("#specBox", view);
      if (!card || !box) return;
      var h = chosen.mat ? specFormHTML(chosen.mat, null) : "";
      card.style.display = h ? "" : "none";
      box.innerHTML = h;
    }
    $("#fDatei", view).addEventListener("input", function (e) {
      e.target.value = toLatinDigits(e.target.value).replace(/[^\d-]/g, "").slice(0, 10);
      updatePreview();
    });
    var tEl = $("#fTimei", view);
    if (tEl) tEl.addEventListener("input", function (e) {
      e.target.value = toLatinDigits(e.target.value).replace(/[^\d:]/g, "").slice(0, 5);
    });
    var qty = $("#fQtyi", view);
    if (qty) qty.addEventListener("input", function (e) { e.target.value = toLatinDigits(e.target.value).replace(/[^\d]/g, "").slice(0, 4); });

    function setErr(id, on) { var f = $(id, view); if (f) f.classList.toggle("err", !!on); }
    function clearErrs() { $$(".f.err", view).forEach(function (f) { f.classList.remove("err"); }); }

    var photoList = [];
    function drawPhotos() {
      var box = $("#phList", view);
      if (!box) return;
      box.innerHTML = photoList.map(function (src, i) {
        return '<span class="ph"><img src="' + esc(src) + '" alt=""><button type="button" class="ph-x" data-phx="' + i + '">' + IC.x + "</button></span>";
      }).join("");
      $$("[data-phx]", box).forEach(function (b) {
        b.onclick = function () { photoList.splice(+b.getAttribute("data-phx"), 1); drawPhotos(); };
      });
    }
    var phIn = $("#fPhotos", view);
    if (phIn) phIn.onchange = function () {
      var files = Array.prototype.slice.call(phIn.files || []);
      phIn.value = "";
      files.slice(0, 6).forEach(function (f) {
        shrinkPhoto(f, function (data) { if (data) { photoList.push(data); drawPhotos(); } });
      });
    };

    function collect() {
      var rec = {
        mat: chosen.mat,
        date: $("#fDatei", view).value.trim(),
        cast: $("#fCast", view) ? $("#fCasti", view).value.trim() : "",
        time: $("#fTimei", view).value.trim(),
        project: $("#fProjecti", view).value.trim(),
        client: $("#fClienti", view) ? $("#fClienti", view).value.trim() : "",
        tests: $$("[data-t]", view).filter(function (b) { return b.checked; }).map(function (b) { return b.getAttribute("data-t"); }),
        site: $("#fSitei", view).value.trim(),
        sampler: $("#fSampleri", view).value.trim(),
        desc: $("#fDesci", view).value.trim(),
        qty: $("#fQtyi", view).value.trim(),
        remarks: $("#fRemarksi", view).value.trim(),
        custom: {},
        spec: readSpecForm(view),
        photos: photoList.slice(),
        demo: demoPending
      };
      $$("[data-cf]", view).forEach(function (inp) { rec.custom[inp.getAttribute("data-cf")] = inp.value.trim(); });
      return rec;
    }

    $("#sampleForm", view).addEventListener("submit", function (ev) {
      ev.preventDefault();
      clearErrs();
      var rec = collect();
      var bad = false;
      if (!rec.mat) { $("#segMat", view).parentNode.classList.add("err"); bad = true; }
      if (!isValidISO(rec.date)) { setErr("#fDate", true); bad = true; }
      if (rec.cast && !isValidISO(rec.cast)) { setErr("#fCast", true); bad = true; }
      if (!rec.project) { setErr("#fProject", true); bad = true; }
      if (!rec.site) { setErr("#fSite", true); bad = true; }
      if (!rec.sampler) { setErr("#fSampler", true); bad = true; }
      if (bad) {
        var first = $(".f.err, .f.err input", view);
        if (first && first.scrollIntoView) first.scrollIntoView({ block: "center", behavior: "smooth" });
        toast(t("new.reqErr"), "err");
        return;
      }
      var sample = addSample(rec);
      sample.status = "site";
      custodyStamp(sample, "handover", "office");
      notify("wait", sample, ["officer", "admin"]);
      saveDB();
      renderSidebar();
      showSaved(sample);
    });

    function showSaved(sample) {
      var card = sampleCardHTML(sample);
      openModal({
        title: t("new.savedTitle"),
        wide: true,
        body: '<div class="note blue" style="margin-bottom:12px">' + esc(t("new.savedText")) + "</div>" + card,
        footer: [
          { label: t("new.printLabel"), cls: "ghost", icon: IC.print, onClick: function () { printLabel(sample); } },
          { label: t("new.printQr"), cls: "ghost", icon: IC.qr, onClick: function () { printQrOnly(sample); } },
          { label: t("new.openRegister"), cls: "ghost", icon: IC.list, onClick: function () { closeModal(); go("register"); } },
          { label: t("new.another"), icon: IC.plus, onClick: function () { closeModal(); PAGES.new.render($("#view")); } }
        ]
      });
    }

    var btnDemo = $("#nDemo", view);
    if (btnDemo) btnDemo.onclick = function () {
      var d = todayISO();
      chosen.mat = "C";
      $$("button[data-mat]", seg).forEach(function (o) { o.classList.toggle("on", o.getAttribute("data-mat") === "C"); });
      $("#fDatei", view).value = d;
      $("#fTimei", view).value = "09:30";
      $("#fProjecti", view).value = LANG === "en" ? "Demo project - Tower B" : "مشروع تجريبي - برج B";
      $("#fClienti", view).value = LANG === "en" ? "Demo consultant" : "استشاري تجريبي";
      $("#fSitei", view).value = LANG === "en" ? "Building B - 2nd floor - axis 5" : "مبنى B - الدور الثاني - محور 5";
      $("#fSampleri", view).value = LANG === "en" ? "Demo technician" : "فني تجريبي";
      $("#fDesci", view).value = LANG === "en" ? "Concrete C35 - column C5" : "خرسانة C35 - عمود C5";
      $("#fQtyi", view).value = "3";
      $("#fRemarksi", view).value = "";
      $$("[data-cf]", view).forEach(function (inp, i) { inp.value = LANG === "en" ? "Demo " + (i + 1) : "تجريبي " + (i + 1); });
      demoPending = true;
      clearErrs();
      updatePreview();
      toast(t("new.demoLoaded"));
    };

    $("#nReset", view).onclick = function () {
      chosen.mat = "";
      demoPending = false;
      $$("button[data-mat]", seg).forEach(function (o) { o.classList.remove("on"); });
      $("#sampleForm", view).reset();
      $("#fDatei", view).value = todayISO();
      $("#fTimei", view).value = nowHM();
      $$("[data-cf]", view).forEach(function (inp) { inp.value = ""; });
      clearErrs();
      updatePreview();
      toast(t("new.resetDone"));
    };

    var btnExp = $("#nExport", view);
    if (btnExp) btnExp.onclick = function () {
      var rows = mySamples();
      if (!rows.length) { toast(LANG === "en" ? "No samples to export" : "لا توجد عينات للتصدير", "err"); return; }
      downloadJSON("samples-" + (LAB().prefix || "lab") + "-" + todayISO() + ".json", {
        type: "samples", version: 2, exported: new Date().toISOString(),
        lab: { id: LAB().id, nameAr: LAB().nameAr, nameEn: LAB().nameEn }, samples: rows
      });
      toast(t("set.exported"));
    };
    var btnImp = $("#nImport", view);
    if (btnImp) btnImp.onclick = function () {
      pickJSON(function (data) {
        var rows = null;
        if (data && Array.isArray(data.samples)) rows = data.samples;
        else if (Array.isArray(data)) rows = data;
        if (!rows) { toast(t("set.importErr"), "err"); return; }
        confirmDlg(t("c.import"), esc(t("set.importConfirm")), t("c.yes"), function () {
          importSamplesIntoActiveLab(rows);
          renderSidebar();
          toast(t("set.importedSamples"));
          PAGES.new.render($("#view"));
        }, false);
      });
    };

    updatePreview();
    var first = $("#fProjecti", view);
    if (first && window.innerWidth > 760) first.focus();
  }
};

/* client picker: from the clients register, with quick add */
function clientField() {
  var list = clientList();
  var opts = '<option value="">' + esc(t("cl.pick")) + "</option>" + list.map(function (c) {
    return '<option value="' + esc(c.name) + '">' + esc(c.name) + "</option>";
  }).join("");
  return '<div class="f" id="fClient"><label for="fClienti">' + esc(t("new.client")) + "</label>" +
    '<div class="row" style="gap:6px;align-items:center">' +
    '<select id="fClienti" style="flex:1">' + opts + "</select>" +
    '<button type="button" class="btn sm ghost" id="clQuick" title="' + esc(t("cl.quickAdd")) + '">' + IC.plus + "</button>" +
    "</div></div>";
}

/* ---------- shared small builders ---------- */
function uniq(arr) {
  var seen = {}, out = [];
  arr.forEach(function (v) {
    if (!v) return;
    var k = String(v).trim().toLowerCase();
    if (k && !seen[k]) { seen[k] = 1; out.push(String(v).trim()); }
  });
  return out;
}
function fieldText(id, label, req, value, ph, mode, list) {
  var extra = mode === "num" ? ' inputmode="numeric"' : "";
  var dl = "";
  if (list && list.length) {
    var lid = id + "List";
    dl = '<datalist id="' + lid + '">' + list.map(function (v) { return "<option value=\"" + esc(v) + '"></option>'; }).join("") + "</datalist>";
    extra += ' list="' + lid + '"';
  }
  return '<div class="f" id="' + id + '"><label for="' + id + 'i">' + esc(label) + (req ? ' <span class="req">*</span>' : "") + "</label>" +
    '<input type="text" id="' + id + 'i" value="' + esc(value || "") + '" placeholder="' + esc(ph || "") + '" autocomplete="off" spellcheck="false"' + extra + ">" +
    dl + '<span class="msg">' + esc(t("new.reqErr")) + "</span></div>";
}
