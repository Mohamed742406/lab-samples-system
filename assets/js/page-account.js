/* ============================================================
   page-account.js — account, shared database and user emails
   ============================================================ */
var LSS_RULES = [
  "    // ===== نظام إدارة العينات (Lab samples system) =====",
  "    function smSigned() { return request.auth != null && request.auth.token.email != null; }",
  "    function smEmail() { return request.auth.token.email.lower(); }",
  "    function smMe() { return /databases/$(database)/documents/sampleUsers/$(smEmail()); }",
  "    function smIsMember() { return smSigned() && exists(smMe()); }",
  "    function smLabOf() { return get(smMe()).data.labId; }",
  "    function smMember(lab) { return smIsMember() && smLabOf() == lab; }",
  "",
  "    match /sampleUsers/{email} {",
  "      allow get: if smSigned() && smEmail() == email;",
  "      allow list: if smIsMember() && resource.data.labId == smLabOf();",
  "      allow create, update: if smSigned() && (",
  "        (smIsMember() && smLabOf() == request.resource.data.labId)",
  "        || (email == smEmail() && get(/databases/$(database)/documents/sampleLabs/$(request.resource.data.labId)).data.owner == smEmail())",
  "      );",
  "      allow delete: if smIsMember() && resource.data.labId == smLabOf() && email != smEmail();",
  "    }",
  "",
  "    match /sampleLabs/{labId} {",
  "      allow get: if smMember(labId);",
  "      allow list: if false;",
  "      allow create: if smSigned() && request.resource.data.owner == smEmail();",
  "      allow update: if smMember(labId) && resource.data.owner == request.resource.data.owner;",
  "      allow delete: if false;",
  "    }",
  "",
  "    match /sampleLabs/{labId}/{sub=**} {",
  "      allow read, write: if smMember(labId);",
  "    }"
].join("\n");

PAGES.account = {
  render: function (view) {
    var S = (window.LSSSync ? LSSSync.state() : { status: "off" });
    var signed = !!(window.LSSAuth && LSSAuth.signedIn());
    var configured = !!(window.LSSAuth && LSSAuth.configured);
    var mail = signed ? LSSAuth.email() : "";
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

    /* ---- signed in ---- */
    var me = (window.LSSSync && LSSSync.me()) || null;
    var lab = LAB();
    var u = CURUSER();
    var stTxt = {
      ok: ["g", "متزامن"], syncing: ["b", "بيزامن"], error: ["r", "خطأ"],
      offline: ["o", "غير متصل"], off: ["n", "جهاز فقط"]
    }[S.status] || ["n", "—"];

    html += '<div class="card"><div class="card-h"><div class="ic">' + IC.user + "</div><h2>" + esc(t("acc.signedAs")) + "</h2>" +
      '<div class="r"><span class="chip ' + stTxt[0] + '">' + esc(stTxt[1]) + "</span></div></div>" +
      '<div class="tw"><table class="tbl"><tbody>' +
      row(t("acc.signedAs"), '<bdi dir="ltr">' + esc(mail) + "</bdi>") +
      row(t("acc.lab"), esc(labName(lab) || "—")) +
      row(t("acc.role"), esc(roleName(u.role)) + (u.name ? " · " + esc(u.name) : "")) +
      row(t("acc.last"), S.last ? new Date(S.last).toLocaleString("en-GB") : "—") +
      row(t("acc.pending"), num(S.pending || 0)) +
      "</tbody></table></div>" +
      (S.err === "no-member" ? '<div class="note amber" style="margin-top:12px">' + IC.warn + "<span>" + esc(t("acc.noMemberHint")) + "</span></div>" +
        '<button class="btn" id="acBind" style="margin-top:10px">' + IC.check + esc(t("acc.bind")) + "</button>" +
        '<div class="hint muted" style="margin-top:8px">' + esc(t("acc.bindHint")) + "</div>"
        : (S.err ? '<div class="note amber" style="margin-top:12px">' + IC.warn + "<span>" + esc(errText(S.err)) + "</span></div>" : "")) +
      '<div class="row" style="gap:8px;margin-top:14px;flex-wrap:wrap">' +
      '<button class="btn sm" id="acNow2">' + IC.reset + esc(t("acc.syncNow")) + "</button>" +
      '<button class="btn sm ghost" id="acOut">' + IC.x + esc(t("acc.signOut")) + "</button></div></div>";

    /* ---- users and their accounts ---- */
    if (can("users")) {
      html += '<div class="card pad0"><div class="card-h" style="padding:13px 16px 10px;margin-bottom:0"><div class="ic">' + IC.users + "</div><h2>" + esc(t("acc.users")) + "</h2></div>" +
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

    html += rulesCard();
    view.innerHTML = html;
    wire(view);
  }
};

function row(k, v) {
  return '<tr><th style="width:38%">' + esc(k) + "</th><td>" + v + "</td></tr>";
}
function errText(e) {
  if (e === "no-member") return t("acc.errNoMember");
  if (e === "denied" || /denied|403/.test(e)) return t("acc.errDenied");
  if (/session|not-signed-in|expired/.test(e)) return t("acc.errSession");
  if (/Failed to fetch|network|offline/i.test(e)) return t("acc.offline");
  return e;
}
function rulesCard() {
  return '<div class="card"><div class="card-h"><div class="ic">' + IC.lock + "</div><h2>" + esc(t("acc.rules")) + "</h2></div>" +
    '<div style="font-size:13px;line-height:1.95;margin-bottom:10px">' + esc(t("acc.rulesHint")) + "</div>" +
    '<div class="hint muted" style="margin-bottom:10px">' + esc(t("acc.steps")) + "</div>" +
    '<button class="btn sm ghost" id="acCopy">' + IC.down + esc(t("acc.copy")) + "</button>" +
    '<pre dir="ltr" style="direction:ltr;text-align:left;margin-top:10px;max-height:230px;overflow:auto;background:var(--soft);border:1px solid var(--line2);border-radius:10px;padding:10px;font:11px/1.55 ui-monospace,Menlo,Consolas,monospace;white-space:pre">' + esc(LSS_RULES) + "</pre></div>";
}
function wire(view) {
  var $id = function (i) { return document.getElementById(i); };
  if ($id("acIn")) $id("acIn").onclick = function () {
    var b = $id("acIn");
    b.disabled = true;
    LSSAuth.signInGoogle().then(function (r) {
      if (r && r.email) { location.reload(); }
      else { b.disabled = false; }
    }).catch(function (e) { b.disabled = false; toast(String((e && e.message) || e), "err"); });
  };
  if ($id("acOut")) $id("acOut").onclick = function () {
    confirmDlg(t("acc.signOut"), esc(t("acc.signOut")) + "؟", t("acc.signOut"), function () {
      LSSAuth.signOut();
      try { localStorage.removeItem("lss_me"); localStorage.removeItem("lss_sync_base"); } catch (e) {}
      location.reload();
    });
  };
  var now = function () { LSSSync.cycle().then(function () { setTimeout(function () { renderRoute(); }, 600); }); };
  if ($id("acNow")) $id("acNow").onclick = now;
  if ($id("acNow2")) $id("acNow2").onclick = now;
  if ($id("acRef")) $id("acRef").onclick = function () { location.reload(); };
  if ($id("acBind")) $id("acBind").onclick = function () {
    var b = $id("acBind");
    b.disabled = true;
    LSSSync.bindDevice().then(function () {
      toast(t("acc.bindDone"));
      setTimeout(function () { location.reload(); }, 700);
    }).catch(function (e) { b.disabled = false; toast(errText(String((e && e.message) || e)), "err"); });
  };
  if ($id("acCopy")) $id("acCopy").onclick = function () {
    var ok = function () { toast(t("acc.copied")); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(LSS_RULES).then(ok, function () {});
    else {
      var ta = document.createElement("textarea");
      ta.value = LSS_RULES; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); ok(); } catch (e) {}
      ta.remove();
    }
  };
}
