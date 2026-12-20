/* ============================================================
   page-home.js
   ============================================================ */
/* English tagline under the lab name; never repeats the lab title or the app name */
function coverSub(labTitle) {
  if (!labTitle) return t("home.coverEn");
  if (LANG === "en") return t("home.coverEn");
  return t("app.title") + " — Sample Management System";
}

PAGES.home = {
  render: function (view) {
    var all = visibleSamples();
    var today = todayISO();
    var ym = today.slice(0, 7);
    var cToday = all.filter(function (x) { return x.date === today; }).length;
    var cMonth = all.filter(function (x) { return String(x.date).slice(0, 7) === ym; }).length;
    var projects = {};
    all.forEach(function (x) { if (x.project) projects[x.project.trim().toLowerCase()] = 1; });
    var byType = { C: 0, S: 0, A: 0 };
    all.forEach(function (x) { if (byType[x.mat] !== undefined) byType[x.mat]++; });
    var latest = sortSamples(all).slice(0, 6);

    var labTitle = labName(LAB());

    var html = "";

    /* cover */
    html += '<section class="cover">' +
      '<div class="cvr-t">' + esc(labTitle || t("home.coverTitle")) + "</div>" +
      '<div class="cvr-e">' + esc(coverSub(labTitle)) + "</div>" +
      '<div class="cvr-s">' + esc(t("home.coverSub")) + "</div>" +
      '<div class="cvr-chips"><span>' + esc(t("home.chip1")) + "</span><span>" + esc(t("home.chip2")) +
      "</span><span>" + esc(t("home.chip3")) + "</span><span>" + esc(t("home.chip4")) + "</span></div>" +
      "</section>";

    /* stats */
    html += '<div class="stats">' +
      statCard(IC.cal, num(cToday), t("home.kpiToday")) +
      statCard(IC.chart, num(cMonth), t("home.kpiMonth")) +
      statCard(IC.sample, num(all.length), t("home.kpiTotal")) +
      statCard(IC.users, num(Object.keys(projects).length), t("home.kpiProjects")) +
      "</div>";

    /* what is waiting for this role right now */
    var pend = (can("recvOffice") ? pendingOffice().length : 0) + (can("recvLab") ? pendingLab().length : 0);
    if (pend) {
      html += '<button class="pend-bar" data-go="custody">' + IC.swap +
        "<span>" + esc(t("home.pending", { n: num(pend) })) + "</span>" +
        '<span class="pend-go">' + esc(t("nav.custody")) + "</span></button>";
    }

    /* account strip: the work is on this device only until someone signs in */
    if (window.LSSAuth && LSSAuth.configured) {
      var S = window.LSSSync ? LSSSync.state() : { status: "off" };
      if (!LSSAuth.signedIn()) {
        html += stripCard(IC.lock, t("acc.deviceOnly"), t("acc.stripSub"), t("acc.signInShort"));
      } else if (S.err === "no-member") {
        html += stripCard(IC.warn, t("acc.noMember"), t("acc.noMemberHint"), t("nav.account"));
      }
    }

    /* quick actions */
    html += '<div class="grid c3" style="margin-bottom:14px">' +
      (can("create") ? quickCard("new", IC.plus, t("home.q1t"), t("home.q1s")) : "") +
      quickCard("register", IC.list, can("viewAll") ? t("home.q2t") : t("reg.mine"), can("viewAll") ? t("home.q2s") : t("reg.mineSub")) +
      (can("settings") ? quickCard("settings", IC.gear, t("home.q3t"), t("home.q3s")) : "") +
      "</div>";

    /* latest samples */
    html += '<div class="card">' +
      '<div class="card-h"><div class="ic">' + IC.list + "</div><h2>" + esc(t("home.last")) + "</h2>" +
      '<div class="r"><button class="btn sm ghost" id="hPrint">' + IC.print + esc(t("c.print")) + "</button>" +
      '<button class="btn sm ghost" data-go="register">' + IC.list + esc(t("home.openAll")) + "</button></div></div>";
    if (!latest.length) {
      html += '<div class="empty-state">' + IC.sample +
        "<b>" + esc(t("home.emptyTitle")) + "</b><p>" + esc(t("home.emptyText")) + "</p>" +
        (can("create") ? '<button class="btn" data-go="new">' + IC.plus + esc(t("home.emptyBtn")) + "</button>" : "") + "</div>";
    } else {
      html += '<div class="tw"><table class="tbl resp"><thead><tr>' +
        "<th>" + esc(t("reg.colNo")) + "</th><th>" + esc(t("reg.colType")) + "</th>" +
        "<th>" + esc(t("reg.colDate")) + "</th><th>" + esc(t("reg.colProject")) + "</th>" +
        "<th>" + esc(t("reg.colSampler")) + "</th><th class=\"acts\">" + esc(t("c.actions")) + "</th></tr></thead><tbody>";
      latest.forEach(function (x) {
        html += "<tr>" +
          '<td data-h="' + esc(t("reg.colNo")) + '"><span class="num">' + esc(x.no) + "</span>" +
          (x.demo ? ' <span class="badge-demo">' + esc(t("c.demoBadge")) + "</span>" : "") + "</td>" +
          '<td data-h="' + esc(t("reg.colType")) + '"><span class="chip ' + matChipClass(x.mat) + '">' + esc(matName(x.mat)) + "</span></td>" +
          '<td data-h="' + esc(t("reg.colDate")) + '">' + esc(x.date) + "</td>" +
          '<td data-h="' + esc(t("reg.colProject")) + '">' + esc(x.project || "-") + "</td>" +
          '<td data-h="' + esc(t("reg.colSampler")) + '">' + esc(x.sampler || "-") + "</td>" +
          '<td class="acts" data-h="' + esc(t("c.actions")) + '"><button class="btn sm ghost" data-view="' + x.id + '">' + IC.eye + esc(t("reg.view")) + "</button></td>" +
          "</tr>";
      });
      html += "</tbody></table></div>";
    }
    html += "</div>";

    /* by type */
    if (all.length) {
      html += '<div class="card"><div class="card-h"><div class="ic">' + IC.chart + "</div><h2>" + esc(t("home.byType")) + "</h2></div>" +
        '<div class="grid c3">' + ["C", "S", "A"].map(function (m) {
          var pct = all.length ? Math.round(byType[m] * 100 / all.length) : 0;
          return '<div style="border:1px solid var(--line);border-radius:12px;padding:11px 12px">' +
            '<div class="row" style="justify-content:space-between"><span class="chip ' + matChipClass(m) + '">' + esc(matName(m)) + "</span>" +
            '<b style="font-size:16px">' + num(byType[m]) + "</b></div>" +
            '<div style="height:7px;border-radius:9px;background:var(--soft);margin-top:9px;overflow:hidden">' +
            '<div style="height:100%;width:' + pct + "%;background:var(--acc)\"></div></div>" +
            '<div class="muted" style="margin-top:5px">' + num(pct) + "%</div></div>";
        }).join("") + "</div></div>";
    }

    view.innerHTML = html;

    $$("[data-go]", view).forEach(function (b) { b.onclick = function () { go(b.getAttribute("data-go")); }; });
    var hp = $("#hPrint", view);
    if (hp) hp.onclick = function () {
      if (!visibleSamples().length) { toast(t("reg.empty"), "err"); return; }
      printRegister(sortSamples(DB.samples));
    };
    $$("[data-view]", view).forEach(function (b) {
      b.onclick = function () { if (PAGES.register && PAGES.register.openCard) PAGES.register.openCard(b.getAttribute("data-view")); };
    });
  }
};

/* one calm strip on the home page: the app works alone until a Google account is linked */
function stripCard(icon, title, sub, btn) {
  return '<div class="card" style="display:flex;gap:11px;align-items:center;border:1px solid var(--acc);background:var(--accSoft);margin-bottom:14px;padding:11px 13px">' +
    '<span style="width:32px;height:32px;border-radius:9px;background:var(--card);display:grid;place-items:center;flex:0 0 auto;color:var(--acc2)">' +
    '<span style="display:block;width:16px;height:16px">' + icon + "</span></span>" +
    '<span style="min-width:0;flex:1 1 auto"><b style="display:block;font-size:13px;color:var(--txt)">' + esc(title) + "</b>" +
    '<span style="display:block;font-size:11.5px;color:var(--mut);line-height:1.7;margin-top:2px">' + esc(sub) + "</span></span>" +
    '<button class="btn sm" data-go="account" style="flex:0 0 auto;white-space:nowrap">' + esc(btn) + "</button></div>";
}

function statCard(icon, n, label) {
  return '<div class="stat"><div class="ic">' + icon + '</div><div><div class="n">' + n + '</div><div class="t">' + esc(label) + "</div></div></div>";
}
function quickCard(route, icon, title, sub) {
  return '<button class="card" data-go="' + route + '" style="text-align:start;cursor:pointer;margin:0;display:flex;gap:11px;align-items:flex-start;border:1px solid var(--line)">' +
    '<span class="ic" style="width:34px;height:34px;border-radius:10px;background:var(--accSoft);display:grid;place-items:center;flex:0 0 auto">' +
    '<span style="display:block;width:17px;height:17px;color:var(--acc2)">' + icon + "</span></span>" +
    '<span style="min-width:0"><b style="display:block;font-size:13.5px;color:var(--txt)">' + esc(title) + "</b>" +
    '<span style="display:block;font-size:11.5px;color:var(--mut);line-height:1.75;margin-top:2px">' + esc(sub) + "</span></span></button>";
}
