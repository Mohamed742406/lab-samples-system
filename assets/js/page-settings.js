/* ============================================================
   page-settings.js — labs, numbering, samplers, fields, data
   ============================================================ */
PAGES.settings = {
  render: function (view) {
    var lab = LAB();
    var html = "";

    html += '<div class="phead"><div class="h"><h1>' + esc(t("set.title")) + "</h1><p>" + esc(t("set.sub")) + "</p></div>" +
      '<div class="acts">' +
      '<button class="btn sm ghost" id="stDemo">' + IC.flask + esc(t("c.demo")) + "</button>" +
      '<button class="btn sm ghost" id="stReset">' + IC.reset + esc(t("c.reset")) + "</button>" +
      '<button class="btn sm ghost" id="stExport">' + IC.down + esc(t("c.export")) + "</button>" +
      '<button class="btn sm ghost" id="stImport">' + IC.up + esc(t("c.import")) + "</button>" +
      '<button class="btn" id="stSave">' + IC.check + esc(t("c.save")) + "</button>" +
      "</div></div>";

    /* ---------- laboratories ---------- */
    html += '<div class="card"><div class="card-h"><div class="ic">' + IC.labs + "</div><h2>" + esc(t("lab.title")) + "</h2></div>" +
      '<div class="note blue" style="margin-bottom:11px">' + esc(t("lab.hint")) + "</div>" +
      '<div id="stLabs">' + DB.labs.map(function (l) {
        var n = DB.samples.filter(function (s) { return s.labId === l.id; }).length;
        return '<div class="labrow' + (l.id === DB.activeLabId ? " on" : "") + '">' +
          '<div class="lv">' + (l.logo ? '<img src="' + l.logo + '" alt="">' : IC.labs) + "</div>" +
          '<div class="ln"><b>' + esc(labName(l) || t("lab.unnamed")) + "</b>" +
          "<span>" + num(n) + " " + esc(t("lab.samples")) + "</span></div>" +
          (l.id === DB.activeLabId ? '<span class="chip g">' + esc(t("lab.active")) + "</span>" : "") +
          (l.id === DB.activeLabId ? "" : '<button class="btn sm ghost" data-lswitch="' + esc(l.id) + '">' + IC.swap + esc(t("lab.open")) + "</button>") +
          (DB.labs.length > 1 ? '<button class="btn sm ghost" data-ldel="' + esc(l.id) + '">' + IC.trash + "</button>" : "") +
          "</div>";
      }).join("") + "</div>" +
      '<div class="row" style="gap:8px;margin-top:10px">' +
      '<input type="text" id="stLabNew" placeholder="' + esc(t("lab.newPh")) + '" style="flex:1 1 220px;min-width:0;border:1px solid var(--inbd);border-radius:9px;padding:9px 11px;background:var(--inbg);color:var(--intext);box-shadow:inset 0 2px 4px rgba(15,23,42,.06)">' +
      '<button class="btn sm" id="stLabAdd">' + IC.plus + esc(t("lab.add")) + "</button></div>" +
      "</div>";

    /* ---------- active lab identity ---------- */
    html += '<div class="card"><div class="card-h"><div class="ic">' + IC.sample + "</div><h2>" + esc(t("set.identity")) + " · " + esc(labName(lab) || t("lab.unnamed")) + "</h2></div>" +
      '<div class="grid c2">' +
      '<div class="f"><label>' + esc(t("set.nameAr")) + '</label><input type="text" id="stNameAr" value="' + esc(lab.nameAr) + '" placeholder="مثال: مختبر ..."></div>' +
      '<div class="f"><label>' + esc(t("set.nameEn")) + '</label><input type="text" id="stNameEn" value="' + esc(lab.nameEn) + '" placeholder="e.g. ... Laboratory" dir="ltr"></div>' +
      "</div>" +
      '<div class="row" style="margin-top:12px;gap:14px">' +
      '<div id="stLogoPrev" style="width:64px;height:64px;border-radius:14px;border:1px solid var(--line2);background:var(--soft);display:grid;place-items:center;overflow:hidden;flex:0 0 auto">' +
      (lab.logo ? '<img src="' + lab.logo + '" style="width:100%;height:100%;object-fit:contain;background:#fff">' : '<span style="width:24px;height:24px;color:var(--mut);display:block">' + IC.sample + "</span>") +
      "</div>" +
      '<div style="min-width:0"><div class="row" style="gap:8px">' +
      '<button class="btn sm ghost" id="stLogoPick">' + IC.up + esc(t("set.uploadLogo")) + "</button>" +
      '<button class="btn sm ghost" id="stLogoDel">' + IC.trash + esc(t("set.removeLogo")) + "</button></div>" +
      '<div class="hint muted" style="margin-top:5px">' + esc(t("set.logoHint")) + "</div></div>" +
      "</div></div>";

    /* ---------- numbering ---------- */
    html += '<div class="card"><div class="card-h"><div class="ic">' + IC.qr + "</div><h2>" + esc(t("set.code")) + "</h2></div>" +
      '<div class="note blue" style="margin-bottom:12px">' + esc(t("set.codeHint")) + "</div>" +
      '<div class="grid c3">' +
      '<div class="f"><label>' + esc(t("set.prefix")) + '</label><input type="text" id="stPrefix" value="' + esc(lab.prefix) + '" maxlength="6" dir="ltr">' +
      '<span class="hint">' + esc(t("set.prefixHint")) + "</span></div>" +
      '<div class="f"><label>' + esc(t("set.yearMode")) + '</label><select id="stYear">' +
      '<option value="none"' + (lab.yearMode === "none" ? " selected" : "") + ">" + esc(t("set.yearNone")) + "</option>" +
      '<option value="2"' + (lab.yearMode === "2" ? " selected" : "") + ">" + esc(t("set.year2")) + "</option>" +
      '<option value="4"' + (lab.yearMode === "4" ? " selected" : "") + ">" + esc(t("set.year4")) + "</option></select></div>" +
      '<div class="f"><label>' + esc(t("set.seqMode")) + '</label><select id="stSeq">' +
      '<option value="day"' + (lab.seqMode === "day" ? " selected" : "") + ">" + esc(t("set.seqDay")) + "</option>" +
      '<option value="serial"' + (lab.seqMode === "serial" ? " selected" : "") + ">" + esc(t("set.seqSerial")) + "</option>" +
      '<option value="type"' + (lab.seqMode === "type" ? " selected" : "") + ">" + esc(t("set.seqType")) + "</option></select></div>" +
      '<div class="f"><label>' + esc(t("set.resetYear")) + '</label><select id="stReset">' +
      '<option value="0"' + (!lab.resetYear ? " selected" : "") + ">" + esc(t("set.resetNo")) + "</option>" +
      '<option value="1"' + (lab.resetYear ? " selected" : "") + ">" + esc(t("set.resetYes")) + "</option></select></div>" +
      "</div>" +
      '<div class="grid c3" style="margin-top:11px">' +
      '<div class="f"><label>' + esc(t("set.materialLetter")) + '</label><div class="addon">' +
      ["C", "S", "A"].map(function (m) {
        return '<input type="text" data-letter="' + m + '" value="' + esc(lab.letters[m] || "") + '" maxlength="3" dir="ltr" title="' + esc(matName(m)) + '" style="text-align:center">';
      }).join("") + "</div><span class=\"hint\">" + esc(t("set.materialLetterHint")) + "</span></div>" +
      '<div class="f"><label>' + esc(t("set.pad")) + '</label><input type="text" id="stPad" inputmode="numeric" value="' + esc(String(lab.pad)) + '" maxlength="2" dir="ltr"></div>' +
      '<div class="f"><label>' + esc(t("set.sep")) + '</label><input type="text" id="stSep" value="' + esc(lab.sep) + '" maxlength="1" dir="ltr" style="text-align:center"></div>' +
      "</div>" +
      '<div class="sep"></div>' +
      '<div class="row" style="justify-content:space-between;align-items:center;gap:12px">' +
      '<div><div class="muted" style="font-weight:800">' + esc(t("set.preview")) + '</div>' +
      '<div id="stPrev" style="font-size:19px;font-weight:800;color:var(--txt);direction:ltr;letter-spacing:.5px">—</div>' +
      '<div class="muted" id="stPrevHint" style="margin-top:2px">' + esc(t("set.previewNext")) + "</div></div>" +
      '<div class="pill-row" id="stPrevAll"></div>' +
      "</div></div>";

    /* ---------- samplers ---------- */
    html += '<div class="card"><div class="card-h"><div class="ic">' + IC.users + "</div><h2>" + esc(t("set.samplers")) + "</h2></div>" +
      '<div class="note" style="margin-bottom:11px">' + esc(t("set.samplersHint")) + "</div>" +
      '<div class="row" style="gap:8px;margin-bottom:11px">' +
      '<input type="text" id="stSamplerNew" placeholder="' + esc(t("set.samplerAdd")) + '" style="flex:1 1 200px;min-width:0;border:1px solid var(--inbd);border-radius:9px;padding:9px 11px;background:var(--inbg);color:var(--intext);box-shadow:inset 0 2px 4px rgba(15,23,42,.06)">' +
      '<button class="btn sm" id="stSamplerAdd">' + IC.plus + esc(t("c.add")) + "</button></div>" +
      '<div id="stSamplerList" class="pill-row"></div>' +
      '<div class="f" style="margin-top:12px;max-width:320px"><label>' + esc(t("set.defaultSampler")) + '</label><select id="stSamplerDefault"></select></div>' +
      "</div>";

    /* ---------- custom fields ---------- */
    html += '<div class="card"><div class="card-h"><div class="ic">' + IC.list + "</div><h2>" + esc(t("set.fields")) + "</h2>" +
      '<div class="r"><button class="btn sm" id="stFieldAdd">' + IC.plus + esc(t("set.fieldAdd")) + "</button></div></div>" +
      '<div class="note" style="margin-bottom:11px">' + esc(t("set.fieldsHint")) + "</div>" +
      '<div id="stFields"></div></div>';

    /* ---------- thermal label ---------- */
    html += '<div class="card"><div class="card-h"><div class="ic">' + IC.print + "</div><h2>" + esc(t("lbl.title")) + "</h2></div>" +
      '<div class="note blue" style="margin-bottom:12px">' + esc(t("lbl.hint")) + "</div>" +
      '<div class="grid c2">' +
      '<div class="f"><label>' + esc(t("lbl.size")) + '</label><select id="stLabelSize" dir="ltr" style="text-align:left">' +
      '<option value="58"' + (lab.labelSize !== "80" ? " selected" : "") + ">58 mm</option>" +
      '<option value="80"' + (lab.labelSize === "80" ? " selected" : "") + ">80 mm</option></select>" +
      '<span class="hint">' + esc(t("lbl.sizeHint")) + "</span></div>" +
      '<div class="f"><label>&nbsp;</label><button class="btn sm ghost" id="stLabelTest">' + IC.print + esc(t("lbl.test")) + "</button></div>" +
      "</div></div>";

    /* ---------- appearance ---------- */
    html += '<div class="card"><div class="card-h"><div class="ic">' + IC.gear + "</div><h2>" + esc(t("set.appearance")) + "</h2></div>" +
      '<div class="f"><label>' + esc(t("set.theme")) + '</label><div class="swatches" id="stTheme">' +
      '<button type="button" class="swatch' + (DB.ui.theme !== "navy" ? " on" : "") + '" data-theme-v="blue"><i style="background:linear-gradient(135deg,#F1F1EC 55%,#0F766E 55%)"></i>' + esc(t("set.themeLight")) + "</button>" +
      '<button type="button" class="swatch' + (DB.ui.theme === "navy" ? " on" : "") + '" data-theme-v="navy"><i style="background:linear-gradient(135deg,#1E3A5F 55%,#EDF0F4 55%)"></i>' + esc(t("set.themeNavy")) + "</button>" +
      "</div></div>" +
      '<div class="f"><label>' + esc(t("set.mode")) + '</label><div class="swatches" id="stMode">' +
      '<button type="button" class="swatch' + (DB.ui.mode === "auto" ? " on" : "") + '" data-mode-v="auto"><i style="background:linear-gradient(90deg,#1e3a5f 50%,#111 50%)"></i>' + esc(t("set.modeAuto")) + "</button>" +
      '<button type="button" class="swatch' + (DB.ui.mode === "light" ? " on" : "") + '" data-mode-v="light"><i style="background:#FAFAF6"></i>' + esc(t("set.modeLight")) + "</button>" +
      '<button type="button" class="swatch' + (DB.ui.mode === "dark" ? " on" : "") + '" data-mode-v="dark"><i style="background:#1E2226"></i>' + esc(t("set.modeDark")) + "</button>" +
      "</div></div></div>";

    /* ---------- data ---------- */
    html += '<div class="card"><div class="card-h"><div class="ic">' + IC.down + "</div><h2>" + esc(t("set.data")) + "</h2></div>" +
      '<div class="row" style="gap:8px">' +
      '<button class="btn sm ghost" id="stExportAll">' + IC.down + esc(t("set.exportAll")) + "</button>" +
      '<button class="btn sm ghost" id="stImportAll">' + IC.up + esc(t("set.importAll")) + "</button>" +
      '<button class="btn sm ghost" id="stClearDemo">' + IC.flask + esc(t("set.resetDemoOnly")) + "</button>" +
      '<button class="btn sm red" id="stResetAll">' + IC.trash + esc(t("set.resetAll")) + "</button>" +
      "</div>" +
      '<div class="muted" style="margin-top:9px">' + esc(t("set.sampleDataHint")) + " · " +
      (LANG === "en" ? "Samples in this laboratory: " : "عدد العينات في هذا المختبر: ") + num(mySamples().length) +
      " · " + (LANG === "en" ? "Laboratories: " : "عدد المختبرات: ") + num(DB.labs.length) + "</div></div>";

    view.innerHTML = html;
    mountTestCatalog(view);

    /* ---------- labs ---------- */
    $$("[data-lswitch]", view).forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute("data-lswitch");
        var l = DB.labs.filter(function (x) { return x.id === id; })[0];
        setActiveLab(id);
        toast(t("lab.switched", { n: labName(l) }));
      };
    });
    $$("[data-ldel]", view).forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute("data-ldel");
        var l = DB.labs.filter(function (x) { return x.id === id; })[0];
        if (!l) return;
        if (DB.labs.length < 2) { toast(t("lab.delLast"), "err"); return; }
        confirmDlg(t("lab.title"), esc(t("lab.delMsg", { n: labName(l) || t("lab.unnamed") })), t("c.delete"), function () {
          DB.labs = DB.labs.filter(function (x) { return x.id !== id; });
          DB.samples = DB.samples.filter(function (s) { return s.labId !== id; });
          if (DB.activeLabId === id) DB.activeLabId = DB.labs[0].id;
          saveDB(); applyChrome(); PAGES.settings.render($("#view"));
          toast(t("lab.deleted"));
        });
      };
    });
    $("#stLabAdd", view).onclick = function () {
      var inp = $("#stLabNew", view);
      var name = inp.value.trim();
      var nl = defaultLab(name, name);
      DB.labs.push(nl);
      DB.activeLabId = nl.id;
      saveDB(); applyChrome(); PAGES.settings.render($("#view"));
      toast(t("lab.added"));
    };
    $("#stLabNew", view).addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); $("#stLabAdd", view).click(); }
    });

    /* ---------- identity ---------- */
    $("#stLogoPick", view).onclick = function () {
      var inp = document.createElement("input");
      inp.type = "file"; inp.accept = "image/*";
      inp.onchange = function () {
        var f = inp.files && inp.files[0];
        if (!f) return;
        var fr = new FileReader();
        fr.onload = function () {
          shrinkImage(String(fr.result), 220, function (dataUrl) {
            LAB().logo = dataUrl;
            saveDB(); applyChrome();
            $("#stLogoPrev", view).innerHTML = '<img src="' + dataUrl + '" style="width:100%;height:100%;object-fit:contain;background:#fff">';
            toast(t("set.saved"));
          });
        };
        fr.readAsDataURL(f);
      };
      inp.click();
    };
    $("#stLogoDel", view).onclick = function () {
      LAB().logo = ""; saveDB(); applyChrome();
      $("#stLogoPrev", view).innerHTML = '<span style="width:24px;height:24px;color:var(--mut);display:block">' + IC.sample + "</span>";
      toast(t("set.saved"));
    };

    /* ---------- numbering preview ---------- */
    function readNumCfg() {
      return {
        prefix: $("#stPrefix", view).value.trim(),
        yearMode: $("#stYear", view).value,
        seqMode: $("#stSeq", view).value,
        resetYear: $("#stReset", view).value === "1",
        pad: Math.max(1, Math.min(6, parseInt(toLatinDigits($("#stPad", view).value), 10) || 3)),
        sep: $("#stSep", view).value || "-",
        letters: (function () {
          var o = {};
          $$("[data-letter]", view).forEach(function (i) { o[i.getAttribute("data-letter")] = i.value.trim(); });
          return o;
        })()
      };
    }
    function previewWith(cfg) {
      var tmp = mergeLab(Object.assign({}, LAB(), cfg));
      var out = {};
      ["C", "S", "A"].forEach(function (m) { out[m] = nextNumber(m, todayISO(), tmp); });
      return out;
    }
    function drawPreview() {
      var p = previewWith(readNumCfg());
      $("#stPrev", view).textContent = p.C;
      $("#stPrevAll", view).innerHTML = ["C", "S", "A"].map(function (m) {
        return '<span class="chip ' + matChipClass(m) + '">' + esc(matName(m)) + ': <span style="direction:ltr">' + esc(p[m]) + "</span></span>";
      }).join("");
    }
    ["#stPrefix", "#stYear", "#stSeq", "#stPad", "#stSep"].forEach(function (sel) {
      var el = $(sel, view);
      el.addEventListener("input", drawPreview);
      el.addEventListener("change", drawPreview);
    });
    $$("[data-letter]", view).forEach(function (i) { i.addEventListener("input", drawPreview); });
    drawPreview();

    /* ---------- samplers ---------- */
    function drawSamplers() {
      var box = $("#stSamplerList", view), l = LAB();
      if (!l.samplers.length) {
        box.innerHTML = '<span class="muted">' + esc(LANG === "en" ? "No names yet." : "لا توجد أسماء بعد.") + "</span>";
      } else {
        box.innerHTML = l.samplers.map(function (n, i) {
          return '<span class="chip n" style="padding:4px 10px">' + esc(n) +
            ' <button type="button" data-del-sampler="' + i + '" style="background:none;border:0;cursor:pointer;color:var(--redTxt);font-weight:800;padding:0 2px">×</button></span>';
        }).join("");
        $$("[data-del-sampler]", box).forEach(function (b) {
          b.onclick = function () {
            var l2 = LAB(), i = +b.getAttribute("data-del-sampler");
            var name = l2.samplers[i];
            l2.samplers.splice(i, 1);
            if (l2.defaultSampler === name) l2.defaultSampler = "";
            saveDB(); drawSamplers(); drawDefault();
          };
        });
      }
    }
    function drawDefault() {
      var l = LAB();
      $("#stSamplerDefault", view).innerHTML = '<option value="">' + esc(t("c.none")) + "</option>" +
        l.samplers.map(function (n) { return '<option value="' + esc(n) + '"' + (l.defaultSampler === n ? " selected" : "") + ">" + esc(n) + "</option>"; }).join("");
    }
    $("#stSamplerAdd", view).onclick = function () {
      var inp = $("#stSamplerNew", view), l = LAB(), v = inp.value.trim();
      if (!v) return;
      if (l.samplers.indexOf(v) < 0) l.samplers.push(v);
      inp.value = "";
      saveDB(); drawSamplers(); drawDefault();
      toast(t("set.saved"));
    };
    $("#stSamplerNew", view).addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); $("#stSamplerAdd", view).click(); } });
    $("#stSamplerDefault", view).onchange = function (e) { LAB().defaultSampler = e.target.value; saveDB(); };
    drawSamplers(); drawDefault();

    /* ---------- custom fields ---------- */
    function drawFields() {
      var box = $("#stFields", view), l = LAB();
      if (!l.fields.length) {
        box.innerHTML = '<div class="muted">' + esc(LANG === "en" ? "No extra fields. Add one if your work needs it." : "لا توجد حقول إضافية. ضيف حقل لو شغلك محتاجه.") + "</div>";
        return;
      }
      box.innerHTML = l.fields.map(function (f, i) {
        return '<div class="row" style="gap:8px;margin-bottom:8px;align-items:flex-end">' +
          '<div class="f" style="flex:1 1 160px;min-width:0"><label>' + esc(t("set.fieldAr")) + '</label>' +
          '<input type="text" data-f-ar="' + i + '" value="' + esc(f.ar || "") + '"></div>' +
          '<div class="f" style="flex:1 1 160px;min-width:0"><label>' + esc(t("set.fieldEn")) + '</label>' +
          '<input type="text" data-f-en="' + i + '" value="' + esc(f.en || "") + '" dir="ltr"></div>' +
          '<label class="row" style="gap:6px;font-size:11.5px;font-weight:800;color:var(--txt2);padding-bottom:10px;white-space:nowrap">' +
          '<input type="checkbox" data-f-lbl="' + i + '"' + (f.label !== false ? " checked" : "") + ' style="width:16px;height:16px;min-height:0;box-shadow:none">' + esc(t("set.fieldOnLabel")) + "</label>" +
          '<button class="btn sm ghost" data-f-del="' + i + '" style="margin-bottom:4px">' + IC.trash + "</button></div>";
      }).join("");
      $$("[data-f-ar]", box).forEach(function (i) { i.oninput = function () { LAB().fields[+i.getAttribute("data-f-ar")].ar = i.value; saveDB(); }; });
      $$("[data-f-en]", box).forEach(function (i) { i.oninput = function () { LAB().fields[+i.getAttribute("data-f-en")].en = i.value; saveDB(); }; });
      $$("[data-f-lbl]", box).forEach(function (i) { i.onchange = function () { LAB().fields[+i.getAttribute("data-f-lbl")].label = i.checked; saveDB(); }; });
      $$("[data-f-del]", box).forEach(function (b) {
        b.onclick = function () {
          LAB().fields.splice(+b.getAttribute("data-f-del"), 1);
          saveDB(); drawFields();
        };
      });
    }
    $("#stFieldAdd", view).onclick = function () {
      LAB().fields.push({ id: "f" + Date.now().toString(36), ar: "", en: "", label: true });
      saveDB(); drawFields();
    };
    drawFields();

    /* ---------- appearance ---------- */
    $$("[data-theme-v]", view).forEach(function (b) {
      b.onclick = function () {
        DB.ui.theme = b.getAttribute("data-theme-v");
        saveDB(); applyChrome();
        $$("[data-theme-v]", view).forEach(function (o) { o.classList.toggle("on", o === b); });
      };
    });

    $$("[data-mode-v]", view).forEach(function (b) {
      b.onclick = function () {
        DB.ui.mode = b.getAttribute("data-mode-v");
        DB.ui.modeMigrated = true;
        saveDB(); applyChrome();
        $$("[data-mode-v]", view).forEach(function (o) { o.classList.toggle("on", o === b); });
      };
    });

    /* ---------- save / export / import / reset ---------- */
    function saveAll() {
      var l = LAB();
      l.nameAr = $("#stNameAr", view).value.trim();
      l.nameEn = $("#stNameEn", view).value.trim();
      var cfg = readNumCfg();
      l.prefix = cfg.prefix; l.yearMode = cfg.yearMode; l.seqMode = cfg.seqMode;
      l.pad = cfg.pad; l.sep = cfg.sep; l.letters = cfg.letters;
      l.labelSize = $("#stLabelSize", view).value === "80" ? "80" : "58";
      saveDB(); applyChrome(); drawPreview();
      toast(t("set.saved"));
    }
    $("#stSave", view).onclick = saveAll;

    $("#stLabelTest", view).onclick = function () {
      var size = $("#stLabelSize", view).value === "80" ? "80" : "58";
      var real = sortSamples(mySamples().filter(function (x) { return String(x.no || "").trim(); }))[0];
      var demo = real || {
        no: previewNumber("C", todayISO()), mat: "C", date: todayISO(),
        qty: "3", desc: LANG === "en" ? "150 mm cubes" : "3 مكعبات 150 مم",
        tests: (testList("C") || []).slice(0, 2).map(function (x) { return x.id; })
      };
      LBL.printList([demo], size);
    };

    $("#stDemo", view).onclick = function () {
      $("#stNameAr", view).value = "مختبر تجريبي للاختبارات";
      $("#stNameEn", view).value = "Demo Testing Laboratory";
      $("#stPrefix", view).value = "DM";
      drawPreview();
      toast(t("set.saved"));
    };
    $("#stReset", view).onclick = function () {
      confirmDlg(t("c.reset"), esc(LANG === "en" ? "Reset this laboratory's settings to their defaults? Samples are not touched." : "إرجاع إعدادات هذا المختبر للوضع الافتراضي؟ العينات مش هتتأثر."), t("c.yes"), function () {
        var fresh = defaultLab(LAB().nameAr, LAB().nameEn);
        fresh.id = LAB().id;
        fresh.logo = LAB().logo;
        DB.labs = DB.labs.map(function (l) { return l.id === fresh.id ? fresh : l; });
        saveDB(); applyChrome(); PAGES.settings.render($("#view"));
        toast(t("set.saved"));
      }, false);
    };
    $("#stExport", view).onclick = $("#stExportAll", view).onclick = function () {
      downloadJSON("samples-system-all-" + todayISO() + ".json", {
        type: "samples-system", version: 2, exported: new Date().toISOString(),
        labs: DB.labs, activeLabId: DB.activeLabId, samples: DB.samples, ui: DB.ui
      });
      toast(t("set.exported"));
    };
    $("#stImport", view).onclick = $("#stImportAll", view).onclick = function () {
      pickJSON(function (data) {
        if (!data || typeof data !== "object") { toast(t("set.importErr"), "err"); return; }
        confirmDlg(t("c.import"), esc(t("set.importConfirm")), t("c.yes"), function () {
          if (Array.isArray(data.labs) && data.labs.length) {
            DB.labs = data.labs.map(mergeLab);
            DB.activeLabId = data.activeLabId || DB.labs[0].id;
            if (!DB.labs.some(function (l) { return l.id === DB.activeLabId; })) DB.activeLabId = DB.labs[0].id;
            if (Array.isArray(data.samples)) DB.samples = data.samples;
            if (data.ui) DB.ui = Object.assign(defaultUI(), data.ui);
            DB.samples.forEach(function (s) { if (!s.labId) s.labId = DB.labs[0].id; });
          } else if (data.settings) {
            /* old single-lab file */
            var l = mergeLab(Object.assign({}, data.settings, {
              nameAr: data.settings.labAr, nameEn: data.settings.labEn
            }));
            DB.labs = [l]; DB.activeLabId = l.id;
            DB.samples = Array.isArray(data.samples) ? data.samples : [];
            DB.samples.forEach(function (s) { s.labId = l.id; });
          } else {
            toast(t("set.importErr"), "err"); return;
          }
          LANG = DB.ui.lang === "en" ? "en" : "ar";
          saveDB(); applyChrome(); PAGES.settings.render($("#view"));
          toast(t("set.imported"));
        }, false);
      });
    };
    $("#stClearDemo", view).onclick = function () { clearDemoSamples(); PAGES.settings.render($("#view")); };
    $("#stResetAll", view).onclick = function () {
      if (window.LSSSync && LSSSync.locked && LSSSync.locked()) { toast(t("acc.locked"), "err"); return; }
      confirmDlg(t("set.resetT"), esc(t("set.resetMsg")), t("c.delete"), function () {
        var lang = LANG, mode = DB.ui.mode, theme = DB.ui.theme;
        var fresh = defaultLab();
        DB = { labs: [fresh], activeLabId: fresh.id, samples: [], ui: { lang: lang, mode: mode, theme: theme } };
        saveDB(); applyChrome(); go("home");
        toast(t("set.saved"));
      });
    };
  }
};

/* shrink an uploaded image so localStorage stays small */
function shrinkImage(dataUrl, maxSide, cb) {
  var img = new Image();
  img.onload = function () {
    var w = img.width, h = img.height;
    var k = Math.min(1, maxSide / Math.max(w, h));
    var c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w * k));
    c.height = Math.max(1, Math.round(h * k));
    var ctx = c.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    cb(c.toDataURL("image/png"));
  };
  img.onerror = function () { cb(dataUrl); };
  img.src = dataUrl;
}
