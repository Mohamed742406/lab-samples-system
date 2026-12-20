/* ============================================================
   auth.js — Google sign-in for the samples system
   Firebase Auth over REST (refresh token kept, never a password).
   The compat SDK is loaded on demand only to open the Google window;
   after that everything runs on the refresh token, so the app keeps
   working offline until the token has to be renewed.
   ============================================================ */
(function () {
  if (window.LSSAuth) return;
  var FB = window.LSS_FB || {};
  var C = {
    apiKey: FB.apiKey || "",
    projectId: FB.projectId || "",
    tok: "https://securetoken.googleapis.com",
    auth: "https://identitytoolkit.googleapis.com",
    sdk: "https://www.gstatic.com/firebasejs/10.12.2/"
  };
  C.configured = !!(C.apiKey && C.projectId);
  var K = "lss_auth", _tok = null;

  function get() { try { return JSON.parse(localStorage.getItem(K) || "null"); } catch (e) { return null; } }
  function put(v) {
    try { if (v === null) localStorage.removeItem(K); else localStorage.setItem(K, JSON.stringify(v)); } catch (e) {}
  }
  function email() { var a = get(); return String((a && a.e) || "").toLowerCase(); }
  function signedIn() { var a = get(); return !!(a && a.rt); }
  function saveAuth(a) {
    var prev = get() || {};
    put({
      rt: a.refreshToken || a.refresh_token || "",
      e: String(a.email || prev.e || "").toLowerCase(),
      n: a.name !== undefined ? String(a.name || "") : (prev.n || "")
    });
    _tok = null;
  }
  function name() { var a = get(); return String((a && a.n) || ""); }
  function token() {
    if (_tok && _tok.exp > Date.now() + 60000) return Promise.resolve(_tok.t);
    var a = get();
    if (!a || !a.rt) return Promise.reject(new Error("not-signed-in"));
    return fetch(C.tok + "/v1/token?key=" + C.apiKey, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: "grant_type=refresh_token&refresh_token=" + encodeURIComponent(a.rt)
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.id_token) throw new Error("session-expired");
      if (j.refresh_token) saveAuth({ refreshToken: j.refresh_token, email: email() });
      _tok = { t: j.id_token, exp: Date.now() + (parseInt(j.expires_in, 10) || 3600) * 1000 };
      return _tok.t;
    });
  }
  function loadJs(u) {
    return new Promise(function (ok, no) {
      var x = document.createElement("script");
      x.src = u;
      x.onload = ok;
      x.onerror = function () { no(new Error("no-internet")); };
      document.head.appendChild(x);
    });
  }
  function sdk() {
    if (window.firebase && window.firebase.auth) return Promise.resolve();
    return loadJs(C.sdk + "firebase-app-compat.js").then(function () {
      return loadJs(C.sdk + "firebase-auth-compat.js");
    });
  }
  function signInGoogle() {
    if (!C.configured) return Promise.reject(new Error("not-configured"));
    return sdk().then(function () {
      if (!window.firebase.apps.length) {
        window.firebase.initializeApp({ apiKey: C.apiKey, authDomain: C.projectId + ".firebaseapp.com", projectId: C.projectId });
      }
      var p = new window.firebase.auth.GoogleAuthProvider();
      p.setCustomParameters({ prompt: "select_account" });
      return window.firebase.auth().signInWithPopup(p).catch(function (e) {
        /* popup blocked (phones): fall back to the redirect flow */
        if (e && /popup|blocked|cancelled/i.test(String(e.code || e.message))) {
          try { localStorage.setItem("lss_g_redir", "1"); } catch (x) {}
          return window.firebase.auth().signInWithRedirect(p);
        }
        throw e;
      });
    }).then(function (res) {
      if (!res || !res.user) return null; /* redirect started */
      saveAuth({ refreshToken: res.user.refreshToken, email: res.user.email, name: res.user.displayName || "" });
      return { email: String(res.user.email || "").toLowerCase(), name: res.user.displayName || "" };
    });
  }
  /* coming back from the Google redirect */
  function finishRedirect() {
    if (!signedIn() && !localStorage.getItem("lss_g_redir")) return Promise.resolve(null);
    if (!localStorage.getItem("lss_g_redir")) return Promise.resolve(null);
    return sdk().then(function () {
      if (!window.firebase.apps.length) {
        window.firebase.initializeApp({ apiKey: C.apiKey, authDomain: C.projectId + ".firebaseapp.com", projectId: C.projectId });
      }
      return window.firebase.auth().getRedirectResult();
    }).then(function (r) {
      try { localStorage.removeItem("lss_g_redir"); } catch (e) {}
      if (r && r.user) { saveAuth({ refreshToken: r.user.refreshToken, email: r.user.email, name: r.user.displayName || "" }); return { email: String(r.user.email || "").toLowerCase(), name: r.user.displayName || "" }; }
      return null;
    }).catch(function () { try { localStorage.removeItem("lss_g_redir"); } catch (e) {} return null; });
  }
  function signOut() {
    put(null);
    _tok = null;
    try { if (window.firebase && window.firebase.auth) window.firebase.auth().signOut(); } catch (e) {}
  }
  window.LSSAuth = {
    cfg: C, configured: C.configured, email: email, name: name, signedIn: signedIn, token: token,
    signInGoogle: signInGoogle, signOut: signOut, finishRedirect: finishRedirect
  };
})();
