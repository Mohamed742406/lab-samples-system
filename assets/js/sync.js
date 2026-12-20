/* ============================================================
   sync.js — shared database for the samples system (Firestore REST)
   - one lab document (settings + users), one document per sample,
     per photo, per notification
   - the device keeps working offline: every local change stays in
     localStorage and is pushed when the connection comes back
   - conflicts: the cloud copy wins and the local copy is kept in a list
   ============================================================ */
(function () {
  if (window.LSSSync) return;
  var FB = window.LSS_FB || {};
  var PROJ = FB.projectId || "";
  var FS = "https://firestore.googleapis.com";
  var K_BASE = "lss_sync_base", K_ME = "lss_me", K_CONF = "lss_sync_conf";
  var SKEW = 180000, POLL = 60000, MAXDOC = 900000;

  function ls(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function lset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function hsh(s) {
    s = String(s); var h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36) + "." + s.length.toString(36);
  }
  function sv(v) { return v && v.stringValue !== undefined ? v.stringValue : ""; }
  function iv(v) { return v && v.integerValue !== undefined ? (parseInt(v.integerValue, 10) || 0) : 0; }
  function bv(v) { return !!(v && v.booleanValue); }
  function A() { return window.LSSAuth || {}; }
  function signedIn() { return !!(A().signedIn && A().signedIn()); }
  function email() { return A().email ? A().email() : ""; }
  function me() { return ls(K_ME, null); }
  function setMe(v) { lset(K_ME, v); }
  function base() { return ls(K_BASE, { lab: "", items: {}, last: 0 }); }
  function saveBase(b) { lset(K_BASE, b); }
  function conflicts() { return ls(K_CONF, []); }
  function addConf(x) { var c = conflicts(); c.push(x); lset(K_CONF, c.slice(-200)); }
  function clearConf() { lset(K_CONF, []); }

  /* ---------- status ---------- */
  var ST = { status: "off", err: "", last: 0, pending: 0, me: null, signed: false };
  var subs = [];
  function emit() { subs.forEach(function (f) { try { f(ST); } catch (e) {} }); paintBadge(); }
  function setS(o) { for (var k in o) ST[k] = o[k]; emit(); }
  function state() { return ST; }
  function on(f) { subs.push(f); }

  /* ---------- REST ---------- */
  function api(method, path, query, body) {
    return A().token().then(function (t) {
      var u = FS + "/v1/projects/" + PROJ + "/databases/(default)/documents/" + path + (query ? "?" + query : "");
      return fetch(u, {
        method: method,
        headers: { Authorization: "Bearer " + t, "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined
      }).then(function (r) {
        return r.text().then(function (tx) {
          var j = null; try { j = JSON.parse(tx); } catch (e) {}
          return { status: r.status, j: j };
        });
      });
    });
  }
  function queryAt(parent, q) {
    return A().token().then(function (t) {
      var base = FS + "/v1/projects/" + PROJ + "/databases/(default)/documents";
      var u = base + (parent ? "/" + parent : "") + ":runQuery";
      return fetch(u, {
        method: "POST",
        headers: { Authorization: "Bearer " + t, "Content-Type": "application/json" },
        body: JSON.stringify(q)
      }).then(function (r) {
        return r.text().then(function (tx) { var j = null; try { j = JSON.parse(tx); } catch (e) {} return { status: r.status, j: j }; });
      });
    });
  }
  function mask(fields) { return fields.map(function (f) { return "updateMask.fieldPaths=" + f; }).join("&"); }
  function labPath() { var m = me(); return "sampleLabs/" + encodeURIComponent(m ? m.labId : ""); }
  function collPath(c) { return labPath() + "/" + c; }
  function docPath(c, id) { return collPath(c) + "/" + encodeURIComponent(id); }

  function whoAmI() {
    var e = email();
    if (!e) return Promise.reject(new Error("not-signed-in"));
    return api("GET", "sampleUsers/" + encodeURIComponent(e)).then(function (r) {
      if (r.status === 404) return null;
      if (r.status !== 200) throw new Error("http " + r.status);
      var f = (r.j && r.j.fields) || {};
      return { labId: sv(f.labId), userId: sv(f.userId), name: sv(f.name), role: sv(f.role), email: e };
    });
  }
  function writeMember(mail, labId, role, userId, name, invite) {
    return api("PATCH", "sampleUsers/" + encodeURIComponent(mail), mask(["labId", "role", "userId", "name", "invite", "upd"]), {
      fields: {
        labId: { stringValue: labId }, role: { stringValue: role || "" },
        userId: { stringValue: userId || "" }, name: { stringValue: name || "" },
        invite: { stringValue: invite || "" }, upd: { integerValue: String(Date.now()) }
      }
    }).then(function (r) {
      if (r.status !== 200) throw new Error("member " + r.status);
      return "ok";
    });
  }
  function linkMember(mail, userId, name, role) {
    var e = String(mail || "").toLowerCase().trim();
    if (!e || !signedIn() || !me()) return Promise.resolve("skip");
    return writeMember(e, me().labId, role || "", userId, name, "");
  }
  function removeMember(mail) {
    var e = String(mail || "").toLowerCase().trim();
    if (!e || !signedIn() || !me() || e === email()) return Promise.resolve("skip");
    return api("DELETE", "sampleUsers/" + encodeURIComponent(e)).then(function (r) {
      return r.status === 200 || r.status === 404 ? "ok" : "fail";
    });
  }

  /* ---------- local <-> items ---------- */
  var LAB_FIELDS = ["nameAr", "nameEn", "logo", "prefix", "letters", "yearMode", "seqMode", "pad",
    "sep", "samplers", "defaultSampler", "fields", "clients", "tests", "numFrom", "resetYear", "users"];
  function labPayload(lab) {
    var o = {};
    LAB_FIELDS.forEach(function (k) { o[k] = lab[k]; });
    return o;
  }
  function localItems() {
    var out = {}, lab = LAB(), lid = lab.id;
    out["lab:main"] = { c: "", id: "", j: JSON.stringify(labPayload(lab)) };
    (DB.samples || []).forEach(function (s) {
      if (s.labId !== lid) return;
      var copy = {}; for (var k in s) if (k !== "photos") copy[k] = s[k];
      out["samples:" + s.id] = { c: "samples", id: s.id, j: JSON.stringify(copy) };
      (s.photos || []).forEach(function (url, i) {
        if (url) out["photos:" + s.id + "_" + i] = { c: "photos", id: s.id + "_" + i, j: String(url) };
      });
    });
    (lab.notifs || []).forEach(function (n) {
      out["notifs:" + n.id] = { c: "notifs", id: n.id, j: JSON.stringify(n) };
    });
    return out;
  }

  /* ---------- apply remote ---------- */
  var applying = false;
  function applyLab(j) {
    var o = {}; try { o = JSON.parse(j) || {}; } catch (e) { return false; }
    var lab = LAB(), changed = false;
    LAB_FIELDS.forEach(function (k) {
      if (k === "users" || o[k] === undefined) return;
      if (JSON.stringify(lab[k]) !== JSON.stringify(o[k])) { lab[k] = o[k]; changed = true; }
    });
    if (Array.isArray(o.users)) {
      if (JSON.stringify(lab.users) !== JSON.stringify(o.users)) { lab.users = o.users; changed = true; }
    }
    if (changed) ensureLabUsers(lab);
    return changed;
  }
  function applySample(id, j) {
    var v = null; try { v = JSON.parse(j); } catch (e) { return false; }
    if (!v) return false;
    var lab = LAB();
    v.labId = lab.id;
    var cur = null;
    for (var i = 0; i < DB.samples.length; i++) if (DB.samples[i].id === id) { cur = DB.samples[i]; break; }
    if (cur) {
      var photos = cur.photos || [];
      for (var k in v) cur[k] = v[k];
      cur.photos = photos;
      return true;
    }
    v.photos = [];
    DB.samples.push(v);
    return true;
  }
  function applyPhoto(id, j) {
    var p = String(id).split("_"), idx = parseInt(p.pop(), 10);
    var sid = p.join("_");
    for (var i = 0; i < DB.samples.length; i++) {
      if (DB.samples[i].id !== sid) continue;
      var s = DB.samples[i];
      s.photos = s.photos || [];
      if (!j) { s.photos.splice(idx, 1); return true; }
      s.photos[idx] = j;
      s.photos = s.photos.filter(function (x) { return !!x; });
      return true;
    }
    return false;
  }
  function applyNotif(id, j) {
    var lab = LAB();
    if (!Array.isArray(lab.notifs)) lab.notifs = [];
    var v = null; try { v = JSON.parse(j); } catch (e) { return false; }
    for (var i = 0; i < lab.notifs.length; i++) {
      if (lab.notifs[i].id !== id) continue;
      if (!v) { lab.notifs.splice(i, 1); return true; }
      lab.notifs[i] = v;
      return true;
    }
    if (v) { lab.notifs.push(v); return true; }
    return false;
  }
  function applyOne(coll, id, j, del) {
    if (del) {
      if (coll === "samples") {
        var before = DB.samples.length;
        DB.samples = DB.samples.filter(function (s) { return s.id !== id; });
        return DB.samples.length !== before;
      }
      if (coll === "notifs") return applyNotif(id, null);
      if (coll === "photos") return applyPhoto(id, null);
      return false;
    }
    if (coll === "samples") return applySample(id, j);
    if (coll === "photos") return applyPhoto(id, j);
    if (coll === "notifs") return applyNotif(id, j);
    if (!coll) return applyLab(j);
    return false;
  }

  /* ---------- pull ---------- */
  function parseDoc(d) {
    var f = (d && d.fields) || {}, name = (d && d.name) || "";
    return {
      id: decodeURIComponent(name.split("/").pop()),
      j: sv(f.j), upd: iv(f.upd), by: sv(f.by), del: bv(f.del)
    };
  }
  function pullLab() {
    return api("GET", labPath()).then(function (r) {
      if (r.status === 404) return [];
      if (r.status !== 200) throw new Error("lab " + r.status);
      var d = parseDoc(r.j);
      d.id = "main"; d.c = "";
      return [d];
    });
  }
  function pullColl(coll, since) {
    var q = {
      structuredQuery: {
        from: [{ collectionId: coll }],
        where: { fieldFilter: { field: { fieldPath: "upd" }, op: "GREATER_THAN", value: { integerValue: String(since || 0) } } },
        orderBy: [{ field: { fieldPath: "upd" }, direction: "ASCENDING" }],
        limit: 300
      }
    };
    return api("POST", labPath() + ":runQuery", "", q).then(function (r) {
      if (r.status !== 200) throw new Error(coll + " q " + r.status);
      return (r.j || []).filter(function (x) { return x && x.document; }).map(function (x) {
        var d = parseDoc(x.document); d.c = coll; return d;
      });
    });
  }
  function mergeRemote(list, L, b) {
    var changed = false, maxU = 0;
    list.forEach(function (d) {
      var key = (d.c || "lab") + ":" + (d.id || "main");
      var h = d.del ? "DEL" : hsh(d.j);
      var bE = b.items[key];
      if (d.upd > maxU) maxU = d.upd;
      if (bE && bE.h === h) return;
      var localH = L[key] ? hsh(L[key].j) : null;
      if (bE && localH && localH !== bE.h && h !== localH) {
        addConf({ at: Date.now(), key: key, mine: String(L[key].j).slice(0, 300), by: d.by });
      }
      if (applyOne(d.c, d.id, d.j, d.del)) changed = true;
      b.items[key] = { h: h, u: d.upd };
    });
    return { changed: changed, maxU: maxU };
  }

  /* ---------- push ---------- */
  function writeDoc(c, id, j, del) {
    var path = c ? docPath(c, id) : labPath();
    var fields = {
      j: { stringValue: j || "" },
      upd: { integerValue: String(Date.now()) },
      by: { stringValue: email() },
      del: { booleanValue: !!del }
    };
    if (!c) delete fields.del;
    var q = mask(c ? ["j", "upd", "by", "del"] : ["j", "upd", "by"]);
    return api("PATCH", path, q, { fields: fields }).then(function (r) {
      if (r.status === 403) throw new Error("denied");
      if (r.status !== 200) throw new Error("write " + r.status);
      return Date.now();
    });
  }
  var PUSHCAP = 40;
  function push(L, b, known) {
    var chain = Promise.resolve(), done = 0, sched = 0, more = false;
    known = known || Object.keys(b.items);
    function room() { return sched < PUSHCAP; }
    Object.keys(L).forEach(function (key) {
      var it = L[key], bE = b.items[key];
      if (bE && bE.h === hsh(it.j)) return;
      if (it.j.length > MAXDOC) { addConf({ at: Date.now(), key: key, mine: "(too large)", by: "local" }); return; }
      if (!room()) { more = true; return; }
      sched++;
      chain = chain.then(function () {
        return writeDoc(it.c, it.id, it.j, false).then(function (u) {
          b.items[key] = { h: hsh(it.j), u: u };
          done++;
        });
      });
    });
    known.forEach(function (key) {
      if (L[key]) return;
      var bE = b.items[key];
      if (!bE || bE.h === "DEL") return;
      var p = key.split(":"), c = p[0] === "lab" ? "" : p[0], id = p.slice(1).join(":");
      if (!c) return;
      if (!room()) { more = true; return; }
      sched++;
      chain = chain.then(function () {
        return writeDoc(c, id, "", true).then(function (u) {
          b.items[key] = { h: "DEL", u: u };
          done++;
        });
      });
    });
    return chain.then(function () { saveBase(b); return { n: done, more: more }; });
  }

  /* ---------- identity ---------- */
  function ensureLab(m) {
    var lab = null;
    DB.labs.forEach(function (l) { if (l.id === m.labId) lab = l; });
    if (!lab) {
      lab = defaultLab();
      lab.id = m.labId;
      DB.labs.push(lab);
    }
    DB.activeLabId = lab.id;
    var u = null, mail = email();
    lab.users.forEach(function (x) { if (m.userId && x.id === m.userId) u = x; });
    if (!u) lab.users.forEach(function (x) { if (x.email && String(x.email).toLowerCase() === mail) u = x; });
    if (!u && m.role) {
      /* joined with an invite: the membership carries the role until the manager's list arrives */
      u = { id: m.userId || ("g:" + mail), name: m.name || mail, role: m.role, mat: "", active: true, email: mail };
      lab.users.push(u);
    }
    if (u) {
      lab.curUser = u.id;
      if (!u.email) u.email = mail;
      if (m.role && u.role !== m.role) u.role = m.role;
    }
    return lab;
  }
  function afterLoad() {
    setS({ signed: signedIn(), me: me() });
    if (!signedIn() || !me()) return;
    applying = true;
    try { ensureLab(me()); } catch (e) {}
    applying = false;
    setS({ status: "syncing" });
  }
  function locked() { return signedIn() && !!me(); }

  /* ---------- cycle ---------- */
  var running = false, again = false, timer = null;
  function cycle(why) {
    if (!signedIn()) { setS({ status: "off", signed: false }); return Promise.resolve(); }
    if (running) { again = true; return Promise.resolve(); }
    if (!PROJ) { setS({ status: "error", err: "not-configured" }); return Promise.resolve(); }
    running = true;
    setS({ status: "syncing", err: "", signed: true });
    var b = base();
    return A().token().then(function () { return whoAmI(); }).then(function (m) {
      if (!m || !m.labId) throw new Error("no-member");
      setMe({ labId: m.labId, userId: m.userId, email: email(), name: m.name || "" });
      setS({ me: me() });
      applying = true;
      try { ensureLab(m); } catch (e) {}
      applying = false;
      if (b.lab !== m.labId) { b = { lab: m.labId, items: {}, last: 0 }; saveBase(b); }
      var since = Math.max(0, (b.last || 0) - SKEW);
      var L = localItems();
      var knownAtStart = Object.keys(b.items);
      return Promise.all([pullLab(), pullColl("samples", since), pullColl("photos", since), pullColl("notifs", since)])
        .then(function (res) {
          var changed = false, maxU = 0;
          res.forEach(function (list) {
            var r = mergeRemote(list, L, b);
            if (r.changed) changed = true;
            if (r.maxU > maxU) maxU = r.maxU;
          });
          if (maxU > (b.last || 0)) b.last = maxU;
          saveBase(b);
          /* the lab document carries the users, so the signed-in user is resolved again after it lands */
          applying = true;
          try { ensureLab(m); } catch (e) {}
          applying = false;
          if (changed) {
            applying = true;
            try { saveDB(); } catch (e) {}
            applying = false;
            refreshUI();
          }
          return reconcileMembers().then(function () {
            var L2 = localItems();
            return push(L2, b, knownAtStart);
          }).then(function (res) {
            setS({ status: "ok", last: Date.now(), err: "", pending: pendingCount(b, localItems()) });
            if (res.more) setTimeout(function () { cycle("more"); }, 1500);
            return res.n;
          });
        });
    }).catch(function (e) {
      var msg = String((e && e.message) || e);
      if (msg === "no-member") setS({ status: "error", err: "no-member" });
      else if (/fetch failed|Failed to fetch|network|load failed|no-internet|offline/i.test(msg)) setS({ status: "offline", err: "" });
      else setS({ status: "error", err: msg });
    }).then(function () {
      running = false;
      if (again) { again = false; setTimeout(function () { cycle("again"); }, 800); }
    });
  }
  function pendingCount(b, L) {
    var n = 0;
    Object.keys(L).forEach(function (k) { var e = b.items[k]; if (!e || e.h !== hsh(L[k].j)) n++; });
    return n;
  }
  function refreshUI() {
    try {
      var a = document.activeElement;
      var typing = a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName);
      var route = window.currentRoute ? currentRoute() : "";
      if (route === "new" || typing) { showBanner(); return; }
      applyChrome(); renderRoute();
    } catch (e) {}
  }
  function showBanner() {
    var el = document.getElementById("lssSyncBanner");
    if (el) return;
    el = document.createElement("div");
    el.id = "lssSyncBanner";
    el.setAttribute("data-cc-skip", "1");
    el.style.cssText = "position:fixed;inset-inline:12px;bottom:12px;z-index:9999;background:#1e3a5f;color:#fff;border-radius:12px;padding:10px 14px;font:700 13px Cairo,system-ui;display:flex;gap:10px;align-items:center;justify-content:space-between;direction:rtl;box-shadow:0 6px 20px rgba(0,0,0,.25)";
    el.innerHTML = '<span>وصلت تحديثات من جهاز تاني.</span><button type="button" style="background:#3b82f6;color:#fff;border:0;border-radius:8px;padding:6px 14px;font:700 13px Cairo,system-ui;cursor:pointer">تحديث الصفحة</button>';
    el.querySelector("button").onclick = function () { el.remove(); location.reload(); };
    document.body.appendChild(el);
  }

  /* ---------- badge in the header ---------- */
  function paintBadge() {
    var host = document.querySelector(".hdr .tools");
    if (!host) return;
    var el = document.getElementById("lssSyncBtn");
    if (!el) {
      el = document.createElement("button");
      el.id = "lssSyncBtn";
      el.className = "hbtn";
      el.setAttribute("data-cc-skip", "1");
      el.onclick = function () { if (window.go) go("account"); };
      host.appendChild(el);
    }
    var m = {
      ok: ["#15803d", "متزامن"], syncing: ["#2563eb", "بيزامن"], error: ["#b91c1c", "خطأ"],
      offline: ["#b45309", "غير متصل"], off: ["#64748b", "جهاز فقط"]
    }[ST.status] || ["#64748b", "—"];
    var lbl = m[1] + (ST.pending ? " (" + ST.pending + ")" : "");
    el.innerHTML = '<span style="display:inline-flex;align-items:center;gap:6px"><span style="width:8px;height:8px;border-radius:50%;background:' + m[0] + ';display:inline-block"></span><span class="lbl" style="font-size:12px">' + lbl + "</span></span>";
    el.title = "الحساب والمزامنة";
  }

  /* ---------- memberships: who belongs to this workspace ---------- */
  function reconcileMembers() {
    if (!window.can || !window.can("users") || !me()) return Promise.resolve();
    var q = {
      structuredQuery: {
        from: [{ collectionId: "sampleUsers" }],
        where: { fieldFilter: { field: { fieldPath: "labId" }, op: "EQUAL", value: { stringValue: me().labId } } },
        limit: 200
      }
    };
    return queryAt("", q).then(function (r) {
      if (r.status !== 200) return;
      var lab = LAB(), changed = false;
      (r.j || []).forEach(function (x) {
        var d = x && x.document;
        if (!d) return;
        var f = d.fields || {}, mail = decodeURIComponent(d.name.split("/").pop());
        var role = sv(f.role), uid = sv(f.userId), nm = sv(f.name);
        if (!role) return;
        var u = null;
        lab.users.forEach(function (y) { if ((uid && y.id === uid) || (y.email && String(y.email).toLowerCase() === mail)) u = y; });
        if (!u) {
          lab.users.push({ id: uid || ("g:" + mail), name: nm || mail, role: role, mat: "", active: true, email: mail });
          changed = true;
        } else {
          if (u.role !== role) { u.role = role; changed = true; }
          if (!u.email) { u.email = mail; changed = true; }
          if (!u.name && nm) { u.name = nm; changed = true; }
        }
      });
      if (changed) {
        applying = true; try { saveDB(); } catch (e) {} applying = false;
      }
    }).catch(function () {});
  }

  /* ---------- workspaces ---------- */
  var ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  function inviteCode() {
    var a = new Uint8Array(6), out = "";
    try { (window.crypto || window.msCrypto).getRandomValues(a); } catch (e) { for (var i = 0; i < 6; i++) a[i] = Math.floor(Math.random() * 256); }
    for (var j = 0; j < 6; j++) out += ALPHA[a[j] % ALPHA.length];
    return out;
  }
  /* a device that creates or joins a workspace keeps only the workspaces that hold samples */
  function dropEmptyLabs(keepId) {
    DB.labs = DB.labs.filter(function (l) {
      if (l.id === keepId) return true;
      return DB.samples.some(function (s) { return s.labId === l.id; });
    });
    if (!DB.labs.some(function (l) { return l.id === keepId; })) {
      var d = defaultLab(); d.id = keepId; DB.labs.push(d);
    }
    DB.activeLabId = keepId;
  }
  function createWorkspace(o) {
    var e = email();
    if (!e) return Promise.reject(new Error("not-signed-in"));
    o = o || {};
    var lab = defaultLab(o.nameAr || "", o.nameEn || "");
    if (o.prefix) lab.prefix = String(o.prefix).trim().toUpperCase();
    lab.users = [{ id: "g:" + e, name: o.nameAr || (A().name ? A().name() : e), role: "admin", mat: "", active: true, email: e }];
    lab.curUser = lab.users[0].id;
    DB.labs.push(lab);
    DB.activeLabId = lab.id;
    applying = true; try { saveDB(); } catch (x) {} applying = false;
    return api("PATCH", "sampleLabs/" + encodeURIComponent(lab.id), mask(["owner", "upd"]), {
      fields: { owner: { stringValue: e }, upd: { integerValue: String(Date.now()) } }
    }).then(function (r) {
      if (r.status !== 200) throw new Error("lab " + r.status);
      return writeMember(e, lab.id, "admin", lab.users[0].id, lab.users[0].name, "");
    }).then(function () {
      setMe({ labId: lab.id, userId: lab.users[0].id, email: e, role: "admin", name: lab.users[0].name });
      saveBase({ lab: lab.id, items: {}, last: 0 });
      dropEmptyLabs(lab.id);
      applying = true; try { saveDB(); } catch (x) {} applying = false;
      return cycle("create");
    });
  }
  function joinWithCode(codeIn) {
    var e = email();
    if (!e) return Promise.reject(new Error("not-signed-in"));
    var c = String(codeIn || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (c.length < 4) return Promise.reject(new Error("bad-code"));
    return api("GET", "sampleInvites/" + encodeURIComponent(c)).then(function (r) {
      if (r.status === 404) throw new Error("bad-code");
      if (r.status !== 200) throw new Error("code " + r.status);
      var f = (r.j && r.j.fields) || {};
      var labId = sv(f.labId), role = sv(f.role);
      if (!labId || !role) throw new Error("bad-code");
      var nm = A().name ? A().name() : "";
      return writeMember(e, labId, role, "g:" + e, nm, c).then(function () {
        setMe({ labId: labId, userId: "g:" + e, email: e, role: role, name: nm });
        saveBase({ lab: labId, items: {}, last: 0 });
        return cycle("join").then(function () {
          dropEmptyLabs(labId);
          applying = true; try { saveDB(); } catch (x) {} applying = false;
        });
      });
    });
  }
  function createInvite(role, label) {
    var m = me();
    if (!m) return Promise.reject(new Error("no-member"));
    var c = inviteCode();
    var exp = new Date(Date.now() + 7 * 86400000).toISOString();
    return api("PATCH", "sampleInvites/" + c, mask(["labId", "role", "label", "createdBy", "at", "exp"]), {
      fields: {
        labId: { stringValue: m.labId }, role: { stringValue: role },
        label: { stringValue: label || "" }, createdBy: { stringValue: email() },
        at: { integerValue: String(Date.now()) }, exp: { timestampValue: exp }
      }
    }).then(function (r) {
      if (r.status !== 200) throw new Error("invite " + r.status);
      return c;
    });
  }
  function listInvites() {
    var m = me();
    if (!m) return Promise.resolve([]);
    var q = {
      structuredQuery: {
        from: [{ collectionId: "sampleInvites" }],
        where: { fieldFilter: { field: { fieldPath: "labId" }, op: "EQUAL", value: { stringValue: m.labId } } },
        limit: 100
      }
    };
    return queryAt("", q).then(function (r) {
      if (r.status !== 200) return [];
      return (r.j || []).filter(function (x) { return x && x.document; }).map(function (x) {
        var f = x.document.fields || {};
        return {
          code: decodeURIComponent(x.document.name.split("/").pop()),
          role: sv(f.role), label: sv(f.label),
          exp: (f.exp && (f.exp.timestampValue || f.exp.stringValue)) || "",
          at: iv(f.at)
        };
      });
    });
  }
  function revokeInvite(c) {
    return api("DELETE", "sampleInvites/" + encodeURIComponent(c)).then(function (r) {
      return r.status === 200 || r.status === 404 ? "ok" : "fail";
    });
  }

  /* ---------- binding a device / creating a lab ---------- */
  function bindDevice() {
    var e = email();
    if (!e) return Promise.reject(new Error("not-signed-in"));
    var lab = LAB();
    var userId = lab.curUser;
    var name = (CURUSER().name || "");
    return api("PATCH", "sampleLabs/" + encodeURIComponent(lab.id), mask(["owner", "upd"]), {
      fields: { owner: { stringValue: e }, upd: { integerValue: String(Date.now()) } }
    }).then(function (r) {
      if (r.status !== 200) throw new Error("lab " + r.status);
      setMe({ labId: lab.id, userId: userId, email: e, name: name, role: (userById(userId) || {}).role || "admin" });
      return linkMember(e, userId, name, (userById(userId) || {}).role || "admin");
    }).then(function () {
      var u = null;
      lab.users.forEach(function (x) { if (x.id === userId) u = x; });
      if (u) u.email = e;
      applying = true; try { saveDB(); } catch (x) {}
      applying = false;
      saveBase({ lab: lab.id, items: {}, last: 0 });
      return cycle("bind");
    });
  }
  function afterReset() { saveBase({ lab: (me() || {}).labId || "", items: {}, last: 0 }); }

  /* ---------- auto ---------- */
  function touch() {
    if (!signedIn()) return;
    setS({ pending: ST.pending + 1 });
    clearTimeout(timer);
    timer = setTimeout(function () { cycle("edit"); }, 4000);
  }
  function boot() {
    paintBadge();
    /* coming back from the Google redirect: finish the sign-in before anything else */
    if (A().finishRedirect) {
      A().finishRedirect().then(function (r) { if (r && r.email) location.reload(); }).catch(function () {});
    }
    if (!signedIn()) { setS({ status: "off", signed: false }); return; }
    setTimeout(function () { cycle("load"); }, 1200);
    setInterval(function () { if (!document.hidden && signedIn()) cycle("poll"); }, POLL);
    document.addEventListener("visibilitychange", function () { if (!document.hidden && signedIn()) cycle("visible"); });
    if (window.addEventListener) window.addEventListener("online", function () { cycle("online"); });
  }

  window.LSSSync = {
    state: state, on: on, cycle: function () { return cycle("manual"); },
    afterLoad: afterLoad, locked: locked, touch: touch,
    linkMember: linkMember, removeMember: removeMember, bindDevice: bindDevice, afterReset: afterReset,
    createWorkspace: createWorkspace, joinWithCode: joinWithCode,
    createInvite: createInvite, listInvites: listInvites, revokeInvite: revokeInvite,
    whoAmI: whoAmI, me: me, email: email, conflicts: conflicts, clearConf: clearConf,
    _items: localItems, _apply: applyOne, _hsh: hsh, paintBadge: paintBadge
  };
  /* every local change marks the device dirty and schedules a push */
  if (window.saveDB && !window.__lssSaveWrapped) {
    var _save = window.saveDB;
    window.saveDB = function () {
      _save.apply(null, arguments);
      if (!applying) touch();
    };
    window.__lssSaveWrapped = true;
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
