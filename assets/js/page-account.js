/* ============================================================
   page-account.js — workspace, account, members and invite codes
   ============================================================ */
var LSS_RULES = [
  "    // ===== نظام إدارة العينات (Lab samples system) =====",
  "    function smSigned() { return request.auth != null && request.auth.token.email != null; }",
  "    function smEmail() { return request.auth.token.email.lower(); }",
  "    function smMe() { return /databases/$(database)/documents/sampleUsers/$(smEmail()); }",
  "    function smIsMember() { return smSigned() && exists(smMe()); }",
  "    function smLabOf() { return get(smMe()).data.labId; }",
  "    function smMember(lab) { return smIsMember() && smLabOf() == lab; }",
  "    function smInv(c) { return /databases/$(database)/documents/sampleInvites/$(c); }",
  "    function smInvOk(c, lab, role) {",
  "      return c is string && c.size() > 3 && exists(smInv(c))",
  "        && get(smInv(c)).data.labId == lab && get(smInv(c)).data.role == role",
  "        && get(smInv(c)).data.exp > request.time;",
  "    }",
  "",
  "    match /sampleUsers/{email} {",
  "      allow get: if smSigned() && smEmail() == email;",
  "      allow list: if smIsMember() && resource.data.labId == smLabOf();",
  "      allow create, update: if smSigned() && (",
  "        (smIsMember() && smLabOf() == request.resource.data.labId)",
  "        || (email == smEmail() && smInvOk(request.resource.data.invite, request.resource.data.labId, request.resource.data.role))",
  "        || (email == smEmail() && request.resource.data.role == 'admin'",
  "            && get(/databases/$(database)/documents/sampleLabs/$(request.resource.data.labId)).data.owner == smEmail())",
  "      );",
  "      allow delete: if smIsMember() && resource.data.labId == smLabOf() && email != smEmail();",
  "    }",
  "",
  "    match /sampleInvites/{code} {",
  "      allow get: if smSigned();",
  "      allow list: if smIsMember() && resource.data.labId == smLabOf();",
  "      allow create: if smIsMember() && request.resource.data.labId == smLabOf();",
  "      allow update, delete: if smIsMember() && resource.data.labId == smLabOf();",
  "    }",
  "",
  "    match /sampleLabs/{labId} {",
  "      allow get: if smMember(labId);",
  "      allow list: if false;",
  "      allow create: if smSigned() && request.resource.data.owner == smEmail();",
  "      allow update: if smMember(labId) && !request.resource.data.diff(resource.data).affectedKeys().hasAny(['owner']);",
  "      allow delete: if false;",
  "    }",
  "",
  "    match /sampleLabs/{labId}/samples/{id} {",
  "      allow read, write: if smMember(labId);",
  "    }",
  "    match /sampleLabs/{labId}/photos/{id} {",
  "      allow read, write: if smMember(labId);",
  "    }",
  "    match /sampleLabs/{labId}/notifs/{id} {",
  "      allow read, write: if smMember(labId);",
  "    }"
].join("\n");

var WS_ROLES = ["site", "officer", "lab", "quality", "gm", "admin"];

PAGES.account = {
  render: function (view) {
    var S = (window.LSSSync ? LSSSync.state() : { status: "off" });
    var signed = !!(window.LSSAuth && LSSAuth.signedIn());
    var configured = !!(window.LSSAuth && LSSAuth.configured);
    var html = "";

    html += '<div class="phead"><div class="h"><h1>' + esc(t("acc.title")) + "</h1><p>" + esc(t("acc.sub")) + "</p></div>" +
      '<div class="acts">' +
      (signed ? '<button class="btn sm ghost" id="acNow">' + IC.reset + esc(t("acc.syncNow")) + "</button>" : "") +
      '<button class="btn sm ghost" id="acRef">' + IC.search + esc(t("acc.refresh")) + "</button>" +
      "</div></div>";

    if (!configured) {
      html += '<div class="note amber">' + IC.warn + "<span>" + esc(t("acc.notConfigured")) + "</span></div>";
      view.innerHTML = html;
      return;
    }

    if (!signed) {
      html += '<div class="card"><div class="card-h"><div class="ic">' + IC.lock + "</div><h2>" + esc(t("acc.notSigned")) + "</h2></div>" +
        '<div style="font-size:13px;line-height:1.95;margin-bottom:14px">' + esc(t("acc.why")) + "</div>" +
        '<button class="btn" id="acIn">' + IC.user + esc(t("acc.signIn")) + "</button>" +
        '<div class="hint muted" style="margin-top:8px">' + esc(t("acc.noInternet")) + "</div></div>";
      html += rulesCard();
      view.innerHTML = html;
      wire(view);
      return;
    }

    var me = (window.LSSSync && LSSSync.me()) || null;
    var joined = me && me.labId && S.err !== "no-member";

    if (!joined) {
      html += workspaceChooser(S);
      html += rulesCard();
      view.innerHTML = html;
      wire(view);
      return;
    }

    /* ---- inside a workspace ---- */
    var lab = LAB();
    var u = CURUSER();
    var stTxt = {
      ok: ["g", "متزامن"], syncing: ["b", "بيزامن"], error: ["r", "خطأ"],
      offline: ["o", "غير متصل"], off: ["n", "جهاز فقط"]
    }[S.status] || ["n", "—"];

    html += '<div class="card"><div class="card-h"><div class="ic">' + IC.labs + "</div><h2>" + esc(t("ws.space")) + " · " + esc(labName(lab) || t("lab.unnamed")) + "</h2>" +
      '<div class="r"><span class="chip ' + stTxt[0] + '">' + esc(stTxt[1]) + "</span></div></div>" +
      '<div class="tw"><table class="tbl"><tbody>' +
      row(t("acc.signedAs"), '<bdi dir="ltr">' + esc(LSSAuth.email()) + "</bdi>") +
      row(t("acc.role"), esc(roleName(u.role)) + (u.name ? " · " + esc(u.name) : "")) +
      row(t("acc.members"), num(lab.users.length)) +
      row(t("acc.last"), S.last ? new Date(S.last).toLocaleString("en-GB") : "—") +
      row(t("acc.pending"), num(S.pending || 0)) +
      "</tbody></table></div>" +
      (S.err && S.err !== "no-member" ? '<div class="note amber" style="margin-top:12px">' + IC.warn + "<span>" + esc(errText(S.err)) + "</span></div>" : "") +
      '<div class="row" style="gap:8px;margin-top:14px;flex-wrap:wrap">' +
      '<button class="btn sm" id="acNow2">' + IC.reset + esc(t("acc.syncNow")) + "</button>" +
      '<button class="btn sm ghost" id="acOut">' + IC.x + esc(t("acc.signOut")) + "</button></div></div>";

    html += membersCard(lab);
    if (can("users")) html += invitesCard();
    html += rulesCard();

    view.innerHTML = html;
    wire(view);
    if (can("users")) wireInvites(view);
  }
};

/* ---------- the three ways into a workspace ---------- */
function workspaceChooser(S) {
  var local = (typeof DB !== "undefined" && DB.samples) ? DB.samples.length : 0;
  var h = '<div class="note amber">' + IC.warn + "<span>" + esc(t("acc.noMember")) + " — " + esc(t("acc.noMemberHint")) + "</span></div>";

  h += '<div class="card"><div class="card-h"><div class="ic">' + IC.plus + "</div><h2>" + esc(t("ws.newTitle")) + "</h2></div>" +
    '<div class="hint muted" style="margin-bottom:11px">' + esc(t("ws.newHint")) + "</div>" +
    '<div class="grid c2">' +
    '<div class="f"><label>' + esc(t("set.nameAr")) + '</label><input type="text" id="wsAr" placeholder="مثال: مختبر ..."></div>' +
    '<div class="f"><label>' + esc(t("set.nameEn")) + '</label><input type="text" id="wsEn" placeholder="e.g. ... Laboratory" dir="ltr"></div>' +
    "</div>" +
    '<div class="f" style="margin-top:11px;max-width:220px"><label>' + esc(t("ws.prefix")) + '</label>' +
    '<input type="text" id="wsPfx" maxlength="6" dir="ltr" placeholder="ST"><span class="hint">' + esc(t("ws.prefixHint")) + "</span></div>" +
    '<button class="btn" id="wsCreate" style="margin-top:12px">' + IC.check + esc(t("ws.create")) + "</button></div>";

  h += '<div class="card"><div class="card-h"><div class="ic">' + IC.users + "</div><h2>" + esc(t("ws.joinTitle")) + "</h2></div>" +
    '<div class="hint muted" style="margin-bottom:11px">' + esc(t("ws.joinHint")) + "</div>" +
    '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:flex-end">' +
    '<div class="f" style="max-width:220px;flex:1 1 180px"><label>' + esc(t("ws.code")) + '</label>' +
    '<input type="text" id="wsCode" dir="ltr" maxlength="12" placeholder="ABC123" style="text-transform:uppercase;letter-spacing:2px;font-weight:800"></div>' +
    '<button class="btn" id="wsJoin">' + IC.check + esc(t("ws.join")) + "</button></div></div>";

  if (local > 0) {
    h += '<div class="card"><div class="card-h"><div class="ic">' + IC.sample + "</div><h2>" + esc(t("ws.useDevice")) + "</h2></div>" +
      '<div class="hint muted" style="margin-bottom:11px">' + esc(t("ws.useDeviceHint", { n: num(local) })) + "</div>" +
      '<button class="btn sm ghost" id="acBind">' + IC.check + esc(t("acc.bind")) + "</button></div>";
  }
  return h;
}

/* ---------- members ---------- */
function membersCard(lab) {
  return '<div class="card pad0"><div class="card-h" style="padding:13px 16px 10px;margin-bottom:0"><div class="ic">' + IC.users + "</div><h2>" + esc(t("acc.users")) + "</h2></div>" +
    '<div style="padding:0 16px 10px"><div class="hint muted">' + esc(t("acc.usersHint")) + "</div></div>" +
    '<div class="tw"><table class="tbl resp"><thead><tr><th>' + esc(t("users.name")) + "</th><th>" + esc(t("users.role")) + "</th><th>" + esc(t("acc.email")) + "</th></tr></thead><tbody>" +
    lab.users.map(function (x) {
      return "<tr>" +
        '<td data-h="' + esc(t("users.name")) + '"><b>' + esc(x.name || roleName(x.role)) + "</b></td>" +
        '<td data-h="' + esc(t("users.role")) + '"><span class="chip n">' + esc(roleName(x.role)) + "</span></td>" +
        '<td data-h="' + esc(t("acc.email")) + '"><span class="ltr">' + (x.email ? esc(x.email) : '<span class="chip o">' + esc(t("acc.notLinked")) + "</span>") + "</span></td>" +
        "</tr>";
    }).join("") + "</tbody></table></div>" +
    '<div class="hint muted" style="padding:10px 16px 14px">' + esc(t("acc.ownerOnly")) + "</div></div>";
}

/* ---------- invite codes ---------- */
function invitesCard() {
  return '<div class="card"><div class="card-h"><div class="ic">' + IC.qr + "</div><h2>" + esc(t("ws.invites")) + "</h2></div>" +
    '<div class="hint muted" style="margin-bottom:11px">' + esc(t("ws.inviteHint")) + "</div>" +
    '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:flex-end">' +
    '<div class="f" style="min-width:150px"><label>' + esc(t("ws.inviteRole")) + '</label><select id="ivRole">' +
    WS_ROLES.map(function (r) { return '<option value="' + r + '">' + esc(roleName(r)) + "</option>"; }).join("") +
    "</select></div>" +
    '<div class="f" style="flex:1 1 160px"><label>' + esc(t("ws.inviteLabel")) + '</label><input type="text" id="ivLabel" placeholder="' + esc(t("ws.inviteLabelPh")) + '"></div>' +
    '<button class="btn" id="ivNew">' + IC.plus + esc(t("ws.inviteCreate")) + "</button></div>" +
    '<div id="ivList" style="margin-top:12px"><div class="muted">' + esc(t("ws.loading")) + "</div></div></div>";
}

/* ---------- small helpers ---------- */
function row(k, v) {
  return '<tr><th style="width:38%">' + esc(k) + "</th><td>" + v + "</td></tr>";
}
function errText(e) {
  if (e === "no-member") return t("acc.errNoMember");
  if (e === "bad-code") return t("ws.badCode");
  if (e === "denied" || /denied|403/.test(e)) return t("acc.errDenied");
  if (/session|not-signed-in|expired/.test(e)) return t("acc.errSession");
  if (/fetch failed|Failed to fetch|network|offline/i.test(e)) return t("acc.offline");
  return e;
}
function rulesCard() {
  return '<div class="card"><div class="card-h"><div class="ic">' + IC.lock + "</div><h2>" + esc(t("acc.rules")) + "</h2></div>" +
    '<div style="font-size:13px;line-height:1.95;margin-bottom:10px">' + esc(t("acc.rulesHint")) + "</div>" +
    '<div class="hint muted" style="margin-bottom:10px">' + esc(t("acc.steps")) + "</div>" +
    '<button class="btn sm ghost" id="acCopy">' + IC.down + esc(t("acc.copy")) + "</button>" +
    '<pre dir="ltr" style="direction:ltr;text-align:left;margin-top:10px;max-height:230px;overflow:auto;background:var(--soft);border:1px solid var(--line2);border-radius:10px;padding:10px;font:11px/1.55 ui-monospace,Menlo,Consolas,monospace;white-space:pre">' + esc(LSS_RULES) + "</pre></div>";
}
function copyText(txt, ok) {
  if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(txt).then(ok, function () {});
  var ta = document.createElement("textarea");
  ta.value = txt; document.body.appendChild(ta); ta.select();
  try { document.execCommand("copy"); ok(); } catch (e) {}
  ta.remove();
}

function wire(view) {
  var $id = function (i) { return document.getElementById(i); };
  if ($id("acIn")) $id("acIn").onclick = function () {
    var b = $id("acIn"); b.disabled = true;
    LSSAuth.signInGoogle().then(function (r) {
      if (r && r.email) location.reload(); else b.disabled = false;
    }).catch(function (e) { b.disabled = false; toast(String((e && e.message) || e), "err"); });
  };
  if ($id("acOut")) $id("acOut").onclick = function () {
    confirmDlg(t("acc.signOut"), esc(t("acc.signOut")) + "؟", t("acc.signOut"), function () {
      LSSAuth.signOut();
      try { localStorage.removeItem("lss_me"); localStorage.removeItem("lss_sync_base"); } catch (e) {}
      location.reload();
    });
  };
  var now = function () { LSSSync.cycle().then(function () { setTimeout(function () { renderRoute(); }, 700); }); };
  if ($id("acNow")) $id("acNow").onclick = now;
  if ($id("acNow2")) $id("acNow2").onclick = now;
  if ($id("acRef")) $id("acRef").onclick = function () { location.reload(); };
  if ($id("acBind")) $id("acBind").onclick = function () {
    var b = $id("acBind"); b.disabled = true;
    LSSSync.bindDevice().then(function () { toast(t("acc.bindDone")); setTimeout(function () { location.reload(); }, 700); })
      .catch(function (e) { b.disabled = false; toast(errText(String((e && e.message) || e)), "err"); });
  };
  if ($id("acCopy")) $id("acCopy").onclick = function () { copyText(LSS_RULES, function () { toast(t("acc.copied")); }); };

  /* create a workspace */
  if ($id("wsCreate")) $id("wsCreate").onclick = function () {
    var ar = String($id("wsAr").value || "").trim();
    var en = String($id("wsEn").value || "").trim();
    var pfx = String($id("wsPfx").value || "").trim();
    if (!ar && !en) { toast(t("ws.nameErr"), "err"); return; }
    var b = $id("wsCreate"); b.disabled = true;
    LSSSync.createWorkspace({ nameAr: ar, nameEn: en, prefix: pfx }).then(function () {
      toast(t("ws.created"));
      setTimeout(function () { location.reload(); }, 800);
    }).catch(function (e) { b.disabled = false; toast(errText(String((e && e.message) || e)), "err"); });
  };
  /* join with a code */
  if ($id("wsJoin")) $id("wsJoin").onclick = function () {
    var c = String($id("wsCode").value || "").trim();
    if (c.length < 4) { toast(t("ws.badCode"), "err"); return; }
    var b = $id("wsJoin"); b.disabled = true;
    LSSSync.joinWithCode(c).then(function () { toast(t("ws.joined")); setTimeout(function () { location.reload(); }, 800); })
      .catch(function (e) { b.disabled = false; toast(errText(String((e && e.message) || e)), "err"); });
  };
}

function wireInvites(view) {
  var $id = function (i) { return document.getElementById(i); };
  function draw() {
    var box = $id("ivList");
    if (!box) return;
    LSSSync.listInvites().then(function (list) {
      if (!list.length) { box.innerHTML = '<div class="muted">' + esc(t("ws.noInvites")) + "</div>"; return; }
      box.innerHTML = '<div class="tw"><table class="tbl"><thead><tr><th>' + esc(t("ws.code")) + "</th><th>" + esc(t("ws.inviteRole")) +
        "</th><th>" + esc(t("ws.inviteLabel")) + "</th><th>" + esc(t("ws.inviteExp")) + "</th><th></th></tr></thead><tbody>" +
        list.map(function (x) {
          return '<tr><td><b class="ltr" style="letter-spacing:1.5px">' + esc(x.code) + "</b></td>" +
            "<td>" + esc(roleName(x.role)) + "</td>" +
            "<td>" + esc(x.label || "—") + "</td>" +
            '<td><span class="ltr">' + esc(String(x.exp || "").slice(0, 10)) + "</span></td>" +
            '<td><button class="btn sm ghost" data-copy="' + esc(x.code) + '">' + esc(t("acc.copy")) + "</button> " +
            '<button class="btn sm ghost" data-rev="' + esc(x.code) + '">' + IC.trash + "</button></td></tr>";
        }).join("") + "</tbody></table></div>";
      box.querySelectorAll("[data-copy]").forEach(function (b) {
        b.onclick = function () { copyText(b.getAttribute("data-copy"), function () { toast(t("acc.copied")); }); };
      });
      box.querySelectorAll("[data-rev]").forEach(function (b) {
        b.onclick = function () {
          LSSSync.revokeInvite(b.getAttribute("data-rev")).then(function () { toast(t("ws.revoked")); draw(); });
        };
      });
    });
  }
  if ($id("ivNew")) $id("ivNew").onclick = function () {
    var b = $id("ivNew"); b.disabled = true;
    LSSSync.createInvite($id("ivRole").value, String($id("ivLabel").value || "").trim()).then(function (c) {
      b.disabled = false;
      $id("ivLabel").value = "";
      toast(t("ws.inviteCreated", { c: c }));
      draw();
    }).catch(function (e) { b.disabled = false; toast(errText(String((e && e.message) || e)), "err"); });
  };
  draw();
}
