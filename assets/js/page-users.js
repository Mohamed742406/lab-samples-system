/* ============================================================
   page-users.js — users, roles and permissions (phase 1.1)
   ============================================================ */
PAGES.users = {
  render: function (view) {
    if (!can("users")) { toast(t("new.noPerm"), "err"); go("home"); return; }

    var lab = LAB();
    var users = lab.users;

    var html = "";
    html += '<div class="phead"><div class="h"><h1>' + esc(t("users.title")) + "</h1><p>" + esc(t("users.sub")) + "</p></div>" +
      '<div class="acts"><button class="btn" id="uAdd">' + IC.plus + esc(t("users.add")) + "</button></div></div>";

    html += '<div class="note blue" style="margin-bottom:12px">' + IC.warn + "<span>" + esc(t("users.localNote")) + "</span></div>";

    /* ---- users table ---- */
    html += '<div class="card pad0"><div class="card-h" style="padding:13px 16px 10px;margin-bottom:0">' +
      '<div class="ic">' + IC.users + "</div><h2>" + esc(t("users.list")) + "</h2>" +
      '<div class="r"><span class="chip n">' + esc(t("users.count", { n: num(users.length) })) + "</span></div></div>" +
      '<div class="tw"><table class="tbl resp"><thead><tr>' +
      "<th>" + esc(t("users.name")) + "</th><th>" + esc(t("users.role")) + "</th>" +
      "<th>" + esc(t("users.mat")) + "</th><th>" + esc(t("users.samples")) + "</th>" +
      "<th>" + esc(t("users.status")) + "</th><th class=\"acts\">" + esc(t("c.actions")) + "</th></tr></thead><tbody>";

    users.forEach(function (u) {
      var cnt = mySamples().filter(function (s) { return s.by === u.id; }).length;
      html += "<tr>" +
        '<td data-h="' + esc(t("users.name")) + '"><b>' + esc(u.name || roleName(u.role)) + "</b>" +
        (u.id === lab.curUser ? ' <span class="chip n">' + esc(t("users.self")) + "</span>" : "") + "</td>" +
        '<td data-h="' + esc(t("users.role")) + '"><span class="chip ' + (u.role === "admin" ? "b" : u.role === "lab" ? "g" : "o") + '">' + esc(roleName(u.role)) + "</span></td>" +
        '<td data-h="' + esc(t("users.mat")) + '">' + esc(u.role === "site" ? (u.mat ? matName(u.mat) : t("role.matAny")) : "—") + "</td>" +
        '<td data-h="' + esc(t("users.samples")) + '"><span class="num">' + num(cnt) + "</span></td>" +
        '<td data-h="' + esc(t("users.status")) + '">' + (u.active === false
          ? '<span class="chip o">' + esc(t("users.inactive")) + "</span>"
          : '<span class="chip g">' + esc(t("users.active")) + "</span>") + "</td>" +
        '<td class="acts" data-h="' + esc(t("c.actions")) + '">' +
        '<button class="btn sm ghost" data-edit="' + esc(u.id) + '">' + esc(t("users.edit")) + "</button> " +
        (users.length > 1 ? '<button class="btn sm ghost" data-del="' + esc(u.id) + '">' + IC.trash + "</button>" : "") +
        "</td></tr>";
    });
    html += "</tbody></table></div></div>";

    /* ---- permission matrix ---- */
    var rows = [
      { k: "create", l: t("perm.create") },
      { k: "recvOffice", l: t("perm.recvOffice") },
      { k: "recvLab", l: t("perm.recvLab") },
      { k: "viewAll", l: t("perm.viewAll") },
      { k: "own", l: t("perm.own") },
      { k: "print", l: t("perm.print") },
      { k: "del", l: t("perm.del") },
      { k: "io", l: t("perm.io") },
      { k: "settings", l: t("perm.settings") },
      { k: "users", l: t("perm.users") }
    ];
    var roles = ["gm", "admin", "quality", "officer", "site", "lab"];
    html += '<div class="card pad0"><div class="card-h" style="padding:13px 16px 10px;margin-bottom:0">' +
      '<div class="ic">' + IC.gear + "</div><h2>" + esc(t("users.perms")) + "</h2></div>" +
      '<div class="tw"><table class="tbl resp"><thead><tr><th>' + esc(t("users.permCol")) + "</th>" +
      roles.map(function (r) { return "<th>" + esc(roleName(r)) + "</th>"; }).join("") + "</tr></thead><tbody>";
    rows.forEach(function (row) {
      html += "<tr><td data-h=\"" + esc(t("users.permCol")) + "\">" + esc(row.l) + "</td>";
      roles.forEach(function (r) {
        var ok;
        if (row.k === "own") ok = !ROLE_PERMS[r].viewAll;
        else ok = !!ROLE_PERMS[r][row.k];
        html += '<td data-h="' + esc(roleName(r)) + '"><span class="pm ' + (ok ? "yes" : "no") + '">' + (ok ? IC.check : IC.x) + "</span></td>";
      });
      html += "</tr>";
    });
    html += "</tbody></table></div></div>";

    view.innerHTML = html;

    $("#uAdd", view).onclick = function () { userForm(null); };
    $$("[data-edit]", view).forEach(function (b) { b.onclick = function () { userForm(b.getAttribute("data-edit")); }; });
    $$("[data-del]", view).forEach(function (b) {
      b.onclick = function () {
        var u = userById(b.getAttribute("data-del"));
        if (!u) return;
        confirmDlg(t("users.delT"), esc(t("users.delConfirm", { name: u.name || roleName(u.role) })), t("c.delete"), function () {
          var lab2 = LAB();
          if (u.email && window.LSSSync && window.LSSAuth && LSSAuth.signedIn()) LSSSync.removeMember(u.email);
          lab2.users = lab2.users.filter(function (x) { return x.id !== u.id; });
          if (lab2.curUser === u.id) lab2.curUser = lab2.users[0].id;
          saveDB();
          toast(t("users.deleted"));
          applyChrome();
          renderRoute();
        });
      };
    });
  }
};

/* ---------- add / edit a user ---------- */
function userForm(id) {
  var lab = LAB();
  var u = id ? userById(id) : null;
  var isNew = !u;
  if (!u) u = { id: "", name: "", role: "site", mat: "C", active: true };

  var roleOpts = ["gm", "admin", "quality", "officer", "site", "lab"].map(function (r) {
    return '<option value="' + r + '"' + (u.role === r ? " selected" : "") + ">" + esc(roleName(r)) + "</option>";
  }).join("");
  var matOpts = ["C", "S", "A"].map(function (m) {
    return '<option value="' + m + '"' + (u.mat === m ? " selected" : "") + ">" + esc(matName(m)) + "</option>";
  }).join("");

  openModal({
    title: isNew ? t("users.add") : t("users.edit"),
    body:
      '<div class="f" id="ufName"><label>' + esc(t("users.name")) + ' <span class="req">*</span></label>' +
      '<input type="text" id="ufNamei" value="' + esc(u.name) + '" placeholder="' + esc(t("users.namePh")) + '" autocomplete="off"></div>' +
      '<div class="f" style="margin-top:11px"><label>' + esc(t("acc.email")) + '</label>' +
      '<input type="text" id="ufEmail" value="' + esc(u.email || "") + '" dir="ltr" autocomplete="off" placeholder="name@gmail.com">' +
      '<span class="hint">' + esc(t("acc.usersHint")) + "</span></div>" +
      '<div class="grid c2" style="margin-top:11px">' +
      '<div class="f"><label>' + esc(t("users.role")) + '</label><select id="ufRole">' + roleOpts + "</select></div>" +
      '<div class="f" id="ufMat"><label>' + esc(t("users.mat")) + '</label><select id="ufMatS">' + matOpts + "</select></div>" +
      "</div>" +
      '<label class="swrow" style="margin-top:12px"><input type="checkbox" id="ufActive"' + (u.active === false ? "" : " checked") + ">" +
      "<span>" + esc(t("users.activeLong")) + "</span></label>" +
      '<div class="note" style="margin-top:12px">' + esc(t("users.matHint")) + "</div>",
    footer: [
      { label: t("c.cancel"), cls: "ghost", onClick: closeModal },
      {
        label: t("c.save"), icon: IC.check, onClick: function () {
          var name = $("#ufNamei").value.trim();
          var role = $("#ufRole").value;
          if (!name) { $("#ufName").classList.add("err"); toast(t("users.nameErr"), "err"); return; }
          var mail = String($("#ufEmail").value || "").trim().toLowerCase();
          if (mail && !/^\S+@\S+\.\S+$/.test(mail)) { toast(t("acc.emailErr"), "err"); return; }
          var lab2 = LAB(), uid2 = "";
          if (isNew) {
            uid2 = "u" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
            lab2.users.push({ id: uid2, name: name, role: role, mat: role === "site" ? $("#ufMatS").value : "", active: $("#ufActive").checked, email: mail });
          } else {
            lab2.users.forEach(function (x) {
              if (x.id === u.id) { x.name = name; x.role = role; x.mat = role === "site" ? $("#ufMatS").value : ""; x.active = $("#ufActive").checked; x.email = mail; uid2 = x.id; }
            });
          }
          saveDB();
          /* the email is the Google account that enters with this role */
          if (mail && window.LSSSync && window.LSSAuth && LSSAuth.signedIn()) {
            LSSSync.linkMember(mail, uid2, name, role).then(function () { toast(t("acc.linkOk")); }, function () {});
          }
          closeModal();
          toast(t("users.saved"));
          applyChrome();
          renderRoute();
        }
      }
    ],
    after: function (box) {
      var roleSel = $("#ufRole", box), matBox = $("#ufMat", box);
      function sync() { matBox.style.display = roleSel.value === "site" ? "" : "none"; }
      roleSel.onchange = sync;
      sync();
    }
  });
}

/* ---------- switch the current user (device-level preview) ---------- */
function openUserSwitch() {
  var lab = LAB();
  var cur = CURUSER();
  var body = '<div class="note blue" style="margin-bottom:12px">' + IC.warn + "<span>" + esc(t("user.switchNote")) + "</span></div>" +
    '<div class="uList">' + lab.users.map(function (u) {
      return '<button class="uItem' + (u.id === cur.id ? " on" : "") + '" data-pick="' + esc(u.id) + '">' +
        '<span class="uAv">' + esc(initials(u.name || roleName(u.role))) + "</span>" +
        '<span class="uTx"><b>' + esc(u.name || roleName(u.role)) + "</b><small>" + esc(roleName(u.role)) +
        (u.role === "site" && u.mat ? " · " + esc(matName(u.mat)) : "") + "</small></span>" +
        (u.id === cur.id ? '<span class="uOn">' + IC.check + "</span>" : "") +
        "</button>";
    }).join("") + "</div>";
  openModal({
    title: t("user.switch"),
    body: body,
    footer: can("users")
      ? [{ label: t("nav.users"), cls: "ghost", icon: IC.users, onClick: function () { closeModal(); go("users"); } }]
      : [{ label: t("c.close"), cls: "ghost", onClick: closeModal }]
  });
  $$("[data-pick]").forEach(function (b) {
    b.onclick = function () {
      setCurUser(b.getAttribute("data-pick"));
      closeModal();
      toast(t("user.switched", { name: (CURUSER().name || roleName(CURUSER().role)) }));
    };
  });
}

function initials(name) {
  var parts = String(name || "").trim().split(/\s+/);
  if (!parts.length || !parts[0]) return "?";
  var a = parts[0].charAt(0);
  var b = parts.length > 1 ? parts[1].charAt(0) : "";
  return (a + b).toUpperCase();
}
