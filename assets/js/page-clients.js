/* ============================================================
   page-clients.js — clients register + quick add
   ============================================================ */
PAGES.clients = {
  render: function (view) {
    if (!can("viewAll")) { toast(t("new.noPerm"), "err"); go("home"); return; }
    var list = clientList();
    var canEdit = can("users");

    var html = "";
    html += '<div class="phead"><div class="h"><h1>' + esc(t("cl.title")) + "</h1><p>" + esc(t("cl.sub")) + "</p></div>" +
      '<div class="acts">' + (canEdit ? '<button class="btn" id="clAdd">' + IC.plus + esc(t("cl.add")) + "</button>" : "") + "</div></div>";

    html += '<div class="card pad0"><div class="card-h" style="padding:13px 16px 10px;margin-bottom:0">' +
      '<div class="ic">' + IC.users + "</div><h2>" + esc(t("cl.list")) + "</h2>" +
      '<div class="r"><span class="chip n">' + esc(t("cl.count", { n: num(list.length) })) + "</span></div></div>";

    if (!list.length) {
      html += '<div class="empty-state">' + IC.users + "<b>" + esc(t("cl.empty")) + "</b></div></div>";
      view.innerHTML = html;
      if (canEdit) $("#clAdd", view).onclick = function () { clientForm(null); };
      return;
    }
    html += '<div class="tw"><table class="tbl resp"><thead><tr>' +
      "<th>" + esc(t("cl.name")) + "</th><th>" + esc(t("cl.contact")) + "</th>" +
      "<th>" + esc(t("cl.samples")) + "</th>" + (canEdit ? "<th class=\"acts\">" + esc(t("c.actions")) + "</th>" : "") +
      "</tr></thead><tbody>";
    list.forEach(function (c) {
      var n = mySamples().filter(function (s) { return (s.client || "").trim() === c.name; }).length;
      html += "<tr>" +
        '<td data-h="' + esc(t("cl.name")) + '"><b>' + esc(c.name) + "</b></td>" +
        '<td data-h="' + esc(t("cl.contact")) + '">' + esc(c.contact || "-") + "</td>" +
        '<td data-h="' + esc(t("cl.samples")) + '"><span class="num">' + num(n) + "</span></td>" +
        (canEdit ? '<td class="acts" data-h="' + esc(t("c.actions")) + '">' +
          '<button class="btn sm ghost" data-edit="' + esc(c.id) + '">' + esc(t("users.edit")) + "</button> " +
          '<button class="btn sm ghost" data-del="' + esc(c.id) + '">' + IC.trash + "</button></td>" : "") +
        "</tr>";
    });
    html += "</tbody></table></div></div>";
    view.innerHTML = html;

    if (canEdit) {
      $("#clAdd", view).onclick = function () { clientForm(null); };
      $$("[data-edit]", view).forEach(function (b) { b.onclick = function () { clientForm(b.getAttribute("data-edit")); }; });
      $$("[data-del]", view).forEach(function (b) {
        b.onclick = function () {
          var id = b.getAttribute("data-del");
          var c = clientList().filter(function (x) { return x.id === id; })[0];
          if (!c) return;
          confirmDlg(t("cl.delT"), esc(t("cl.delConfirm", { name: c.name })), t("c.delete"), function () {
            LAB().clients = clientList().filter(function (x) { return x.id !== id; });
            saveDB();
            toast(t("cl.deleted"));
            renderRoute();
          });
        };
      });
    }
  }
};

function clientForm(id) {
  var c = id ? clientList().filter(function (x) { return x.id === id; })[0] : null;
  var isNew = !c;
  if (!c) c = { id: "", name: "", contact: "" };
  openModal({
    title: isNew ? t("cl.add") : t("users.edit"),
    body:
      '<div class="f" id="clF"><label>' + esc(t("cl.name")) + ' <span class="req">*</span></label>' +
      '<input type="text" id="clName" value="' + esc(c.name) + '" placeholder="' + esc(t("cl.namePh")) + '" autocomplete="off"></div>' +
      '<div class="f" style="margin-top:11px"><label>' + esc(t("cl.contact")) + '</label>' +
      '<input type="text" id="clContact" value="' + esc(c.contact || "") + '" placeholder="' + esc(t("cl.contactPh")) + '" autocomplete="off"></div>',
    footer: [
      { label: t("c.cancel"), cls: "ghost", onClick: closeModal },
      {
        label: t("c.save"), icon: IC.check, onClick: function () {
          var name = $("#clName").value.trim();
          if (!name) { $("#clF").classList.add("err"); toast(t("cl.nameErr"), "err"); return; }
          var lab = LAB();
          if (isNew) lab.clients.push({ id: "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: name, contact: $("#clContact").value.trim() });
          else lab.clients.forEach(function (x) { if (x.id === c.id) { x.name = name; x.contact = $("#clContact").value.trim(); } });
          saveDB(); closeModal(); toast(t("cl.saved")); renderRoute();
        }
      }
    ],
    after: function () { var i = $("#clName"); if (i) i.focus(); }
  });
}

/* quick add from the sample form: returns the chosen name to the caller */
function quickAddClient(cb) {
  openModal({
    title: t("cl.quickAdd"),
    body: '<div class="f" id="qaF"><label>' + esc(t("cl.name")) + ' <span class="req">*</span></label>' +
      '<input type="text" id="qaName" autocomplete="off" placeholder="' + esc(t("cl.namePh")) + '"></div>',
    footer: [
      { label: t("c.cancel"), cls: "ghost", onClick: closeModal },
      {
        label: t("c.save"), icon: IC.check, onClick: function () {
          var name = $("#qaName").value.trim();
          if (!name) { $("#qaF").classList.add("err"); toast(t("cl.nameErr"), "err"); return; }
          var lab = LAB();
          var exists = lab.clients.filter(function (x) { return x.name.trim() === name; })[0];
          if (!exists) { exists = { id: "c" + Date.now().toString(36), name: name, contact: "" }; lab.clients.push(exists); }
          saveDB(); closeModal(); cb(name);
        }
      }
    ],
    after: function () { var i = $("#qaName"); if (i) i.focus(); }
  });
}

/* ---------- test catalog editor (settings) ---------- */
function mountTestCatalog(view) {
  var mats = [{ c: "C", l: t("new.concrete") }, { c: "S", l: t("new.soil") }, { c: "A", l: t("new.asphalt") }];
  var card = document.createElement("div");
  card.className = "card";
  card.id = "testCatCard";
  card.innerHTML = '<div class="card-h"><div class="ic">' + IC.flask + "</div><h2>" + esc(t("set.tests")) + "</h2></div>" +
    '<div class="muted" style="margin-bottom:12px">' + esc(t("set.testsHint")) + "</div>" +
    mats.map(function (m) {
      return '<div class="tcat" data-cat="' + m.c + '"><div class="tcat-h">' + esc(m.l) + "</div>" +
        '<div class="tst-w" data-list="' + m.c + '"></div>' +
        '<div class="row" style="gap:6px;margin-top:8px">' +
        '<input type="text" class="tcat-in" data-in="' + m.c + '" placeholder="' + esc(t("set.testPh")) + '">' +
        '<button type="button" class="btn sm ghost" data-add="' + m.c + '">' + IC.plus + "</button></div></div>";
    }).join("");
  view.appendChild(card);

  function draw() {
    mats.forEach(function (m) {
      var box = card.querySelector('[data-list="' + m.c + '"]');
      var list = testList(m.c);
      box.innerHTML = list.length ? list.map(function (x) {
        return '<span class="chip n tst-chip">' + esc(testLabel(x)) +
          ' <button type="button" class="tst-x" data-del="' + m.c + ":" + esc(x.id) + '">' + IC.x + "</button></span>";
      }).join("") : '<span class="muted">' + esc(t("new.testsEmpty")) + "</span>";
    });
    card.querySelectorAll("[data-del]").forEach(function (b) {
      b.onclick = function () {
        var p2 = b.getAttribute("data-del").split(":");
        var mat = p2[0], id = p2[1];
        LAB().tests[mat] = testList(mat).filter(function (x) { return x.id !== id; });
        saveDB(); draw(); toast(t("set.saved"));
      };
    });
  }
  card.querySelectorAll("[data-add]").forEach(function (b) {
    b.onclick = function () {
      var mat = b.getAttribute("data-add");
      var inp = card.querySelector('[data-in="' + mat + '"]');
      var v = inp.value.trim();
      if (!v) { inp.focus(); return; }
      testList(mat).push({ id: newTestId(), ar: v, en: v });
      saveDB(); inp.value = ""; draw(); toast(t("set.saved"));
    };
  });
  draw();
}
