/* ============================================================
   label.js — thermal sample label (58 mm / 80 mm roll)

   Blind label: the technician works on the sample without knowing
   where it came from (ISO/IEC 17025). The label carries the sample
   number, its barcode, the required tests, the description / count
   and one receipt date. No client, project, site or sampler.
   ============================================================ */
var LBL = (function () {
  var MM = { "58": 58, "80": 80 };

  /* ---- settings ---- */
  function size() {
    var v = "58";
    try { if (typeof LAB === "function" && LAB()) v = String(LAB().labelSize || "58"); } catch (e) {}
    return MM[v] ? v : "58";
  }

  /* Code 128 carries ASCII only: the middle dot and any Arabic letter in a
     code become a hyphen, so the printed number and the barcode are one text. */
  function bc(raw) {
    return String(raw == null ? "" : raw).replace(/[^\x20-\x7E]/g, "-").replace(/\s+/g, " ").trim();
  }

  function dmy(isoStr) {
    var v = String(isoStr || "").slice(0, 10);
    var m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return m ? (m[3] + "/" + m[2] + "/" + m[1]) : v;
  }

  function labTitle() {
    try {
      var l = LAB();
      return (LANG === "en" ? (l.nameEn || l.nameAr) : (l.nameAr || l.nameEn)) || "";
    } catch (e) { return ""; }
  }

  function tests(s) {
    if (typeof testsOf !== "function") return [];
    return testsOf(s).map(function (x) {
      return { ar: String(x.ar || x.en || "").trim(), en: String(x.en || "").trim() };
    }).filter(function (x) { return x.ar || x.en; });
  }

  /* ---- one label ---- */
  function html(s, sz) {
    sz = MM[sz] ? sz : size();
    ensureScreenCSS();
    var wide = sz === "80";
    var code = bc(s.no);
    var list = tests(s);
    var desc = String(s.desc || "").trim();
    var qty = String(s.qty || "").trim();
    var date = dmy(s.received ? String(s.received).slice(0, 10) : s.date);
    var h = '<div class="lbl lbl-' + sz + '">';
    if (labTitle()) h += '<div class="lbl-lab">' + esc(labTitle()) + "</div>";
    /* a long code steps down a size or two so it stays on one line */
    var idPt = code.length > 16 ? (wide ? 18 : 13) : code.length > 12 ? (wide ? 21 : 16) : (wide ? 26 : 20);
    h += '<div class="lbl-id" style="font-size:' + idPt + 'pt">' + esc(code || "—") + "</div>";
    h += '<div class="lbl-bc">' + (code ? barcodeSvg(code, { height: wide ? 52 : 40, width: 2 }) : "") + "</div>";
    h += '<div class="lbl-sec"><div class="lbl-h">' + (LANG === "en" ? "Tests required" : "الاختبارات المطلوبة") +
      (LANG === "en" ? "" : ' <span class="lbl-h-en">Tests required</span>') + "</div>";
    if (list.length) {
      h += '<ul class="lbl-tests">' + list.map(function (x) {
        return "<li>" + esc(x.ar || x.en) + (x.en && x.en !== x.ar ? '<span class="lbl-en">' + esc(x.en) + "</span>" : "") + "</li>";
      }).join("") + "</ul>";
    } else {
      h += '<div class="lbl-tests lbl-none">' + (LANG === "en" ? "Not set" : "لم تُحدد") + "</div>";
    }
    h += "</div>";
    h += '<div class="lbl-rows">';
    if (qty) h += '<div class="lbl-row"><b>' + (LANG === "en" ? "Count" : "العدد") + '</b><span>' + esc(qty) + "</span></div>";
    if (desc) h += '<div class="lbl-row"><b>' + (LANG === "en" ? "Description" : "الوصف") + '</b><span>' + esc(desc) + "</span></div>";
    h += '<div class="lbl-row"><b>' + (LANG === "en" ? "Received" : "تاريخ الاستلام") + '</b><span class="ltr">' + esc(date) + "</span></div>";
    h += "</div></div>";
    return h;
  }

  /* ---- styles: the label itself, and the page it prints on ---- */
  function labelCSS(sz) {
    var wide = sz === "80";
    var pad = wide ? "3mm 3.5mm 3.5mm" : "2.2mm 2.5mm 3mm";
    return ""
      + ".lbl{width:" + MM[sz] + "mm;box-sizing:border-box;padding:" + pad + ";background:#fff;color:#000;"
      + "font-family:'Cairo','IBM Plex Sans Arabic','Segoe UI',Tahoma,Arial,sans-serif;page-break-inside:avoid;"
      + "-webkit-print-color-adjust:exact;print-color-adjust:exact}"
      + ".lbl+.lbl{page-break-before:always}"
      + ".lbl-lab{font-size:" + (wide ? "8pt" : "7pt") + ";font-weight:900;text-align:center;line-height:1.15;"
      + "border-bottom:" + (wide ? "0.8mm" : "0.7mm") + " solid #000;padding-bottom:1mm;letter-spacing:.2px}"
      + ".lbl-id{font-size:" + (wide ? "26pt" : "20pt") + ";font-weight:900;text-align:center;direction:ltr;"
      + "line-height:1.05;margin:1.8mm 0 1mm;word-break:break-all;letter-spacing:.2px;color:#000}"
      + ".lbl-bc{text-align:center;line-height:0;overflow:hidden}"
      + ".lbl-bc svg{width:100%;height:auto;display:block}"
      + ".lbl-sec{border-top:" + (wide ? "0.8mm" : "0.7mm") + " solid #000;margin-top:1.6mm;padding-top:1.2mm}"
      + ".lbl-h{font-size:" + (wide ? "8pt" : "7.2pt") + ";font-weight:900;text-transform:uppercase;letter-spacing:.2px;color:#000}"
      + ".lbl-h-en{font-weight:800;font-size:.92em;opacity:.85}"
      + ".lbl-tests{list-style:none;margin:1mm 0 0;padding:0;font-size:" + (wide ? "10.5pt" : "9pt") + ";font-weight:800;line-height:1.25;color:#000}"
      + ".lbl-tests li{border-bottom:0.3mm solid #000;padding:.8mm 0;page-break-inside:avoid}"
      + ".lbl-tests li:last-child{border-bottom:0}"
      + ".lbl-en{display:block;font-size:.82em;font-weight:700;direction:ltr;text-align:right}"
      + ".lbl-none{font-weight:800}"
      + ".lbl-rows{border-top:" + (wide ? "0.8mm" : "0.7mm") + " solid #000;margin-top:1.4mm;padding-top:1mm}"
      + ".lbl-row{display:flex;justify-content:space-between;gap:2mm;align-items:baseline;"
      + "font-size:" + (wide ? "10pt" : "9pt") + ";font-weight:800;border-bottom:0.3mm solid #000;padding:.8mm 0;color:#000}"
      + ".lbl-row:last-child{border-bottom:0}"
      + ".lbl-row b{font-weight:900;white-space:nowrap}"
      + ".lbl-row span{text-align:left;direction:rtl;word-break:break-word}"
      + ".lbl-row span.ltr{direction:ltr}"
      + ".ltr{direction:ltr;unicode-bidi:isolate}";
  }
  function css(sz) {
    sz = MM[sz] ? sz : "58";
    return "@page{size:" + MM[sz] + "mm auto;margin:0}"
      + "html,body{margin:0;padding:0;background:#fff;color:#000}"
      + "body{width:" + MM[sz] + "mm}"
      + labelCSS(sz);
  }

  /* the same styles on screen, so the preview inside the app looks like the print */
  function ensureScreenCSS() {
    if (typeof document === "undefined" || document.getElementById("lbl-screen-css")) return;
    var st = document.createElement("style");
    st.id = "lbl-screen-css";
    st.textContent = labelCSS("58") + labelCSS("80");
    (document.head || document.documentElement).appendChild(st);
  }

  function docParts(parts, sz) {
    return '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">'
      + '<link rel="stylesheet" href="assets/css/printfonts.css">'
      + "<style>" + css(sz) + "</style></head><body>" + parts.join("") + "</body></html>";
  }

  /* full print document for a list of samples */
  function doc(list, sz) {
    sz = MM[sz] ? sz : size();
    return docParts((list || []).filter(Boolean).map(function (s) { return html(s, sz); }), sz);
  }

  function printList(list, sz) {
    list = (list || []).filter(Boolean);
    if (!list.length) return;
    sz = MM[sz] ? sz : size();
    var w = window.open("", "_blank");
    if (!w) {
      if (typeof toast === "function") toast(LANG === "en" ? "Allow pop-ups to print the label." : "اسمح بالنوافذ المنبثقة لطباعة اللابل.", "err");
      return;
    }
    w.document.open();
    w.document.write(doc(list, sz));
    w.document.close();
    var go = function () { try { w.focus(); w.print(); } catch (e) {} };
    if (w.document.fonts && w.document.fonts.ready) { w.document.fonts.ready.then(go); } else { setTimeout(go, 350); }
  }

  function printOne(s) {
    if (!s) return;
    if (!String(s.no || "").trim()) {
      if (typeof toast === "function") toast(LANG === "en" ? "The sample has no number yet — the label prints after receipt." : "العينة لسه من غير رقم — اللابل يُطبع بعد الاستلام والتكويد.", "err");
      return;
    }
    printList([s]);
  }

  /* every sample received or registered today */
  function printToday() {
    var d = (typeof todayISO === "function") ? todayISO() : new Date().toISOString().slice(0, 10);
    var list = (typeof visibleSamples === "function" ? visibleSamples() : mySamples()).filter(function (s) {
      return String(s.no || "").trim() && (String(s.received || "").slice(0, 10) === d || s.date === d);
    });
    if (!list.length) {
      if (typeof toast === "function") toast(LANG === "en" ? "No numbered samples for today." : "مفيش عينات مرقّمة النهاردة.", "err");
      return;
    }
    printList(list);
    return list.length;
  }

  return {
    size: size,
    html: html,
    css: css,
    doc: doc,
    printOne: printOne,
    printList: printList,
    printToday: printToday,
    code: bc,
    date: dmy
  };
})();
