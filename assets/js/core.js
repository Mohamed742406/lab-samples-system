/* ============================================================
   core.js — storage (multi-lab), numbering, helpers, shell, router
   ============================================================ */
var LS_KEY = "samples_system_v2";
var LS_KEY_V1 = "samples_system_v1";
var DB = null;

/* ---------------- icons (no emoji) ---------------- */
var IC = {
  home: '<svg viewBox="0 0 24 24"><path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V21h13V9.5"/><path d="M9.5 21v-6h5v6"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  list: '<svg viewBox="0 0 24 24"><path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.6" cy="6" r="1.1" fill="currentColor" stroke="none"/><circle cx="3.6" cy="12" r="1.1" fill="currentColor" stroke="none"/><circle cx="3.6" cy="18" r="1.1" fill="currentColor" stroke="none"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.11-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 8.9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6h.09a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9v.09a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1z"/></svg>',
  book: '<svg viewBox="0 0 24 24"><path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v18H6.5A2.5 2.5 0 0 0 4 22z"/><path d="M8 7h8M8 11h8"/></svg>',
  print: '<svg viewBox="0 0 24 24"><path d="M6 9V3h12v6"/><path d="M6 18H4a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-2"/><path d="M6 14h12v7H6z"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="M12 3v12"/><path d="M7 10.5 12 15l5-4.5"/><path d="M4 20h16"/></svg>',
  up: '<svg viewBox="0 0 24 24"><path d="M12 21V9"/><path d="M7 13.5 12 9l5 4.5"/><path d="M4 4h16"/></svg>',
  reset: '<svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>',
  flask: '<svg viewBox="0 0 24 24"><path d="M9 3h6"/><path d="M10 3v6.5L5.5 18a2 2 0 0 0 1.7 3h9.6a2 2 0 0 0 1.7-3L14 9.5V3"/><path d="M7.5 15h9"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4.2-4.2"/></svg>',
  eye: '<svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6.5 7l.8 13h9.4l.8-13"/><path d="M10.5 11v5M13.5 11v5"/></svg>',
  qr: '<svg viewBox="0 0 24 24"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z"/><path d="M14 14h2v2h-2zM18 14h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2z"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M4 12.5 9.5 18 20 6.5"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  warn: '<svg viewBox="0 0 24 24"><path d="M12 3 2.5 20h19z"/><path d="M12 9v5"/><circle cx="12" cy="17" r=".8" fill="currentColor"/></svg>',
  sample: '<svg viewBox="0 0 24 24"><path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="M9.5 12h5M9.5 15.5h5M9.5 8.5h2"/></svg>',
  cube: '<svg viewBox="0 0 24 24"><path d="M12 2.5 21 7v10l-9 4.5L3 17V7z"/><path d="M3 7l9 4.5L21 7"/><path d="M12 11.5V21.5"/></svg>',
  soil: '<svg viewBox="0 0 24 24"><path d="M3 17h18"/><path d="M5 17c0-3 2.5-5 7-5s7 2 7 5"/><path d="M12 3v6"/><path d="M9.5 6.5 12 9l2.5-2.5"/></svg>',
  road: '<svg viewBox="0 0 24 24"><path d="M6 21 9 3M18 21 15 3"/><path d="M12 5v3M12 11v3M12 17v3"/></svg>',
  users: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 5.2a3.2 3.2 0 0 1 0 6.1"/><path d="M17.5 14.5A6.5 6.5 0 0 1 21.5 20"/></svg>',
  cal: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  chart: '<svg viewBox="0 0 24 24"><path d="M4 20V4"/><path d="M4 20h16"/><rect x="7.5" y="12" width="3" height="5"/><rect x="13" y="8" width="3" height="9"/><rect x="18" y="5.5" width="3" height="11.5" opacity=".45"/></svg>',
  labs: '<svg viewBox="0 0 24 24"><path d="M3 21V8l6-4 6 4v13"/><path d="M15 21V11l6 3v7"/><path d="M6 12h2M6 16h2M10 12h2M10 16h2"/></svg>',
  swap: '<svg viewBox="0 0 24 24"><path d="M4 8h13l-3-3"/><path d="M20 16H7l3 3"/></svg>',
  user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/></svg>',
  bell: '<svg viewBox="0 0 24 24"><path d="M18 9a6 6 0 1 0-12 0c0 5-2 6-2 6h16s-2-1-2-6"/><path d="M10.5 20a1.8 1.8 0 0 0 3 0"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg>'
};
/* every icon carries its own paint so no CSS context can turn it into a blob */
(function () {
  var attrs = ' fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"';
  for (var k in IC) {
    if (Object.prototype.hasOwnProperty.call(IC, k)) IC[k] = IC[k].replace('<svg ', '<svg' + attrs + ' ');
  }
})();

/* ---------------- helpers ---------------- */
function $(sel, root) { return (root || document).querySelector(sel); }
function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
function esc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function iso(v) { return '<span class="ltr">' + esc(v) + "</span>"; }
function pad(n, w) { var s = String(n); while (s.length < w) s = "0" + s; return s; }
function uid() { return "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function todayISO() {
  var d = new Date();
  return d.getFullYear() + "-" + pad(d.getMonth() + 1, 2) + "-" + pad(d.getDate(), 2);
}
function nowHM() {
  var d = new Date();
  return pad(d.getHours(), 2) + ":" + pad(d.getMinutes(), 2);
}
function dayOfYear(isoStr) {
  var p = String(isoStr).split("-");
  var d = new Date(+p[0], (+p[1]) - 1, +p[2]);
  var start = new Date(d.getFullYear(), 0, 1);
  return Math.floor((d - start) / 86400000) + 1;
}
function isValidISO(v) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(v || ""))) return false;
  var p = v.split("-"), y = +p[0], m = +p[1], d = +p[2];
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  var dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}
/* Arabic-Indic digits typed or pasted become Latin digits */
function toLatinDigits(s) {
  return String(s == null ? "" : s).replace(/[\u0660-\u0669]/g, function (c) {
    return String.fromCharCode(c.charCodeAt(0) - 0x0660 + 48);
  }).replace(/[\u06F0-\u06F9]/g, function (c) {
    return String.fromCharCode(c.charCodeAt(0) - 0x06F0 + 48);
  });
}
function num(n) { return Number(n || 0).toLocaleString("en-US"); }
function matIcon(m) { return m === "C" ? IC.cube : m === "S" ? IC.soil : IC.road; }
function matChipClass(m) { return m === "C" ? "b" : m === "S" ? "o" : "g"; }

/* ---------------- labs + storage ---------------- */
function defaultLab(nameAr, nameEn) {
  return {
    id: uid(),
    nameAr: nameAr || "",
    nameEn: nameEn || "",
    logo: "",
    prefix: "",
    letters: { C: "C", S: "S", A: "A" },
    yearMode: "",
    seqMode: "type",
    pad: 4,
    sep: "-",
    samplers: [],
    defaultSampler: "",
    fields: [],
    users: [],
    curUser: "",
    clients: [],
    tests: { C: [], S: [], A: [] },
    notifs: [],
    numFrom: "receive",
    resetYear: false,
    labelSize: "58",
  };
}
function mergeLab(l) {
  var d = defaultLab(), out = {}, k;
  for (k in d) if (Object.prototype.hasOwnProperty.call(d, k)) out[k] = d[k];
  if (l && typeof l === "object") {
    for (k in l) if (Object.prototype.hasOwnProperty.call(l, k) && l[k] !== undefined && l[k] !== null) out[k] = l[k];
  }
  if (!out.id) out.id = uid();
  if (!out.letters || typeof out.letters !== "object") out.letters = { C: "C", S: "S", A: "A" };
  if (!Array.isArray(out.samplers)) out.samplers = [];
  if (!Array.isArray(out.fields)) out.fields = [];
  out.pad = Math.max(1, Math.min(6, parseInt(out.pad, 10) || 3));
  if (!Array.isArray(out.users)) out.users = [];
  if (typeof out.curUser !== "string") out.curUser = "";
  if (!Array.isArray(out.clients)) out.clients = [];
  if (!Array.isArray(out.notifs)) out.notifs = [];
  if (!out.tests || typeof out.tests !== "object") out.tests = { C: [], S: [], A: [] };
  ["C", "S", "A"].forEach(function (k) { if (!Array.isArray(out.tests[k])) out.tests[k] = []; });
  if (out.labelSize !== "80") out.labelSize = "58";
  if (out.numFrom !== "sample") out.numFrom = "receive";
  if (typeof out.resetYear !== "boolean") out.resetYear = false;
  return out;
}
function defaultUI() { return { theme: "blue", lang: "ar", mode: "auto" }; }
/* mode is "auto" (follow the device), "light" or "dark" (his own choice, remembered) */
function prefersDark() {
  try { return !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches); }
  catch (e) { return false; }
}
function effMode() {
  var m = DB && DB.ui ? DB.ui.mode : "auto";
  if (m === "light" || m === "dark") return m;
  return prefersDark() ? "dark" : "light";
}

function loadDB() {
  var raw = null;
  try { raw = localStorage.getItem(LS_KEY); } catch (e) { raw = null; }
  var data = null;
  if (raw) { try { data = JSON.parse(raw); } catch (e) { data = null; } }

  if (!data) {
    /* migrate a v1 file (single lab inside settings) if one exists */
    var old = null;
    try { old = localStorage.getItem(LS_KEY_V1); } catch (e) { old = null; }
    if (old) {
      try { data = JSON.parse(old); } catch (e) { data = null; }
      if (data && data.settings) {
        var lab = defaultLab(data.settings.labAr, data.settings.labEn);
        lab.logo = data.settings.logo || "";
        lab.prefix = data.settings.prefix || lab.prefix;
        lab.letters = data.settings.letters || lab.letters;
        lab.yearMode = data.settings.yearMode || lab.yearMode;
        lab.seqMode = data.settings.seqMode || lab.seqMode;
        lab.pad = data.settings.pad || lab.pad;
        lab.sep = data.settings.sep || lab.sep;
        lab.samplers = data.settings.samplers || [];
        lab.defaultSampler = data.settings.defaultSampler || "";
        lab.fields = data.settings.fields || [];
        data = {
          labs: [lab], activeLabId: lab.id, samples: data.samples || [],
          ui: { theme: data.settings.theme, lang: data.settings.lang, mode: data.settings.mode }
        };
      }
    }
  }

  if (data && Array.isArray(data.labs) && data.labs.length) {
    DB = {
      labs: data.labs.map(mergeLab),
      activeLabId: data.activeLabId || data.labs[0].id,
      samples: Array.isArray(data.samples) ? data.samples : [],
      ui: Object.assign(defaultUI(), data.ui || {})
    };
    if (!DB.labs.some(function (l) { return l.id === DB.activeLabId; })) DB.activeLabId = DB.labs[0].id;
  } else {
    var first = defaultLab();
    /* the install's first lab is his own lab: ST-C-26-0001, year in the code, yearly reset */
    first.prefix = "ST";
    first.yearMode = "2";
    first.seqMode = "day";
    first.resetYear = false;
    first.letters = { C: "C", S: "S", A: "A" };
    first.tests = {
      C: [
        { id: "c1", ar: "هبوط الخرسانة", en: "Slump" },
        { id: "c2", ar: "مقاومة الضغط - 7 أيام", en: "Compressive strength - 7 days" },
        { id: "c3", ar: "مقاومة الضغط - 28 يوم", en: "Compressive strength - 28 days" }
      ],
      S: [
        { id: "s1", ar: "تحليل منخلي", en: "Sieve analysis" },
        { id: "s2", ar: "حدود أتربرج", en: "Atterberg limits" },
        { id: "s3", ar: "كثافة نسبية", en: "Relative density" },
        { id: "s4", ar: "بروكتور", en: "Proctor compaction" }
      ],
      A: [
        { id: "a1", ar: "استخلاص البيتومين", en: "Bitumen extraction" },
        { id: "a2", ar: "التدرج", en: "Gradation" },
        { id: "a3", ar: "مارشال", en: "Marshall" }
      ]
    };
    DB = { labs: [first], activeLabId: first.id, samples: (data && data.samples) || [], ui: defaultUI() };
  }
  /* one-time: installs that never chose a mode move to "auto" so a night device opens dark */
  if (DB.ui.theme !== "navy") DB.ui.theme = "blue";
  if (!DB.ui.modeMigrated) {
    if (DB.ui.mode !== "dark") DB.ui.mode = "auto";
    DB.ui.modeMigrated = true;
    try { saveDB(); } catch (e) {}
  }
  /* samples always know their lab */
  DB.samples.forEach(function (s) { if (!s.labId) s.labId = DB.labs[0].id; });
  /* every lab needs at least one admin user */
  DB.labs.forEach(function (l) { ensureLabUsers(l); });
}
function saveDB() {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify({
      version: 3, labs: DB.labs, activeLabId: DB.activeLabId, samples: DB.samples, ui: DB.ui
    }));
  } catch (e) { /* private mode or full storage */ }
}
function LAB() {
  for (var i = 0; i < DB.labs.length; i++) if (DB.labs[i].id === DB.activeLabId) return DB.labs[i];
  return DB.labs[0];
}
function labName(l) {
  l = l || LAB();
  return (LANG === "en" ? (l.nameEn || l.nameAr) : (l.nameAr || l.nameEn)) || "";
}
function mySamples() {
  var id = LAB().id;
  return DB.samples.filter(function (s) { return !s.labId || s.labId === id; });
}
function setActiveLab(id) {
  if (window.LSSSync && LSSSync.locked && LSSSync.locked()) { toast(t("acc.locked"), "err"); return; }
  DB.activeLabId = id;
  saveDB();
  applyChrome();
  renderRoute();
}

/* ---------------- numbering ---------------- */
function numBase(mat, dateISO, lab) {
  lab = lab || LAB();
  var parts = [], sep = lab.sep || "-";
  if (lab.prefix) parts.push(String(lab.prefix).trim());
  var letter = (lab.letters && lab.letters[mat]) ? String(lab.letters[mat]).trim() : mat;
  if (letter) parts.push(letter);
  if (lab.yearMode === "2") parts.push(String(dateISO).slice(2, 4));
  else if (lab.yearMode === "4") parts.push(String(dateISO).slice(0, 4));
  return parts.join(sep);
}
function nextNumber(mat, dateISO, lab) {
  lab = lab || LAB();
  var sep = lab.sep || "-";
  var list = DB.samples.filter(function (x) { return !x.labId || x.labId === lab.id; });
  var base = numBase(mat, dateISO, lab);
  var used = {};
  list.forEach(function (x) { used[String(x.no)] = true; });
  var seq;
  /* plain sequential counter per sample type: ST-C-0001, ST-S-0001 ... */
  if (lab.seqMode === "type") {
    var pre = base + sep;
    var sameType = list.filter(function (x) {
      var no = String(x.no || "");
      if (no.indexOf(pre) !== 0) return false;
      if (!lab.resetYear) return true;
      return String(x.received || x.date || "").slice(0, 4) === String(dateISO).slice(0, 4);
    }).length;
    var n0 = sameType + 1;
    var cand1 = pre + pad(n0, lab.pad || 4);
    while (used[cand1]) { n0++; cand1 = pre + pad(n0, lab.pad || 4); }
    return cand1;
  }
  if (lab.seqMode === "serial") {
    var year = String(dateISO).slice(0, 4);
    var inYear = list.filter(function (x) { return String(x.date).slice(0, 4) === year; }).length;
    seq = inYear + 1;
    var cand = base + sep + pad(seq, lab.pad || 3);
    while (used[cand]) { seq++; cand = base + sep + pad(seq, lab.pad || 3); }
    return cand;
  }
  /* day of year: first of the day is the plain day number, then -1, -2 ... */
  var doy = String(dayOfYear(dateISO));
  var cand0 = base + sep + doy;
  if (!used[cand0]) return cand0;
  var i = 1, c = cand0 + sep + i;
  while (used[c]) { i++; c = cand0 + sep + i; }
  return c;
}
function previewNumber(mat, dateISO) {
  if (!isValidISO(dateISO)) dateISO = todayISO();
  return nextNumber(mat, dateISO);
}

/* ---------------- roles & permissions ---------------- */
var ROLE_PERMS = {
  admin:   { create: 1, viewAll: 1, print: 1, del: 1, io: 1, settings: 1, users: 1, recvOffice: 1, recvLab: 1, seeClient: 1 },
  site:    { create: 1, viewAll: 0, print: 1, del: 0, io: 0, settings: 0, users: 0, recvOffice: 0, recvLab: 0, seeClient: 1 },
  officer: { create: 0, viewAll: 1, print: 1, del: 0, io: 0, settings: 0, users: 0, recvOffice: 1, recvLab: 0, seeClient: 1 },
  lab:     { create: 0, viewAll: 1, print: 1, del: 0, io: 0, settings: 0, users: 0, recvOffice: 0, recvLab: 1, seeClient: 0 },
  quality: { create: 0, viewAll: 1, print: 1, del: 0, io: 0, settings: 0, users: 0, recvOffice: 0, recvLab: 0, seeClient: 1 },
  gm:      { create: 0, viewAll: 1, print: 1, del: 0, io: 1, settings: 0, users: 0, recvOffice: 0, recvLab: 0, seeClient: 1 }
};
function roleName(r) { return t("role." + (ROLE_PERMS[r] ? r : "admin")); }
function ensureLabUsers(lab) {
  if (!Array.isArray(lab.users)) lab.users = [];
  if (!lab.users.length) {
    lab.users.push({ id: "u" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: "", role: "admin", mat: "", active: true });
  }
  if (!lab.curUser || !lab.users.some(function (u) { return u.id === lab.curUser; })) lab.curUser = lab.users[0].id;
  return lab;
}
function CURUSER() {
  var l = LAB();
  for (var i = 0; i < l.users.length; i++) if (l.users[i].id === l.curUser) return l.users[i];
  return l.users[0] || { id: "", name: "", role: "admin", mat: "", active: true };
}
function userById(id) {
  var l = LAB();
  for (var i = 0; i < l.users.length; i++) if (l.users[i].id === id) return l.users[i];
  return null;
}
function can(p) {
  var u = CURUSER();
  var m = ROLE_PERMS[u.role] || ROLE_PERMS.admin;
  return !!m[p];
}
/* the samples the current role may see: everything, or only its own */
function visibleSamples() {
  var list = mySamples();
  if (can("viewAll")) return list;
  var u = CURUSER();
  return list.filter(function (s) { return s.by === u.id; });
}
/* ---------------- chain of custody ---------------- */
/* status: site = registered and handed over by the site, office = received and
   numbered by the officer, to_lab = handed by the officer to the lab, lab = received in the lab */
function sampleStatus(s) { return s.status || "lab"; }
function statusLabel(s) { return t("st." + sampleStatus(s)); }
function custodyStamp(sample, act, to) {
  var u = CURUSER();
  if (!Array.isArray(sample.custody)) sample.custody = [];
  sample.custody.push({
    act: act, to: to || "",
    by: u.id, name: u.name || roleName(u.role), role: u.role,
    at: new Date().toISOString()
  });
}
function pendingOffice() { return sortSamples(mySamples().filter(function (s) { return sampleStatus(s) === "site"; })); }
function pendingLab() { return sortSamples(mySamples().filter(function (s) { return sampleStatus(s) === "to_lab"; })); }
function numberTaken(no, exceptId) {
  var k = String(no || "").trim().toLowerCase();
  if (!k) return false;
  return mySamples().some(function (s) { return s.id !== exceptId && String(s.no || "").trim().toLowerCase() === k; });
}
function setCurUser(id) {
  if (window.LSSSync && LSSSync.locked && LSSSync.locked()) { toast(t("acc.locked"), "err"); return; }
  LAB().curUser = id;
  saveDB();
  applyChrome();
  renderRoute();
}

/* ---------------- samples ---------------- */
function addSample(rec) {
  var sample = {
    id: uid(),
    labId: rec.labId || LAB().id,
    no: rec.no || "",
    mat: rec.mat,
    date: rec.date,
    cast: rec.cast || rec.date,
    received: rec.received || "",
    time: rec.time || "",
    project: rec.project || "",
    client: rec.client || "",
    site: rec.site || "",
    sampler: rec.sampler || "",
    desc: rec.desc || "",
    qty: rec.qty || "",
    remarks: rec.remarks || "",
    custom: rec.custom || {},
    spec: rec.spec || {},
    demo: !!rec.demo,
    status: rec.status || "site",
    custody: rec.custody || [],
    photos: rec.photos || [],
    tests: rec.tests || [],
    report: rec.report || null,
    by: rec.by || (CURUSER() ? CURUSER().id : ""),
    byName: rec.byName || (CURUSER() ? (CURUSER().name || roleName(CURUSER().role)) : ""),
    created: new Date().toISOString()
  };
  DB.samples.push(sample);
  saveDB();
  return sample;
}
function deleteSample(id) {
  DB.samples = DB.samples.filter(function (x) { return x.id !== id; });
  saveDB();
}
function findSample(id) {
  for (var i = 0; i < DB.samples.length; i++) if (DB.samples[i].id === id) return DB.samples[i];
  return null;
}
function sortSamples(list) {
  return list.slice().sort(function (a, b) {
    var k = (b.date + " " + (b.time || "00:00")).localeCompare(a.date + " " + (a.time || "00:00"));
    if (k !== 0) return k;
    return String(b.created).localeCompare(String(a.created));
  });
}
function fieldLabel(f) { return LANG === "en" ? (f.en || f.ar) : (f.ar || f.en); }

/* ---------------- QR + barcode ---------------- */
function qrSvg(text) {
  try {
    var q = qrcode(0, "M");
    q.addData(String(text));
    q.make();
    return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  } catch (e) {
    return '<div style="font-size:10px;color:#b91c1c">QR error</div>';
  }
}
function qrText(sample) {
  /* the label travels with the sample to the lab, so it carries the code only:
     no client, project, site or sampler inside the QR */
  var lines = [
    "SAMPLE: " + sample.no,
    "LAB: " + (function () {
      for (var i = 0; i < DB.labs.length; i++) if (DB.labs[i].id === sample.labId) return DB.labs[i].nameEn || DB.labs[i].nameAr || "-";
      return "-";
    })(),
    "TYPE: " + matNameEn(sample.mat),
    "DATE: " + sample.date + (sample.time ? " " + sample.time : "")
  ];
  return lines.join("\n");
}
function barcodeSvg(code, opts) {
  try {
    var ns = "http://www.w3.org/2000/svg";
    var el = document.createElementNS(ns, "svg");
    JsBarcode(el, String(code), {
      format: "CODE128",
      displayValue: false,
      margin: 0,
      height: (opts && opts.height) || 42,
      width: (opts && opts.width) || 2,
      background: "#ffffff",
      lineColor: "#111111"
    });
    return el.outerHTML;
  } catch (e) {
    return "";
  }
}

/* ---------------- notifications ---------------- */
/* one list per lab. every entry names the roles it is routed to; a lab
   technician entry never carries client data, only code, type and tests. */
function notifList() {
  var l = LAB();
  if (!Array.isArray(l.notifs)) l.notifs = [];
  return l.notifs;
}
function notify(kind, sample, roles, extra) {
  if (!Array.isArray(roles) || !roles.length) return;
  var n = {
    id: "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    at: new Date().toISOString(),
    kind: kind,
    sampleId: sample ? sample.id : "",
    no: sample ? (sample.no || "") : "",
    mat: sample ? sample.mat : "",
    tests: sample ? (sample.tests || []) : [],
    to: roles.slice(),
    readBy: [],
    d: (extra && extra.d) || ""
  };
  notifList().push(n);
  saveDB();
}
function myNotifs() {
  var role = CURUSER().role;
  return notifList().filter(function (n) { return n.to.indexOf(role) >= 0; })
    .sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
}
function unreadCount() {
  var me = CURUSER().id;
  return myNotifs().filter(function (n) { return (n.readBy || []).indexOf(me) < 0; }).length;
}
function markRead(id) {
  var me = CURUSER().id;
  notifList().forEach(function (n) {
    if (n.id === id && (n.readBy || []).indexOf(me) < 0) { n.readBy = (n.readBy || []).concat([me]); }
  });
  saveDB();
}
function markAllRead() {
  var me = CURUSER().id;
  myNotifs().forEach(function (n) { if ((n.readBy || []).indexOf(me) < 0) n.readBy = (n.readBy || []).concat([me]); });
  saveDB();
}
/* 7 and 28 day due reminders, raised once per sample and milestone */
function dueReminders() {
  var changed = false;
  mySamples().forEach(function (s) {
    if (sampleStatus(s) !== "lab") return;
    var a = sampleAge(s);
    if (a === null) return;
    [7, 28].forEach(function (d) {
      if (a !== d) return;
      var key = "due" + d;
      var exists = notifList().some(function (n) { return n.kind === key && n.sampleId === s.id; });
      if (!exists) {
        notify(key, s, ["lab", "officer", "admin"], { d: String(d) });
        changed = true;
      }
    });
  });
  if (changed) saveDB();
}

/* ---------- clients & test catalog ---------- */
function clientList() {
  var l = LAB();
  if (!Array.isArray(l.clients)) l.clients = [];
  return l.clients;
}
function testList(mat) {
  var l = LAB();
  if (!l.tests || typeof l.tests !== "object") l.tests = { C: [], S: [], A: [] };
  if (!Array.isArray(l.tests[mat])) l.tests[mat] = [];
  return l.tests[mat];
}
function testLabel(tst) { return tst ? (LANG === "en" ? (tst.en || tst.ar) : (tst.ar || tst.en)) : ""; }
function testsOf(sample) {
  var ids = sample.tests || [];
  var cat = testList(sample.mat);
  var out = [];
  ids.forEach(function (id) {
    for (var i = 0; i < cat.length; i++) if (cat[i].id === id) { out.push(cat[i]); return; }
  });
  return out;
}
function newTestId() { return "t" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }

/* a lab must set its coding before any number can be issued */
function codingReady(lab) {
  lab = lab || LAB();
  return !!(String(lab.prefix || "").trim());
}
/* the date a sample number is built from */
function numberDate(sample) {
  if (LAB().numFrom !== "sample" && sample.received) return String(sample.received).slice(0, 10);
  return sample.date;
}
/* specimen age in whole days, counted from the casting date */
function sampleAge(sample) {
  var from = sample.cast || sample.date;
  if (!isValidISO(from)) return null;
  var to = sample.received ? String(sample.received).slice(0, 10) : todayISO();
  if (!isValidISO(to)) return null;
  var a = new Date(from + "T00:00:00"), b = new Date(to + "T00:00:00");
  return Math.round((b - a) / 86400000);
}

/* shrink a photo before it goes into storage */
function shrinkPhoto(file, cb) {
  var fr = new FileReader();
  fr.onload = function () {
    var img = new Image();
    img.onload = function () {
      var max = 900, w = img.width, h = img.height;
      if (w >= h && w > max) { h = Math.round(h * max / w); w = max; }
      else if (h > w && h > max) { w = Math.round(w * max / h); h = max; }
      var c = document.createElement("canvas");
      c.width = w; c.height = h;
      try {
        c.getContext("2d").drawImage(img, 0, 0, w, h);
        cb(c.toDataURL("image/jpeg", 0.72));
      } catch (e) { cb(""); }
    };
    img.onerror = function () { cb(""); };
    img.src = fr.result;
  };
  fr.onerror = function () { cb(""); };
  fr.readAsDataURL(file);
}

/* ---------------- toast / modal ---------------- */
function toast(msg, type) {
  var box = document.getElementById("toasts");
  var d = document.createElement("div");
  d.className = "toast " + (type || "ok");
  d.innerHTML = (type === "err" ? IC.warn : IC.check) + "<span>" + esc(msg) + "</span>";
  box.appendChild(d);
  setTimeout(function () {
    d.style.transition = "opacity .3s, transform .3s";
    d.style.opacity = "0";
    d.style.transform = "translateY(8px)";
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 320);
  }, 2600);
}
function closeModal() {
  var m = document.getElementById("modal");
  m.classList.remove("on");
  document.getElementById("modalBox").innerHTML = "";
  document.body.classList.remove("noscroll");
}
function openModal(opts) {
  var box = document.getElementById("modalBox");
  box.className = "box" + (opts.wide ? " wide" : "");
  var footer = "";
  if (opts.footer && opts.footer.length) {
    footer = '<div class="mf">' + opts.footer.map(function (b, i) {
      return '<button class="btn ' + (b.cls || "") + '" data-mb="' + i + '">' + (b.icon || "") + esc(b.label) + "</button>";
    }).join("") + "</div>";
  }
  box.innerHTML =
    '<div class="mh"><h3>' + esc(opts.title || "") + '</h3>' +
    '<button class="x" data-mclose="1" aria-label="close">' + IC.x + "</button></div>" +
    '<div class="mb">' + (opts.body || "") + "</div>" + footer;
  document.getElementById("modal").classList.add("on");
  document.body.classList.add("noscroll");
  $$("[data-mclose]", box).forEach(function (b) { b.onclick = closeModal; });
  if (opts.footer) {
    $$("[data-mb]", box).forEach(function (b) {
      var cfg = opts.footer[+b.getAttribute("data-mb")];
      b.onclick = function () { if (cfg.onClick) cfg.onClick(b); };
    });
  }
  if (opts.after) opts.after(box);
  return box;
}
function confirmDlg(title, msg, okLabel, onOk, danger) {
  openModal({
    title: title,
    body: '<div style="font-size:13px;line-height:1.9">' + msg + "</div>",
    footer: [
      { label: t("c.cancel"), cls: "ghost", onClick: closeModal },
      { label: okLabel || t("c.delete"), cls: danger === false ? "" : "red", onClick: function () { closeModal(); onOk(); } }
    ]
  });
}

/* ---------------- print ---------------- */
function toggleSun() {
  DB.ui.sun = !DB.ui.sun;
  /* sunlight mode is a bright layer: switching it on also leaves the night theme,
     so the button never leaves the page in a state it does not describe */
  if (DB.ui.sun) { DB.ui.mode = "light"; DB.ui.modeMigrated = true; }
  saveDB();
  applyChrome();
}
/* a site technician on a phone starts in sunlight mode; anyone can switch it */
function defaultSun() {
  var u = CURUSER();
  return !!(u && u.role === "site" && window.innerWidth <= 760);
}
/* the print document is standalone: the app chrome never reaches the paper */
function printDocHTML(inner) {
  var css = ''
    + "@page{size:A4;margin:12mm}"
    + "html,body{margin:0;padding:0;background:#fff;color:#111;"
    + "font-family:'IBM Plex Sans Arabic',system-ui,sans-serif;font-size:10pt;line-height:1.4}"
    + ".print-sheet{max-width:186mm;margin:0;color:#111}"
    + ".print-sheet h1{font-size:14pt;color:#1e3a5f;margin:0 0 .6mm;font-weight:700}"
    + ".print-sheet .ps-h{border-bottom:2px solid #1e3a5f;padding-bottom:2mm;margin-bottom:3mm;"
    + "display:flex;justify-content:space-between;align-items:flex-end;gap:6mm}"
    + ".print-sheet .ps-h .lab{font-size:10pt;font-weight:700;color:#333}"
    + ".print-sheet table{width:100%;border-collapse:collapse;font-size:9.5pt}"
    + ".print-sheet th,.print-sheet td{border:1px solid #8b98ab;padding:1.25mm 2mm;text-align:start}"
    + ".print-sheet th{background:#eef1f6;font-weight:700;font-size:8.5pt}"
    + ".print-sheet .ps-foot{margin-top:3mm;display:flex;justify-content:space-between;font-size:8pt;color:#333}"
    + ".rp-stamp{display:inline-block;margin-top:2mm;font-size:8pt;font-weight:700;padding:1mm 3mm;border-radius:6px;border:1px solid #8b98ab}"
    + ".rp-stamp.ok{background:#e7f6ee;color:#14532d;border-color:#14532d}"
    + ".rp-stamp.wait{background:#eef1f6;color:#1e3a5f}"
    + ".rp-stamp.no{background:#fdeaea;color:#7f1d1d;border-color:#7f1d1d}"
    + ".rp-print-h{font-size:9pt;font-weight:700;color:#1e3a5f;margin:3mm 0 1mm;page-break-after:avoid}"
    + ".rp-print-tbl{width:100%;border-collapse:collapse;font-size:9.5pt}"
    + ".rp-print-tbl th,.rp-print-tbl td{border:1px solid #8b98ab;padding:1.25mm 2mm}"
    + ".rp-print-tbl th{background:#eef1f6;font-size:8.5pt}"
    + ".rp-print-note td{font-size:8pt;color:#333;background:#fafafa}"
    + ".rp-print-info{width:100%;border-collapse:collapse;font-size:9.5pt}"
    + ".rp-print-info th{width:34%;text-align:start}"
    + ".rp-concl{font-size:9.5pt;border:1px solid #8b98ab;border-radius:1mm;padding:2.5mm;min-height:9mm;page-break-inside:avoid}"
    + ".rp-ret{font-size:8pt;color:#7f1d1d;margin-top:1mm}"
    + ".rp-sign{display:flex;gap:6mm;margin-top:4mm;page-break-inside:avoid}"
    + ".rp-sg{flex:1;border-top:1px solid #8b98ab;padding-top:1.5mm;font-size:8.5pt;display:flex;flex-direction:column;gap:.6mm}"
    + ".rp-sg b{font-size:8pt;color:#1e3a5f}"
    + ".rp-sg-at{font-size:7.5pt;color:#333}"
    + "tr,.rp-print-tbl,.rp-print-info{page-break-inside:avoid}"
    + "svg{max-width:100%}";
  return '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">'
    + '<link rel="stylesheet" href="assets/css/printfonts.css">'
    + "<style>" + css + "</style></head><body>" + inner + "</body></html>";
}
function printHTML(html) {
  var doc = printDocHTML(html);
  var w = window.open("", "_blank");
  if (!w) { /* popup blocked: fall back to printing the in-page area */
    document.getElementById("printArea").innerHTML = html;
    try { window.print(); } catch (e) {}
    return;
  }
  w.document.open();
  w.document.write(doc);
  w.document.close();
  var go = function () { try { w.focus(); w.print(); } catch (e) {} };
  if (w.document.fonts && w.document.fonts.ready) { w.document.fonts.ready.then(go); } else { setTimeout(go, 350); }
}

/* ---------------- shell: language / mode / theme ---------------- */
function applyChrome() {
  var ui = DB.ui, lab = LAB();
  document.documentElement.setAttribute("dir", LANG === "en" ? "ltr" : "rtl");
  document.documentElement.setAttribute("lang", LANG);
  document.documentElement.setAttribute("data-theme", ui.theme || "blue");
  document.documentElement.classList.toggle("dark", effMode() === "dark");
  document.documentElement.setAttribute("data-sun", ui.sun ? "on" : "off");
  var sunB = document.getElementById("btnSun"), sunL = document.getElementById("lblSun");
  if (sunL) sunL.textContent = ui.sun ? t("sun.on") : t("sun.off");
  if (sunB) { sunB.classList.toggle("on", !!ui.sun); sunB.setAttribute("aria-pressed", ui.sun ? "true" : "false"); }
  var crumb = document.getElementById("hdrCrumb");
  if (crumb) {
    var rt = currentRoute();
    crumb.innerHTML = "<span>" + esc(t("nav.home")) + "</span><i>‹</i><b>" +
      esc(rt === "home" ? t("nav.home") : t("nav." + rt)) + "</b>";
  }
  var title = labName(lab);
  document.title = title ? (title + " — " + t("app.title")) : t("app.title");
  $("#hdrTitle").textContent = title || t("app.title");
  $("#hdrSub").textContent = t("app.sub");
  $("#lblLang").textContent = t("lang.other");
  $("#lblMode").textContent = effMode() === "dark" ? t("mode.toDay") : t("mode.toNight");
  var cu = CURUSER();
  var lblUser = $("#lblUser"), av = $("#uAvatar"), btnU = $("#btnUser");
  if (lblUser) lblUser.textContent = cu.name || roleName(cu.role);
  if (av) av.textContent = initials(cu.name || roleName(cu.role));
  if (btnU) btnU.setAttribute("title", t("user.switch"));
  var bc = $("#bellCount");
  if (bc) {
    var u2 = unreadCount();
    bc.textContent = u2 > 9 ? "9+" : String(u2);
    bc.style.display = u2 ? "flex" : "none";
  }
  var bb = $("#btnBell");
  if (bb) bb.setAttribute("title", t("nf.title"));
  $("#icoMode").innerHTML = effMode() === "dark"
    ? '<circle cx="12" cy="12" r="4.2"/><path d="M12 2v2.4M12 19.6V22M2 12h2.4M19.6 12H22M4.9 4.9l1.7 1.7M17.4 17.4l1.7 1.7M19.1 4.9l-1.7 1.7M6.6 17.4l-1.7 1.7"/>'
    : '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>';
  var logo = $("#hdrLogo");
  if (lab.logo) logo.innerHTML = '<img src="' + lab.logo + '" alt="logo">';
  else logo.innerHTML = IC.sample;
  renderSidebar();
}
function renderSidebar() {
  var items = [
    { grp: t("nav.grp.daily") },
    { route: "home", label: t("nav.home"), icon: IC.home }
  ];
  if (can("create")) items.push({ route: "new", label: t("nav.new"), icon: IC.plus });
  items.push({ grp: t("nav.grp.data") });
  if (can("recvOffice") || can("recvLab")) {
    var q = (can("recvOffice") ? pendingOffice().length : 0) + (can("recvLab") ? pendingLab().length : 0);
    items.push({ route: "custody", label: t("nav.custody"), icon: IC.swap, cnt: q });
  }
  items.push({ route: "register", label: can("viewAll") ? t("nav.register") : t("reg.mine"), icon: IC.list, cnt: visibleSamples().length });
  if (can("viewAll")) items.push({ route: "clients", label: t("nav.clients"), icon: IC.users, cnt: clientList().length });
  items.push({ grp: t("nav.grp.system") });
  items.push({ route: "notifs", label: t("nav.notifs"), icon: IC.bell, cnt: unreadCount() });
  if (can("settings")) items.push({ route: "settings", label: t("nav.settings"), icon: IC.gear });
  if (can("users")) items.push({ route: "users", label: t("nav.users"), icon: IC.users });
  items.push({ route: "account", label: t("nav.account"), icon: IC.lock });
  items.push({ route: "guide", label: t("nav.guide"), icon: IC.book });
  var cur = currentRoute();
  var html = "";
  /* lab switcher */
  if (window.LSSSync && LSSSync.locked && LSSSync.locked()) {
    /* signed in: the laboratory comes from the account, not from a picker */
    html += '<div class="labpick"><div class="lp-l">' + esc(t("lab.current")) + "</div>" +
      '<div class="lp-r"><b style="font-size:13px">' + esc(labName(LAB()) || t("lab.unnamed")) + "</b></div></div>";
  } else {
    html += '<div class="labpick"><div class="lp-l">' + esc(t("lab.current")) + "</div>" +
      '<div class="lp-r"><select id="labSel">' +
      DB.labs.map(function (l) {
        return '<option value="' + esc(l.id) + '"' + (l.id === DB.activeLabId ? " selected" : "") + ">" + esc(labName(l) || t("lab.unnamed")) + "</option>";
      }).join("") +
      "</select></div></div>";
  }
  items.forEach(function (it) {
    if (it.grp) { html += '<div class="grp">' + esc(it.grp) + "</div>"; return; }
    html += '<button class="nav-item' + (cur === it.route ? " on" : "") + '" data-go="' + it.route + '">' +
      it.icon + "<span>" + esc(it.label) + "</span>" +
      (it.cnt ? '<span class="cnt">' + num(it.cnt) + "</span>" : "") + "</button>";
  });
  var cu = CURUSER();
  html += '<button class="whoami" data-who="1"><span class="uAv">' + esc(initials(cu.name || roleName(cu.role))) + "</span>" +
    '<span class="uTx"><b>' + esc(cu.name || roleName(cu.role)) + "</b><small>" + esc(roleName(cu.role)) +
    (cu.role === "site" && cu.mat ? " · " + esc(matName(cu.mat)) : "") + "</small></span>" + IC.swap + "</button>";
  html += '<div class="side-foot">' + esc(t("lab.foot")) + "</div>";
  var side = $("#side");
  side.innerHTML = html;
  $$("[data-go]", side).forEach(function (b) {
    b.onclick = function () { go(b.getAttribute("data-go")); closeDrawer(); };
  });
  var who = $("[data-who]", side);
  if (who) who.onclick = function () { closeDrawer(); openUserSwitch(); };
  var sel = $("#labSel", side);
  if (sel) sel.onchange = function () { setActiveLab(sel.value); closeDrawer(); };
}
function openDrawer() { $("#side").classList.add("open"); $("#veil").classList.add("on"); }
function closeDrawer() { $("#side").classList.remove("open"); $("#veil").classList.remove("on"); }

/* ---------------- router ---------------- */
var PAGES = {};
function currentRoute() {
  var h = (location.hash || "").replace(/^#\/?/, "");
  if (!h) return "home";
  return PAGES[h] ? h : "home";
}
function go(route) {
  if (location.hash === "#/" + route) renderRoute();
  else location.hash = "#/" + route;
}
function renderRoute() {
  var r = currentRoute();
  var p = PAGES[r] || PAGES.home;
  var view = $("#view");
  view.innerHTML = "";
  p.render(view);
  renderSidebar();
  window.scrollTo({ top: 0, behavior: "auto" });
}
