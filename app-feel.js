/* Kipkoech Ngetich: app-like website layer (no install needed)
   - Smart loader: full splash on the first visit of a session, slim top bar afterwards
   - Pay Me buttons
   - Mobile app bar, tap feedback, keyboard-aware behaviour
   Include ONCE per page, high in <head>, WITHOUT defer:
   <script src="/app-feel.js"></script>                                     */
(function () {
  "use strict";
  var d = document, root = d.documentElement;
  var isPay = /\/pay(\.html)?\/?$/.test(location.pathname);
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var WA = "https://wa.me/254714502501?text=Hello%20Kipkoech,%20I%20found%20you%20through%20Ngetich.com%20and%20would%20like%20to%20request%20a%20service.";

  /* ---- clean up the earlier installable-app version, if it was ever uploaded ---- */
  try {
    if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
      navigator.serviceWorker.getRegistrations().then(function (rs) { rs.forEach(function (r) { r.unregister(); }); }).catch(function () {});
    }
    if (window.caches) caches.keys().then(function (ks) { ks.forEach(function (k) { if (/^kn-v/.test(k)) caches.delete(k); }); }).catch(function () {});
  } catch (e) {}

  /* ---- styles ---- */
  var css = [
    "html.kn-lock{overflow:hidden}",
    /* splash */
    "#kn-splash{position:fixed;inset:0;z-index:99999;background:linear-gradient(135deg,#0B1F3A,#12305A);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:env(safe-area-inset-top) 24px env(safe-area-inset-bottom);transition:opacity .45s ease,visibility 0s .45s}",
    "#kn-splash.out{opacity:0;visibility:hidden}",
    ".kn-mark{width:76px;height:76px;border-radius:16px;background:#0B1F3A;border:1px solid rgba(255,255,255,.16);border-bottom:4px solid #C09A4B;color:#E6C98A;display:grid;place-items:center;font:800 1.6rem Manrope,system-ui,sans-serif;animation:knp 1.6s ease-in-out infinite}",
    "@keyframes knp{50%{transform:scale(1.06)}}",
    ".kn-name{color:#fff;font:700 1.1rem Manrope,system-ui,sans-serif}",
    ".kn-sub{color:#94A3B8;font:500 .78rem Inter,system-ui,sans-serif;margin-top:-10px}",
    ".kn-track{width:min(220px,60vw);height:4px;border-radius:4px;background:rgba(255,255,255,.15);overflow:hidden}",
    ".kn-fill{height:100%;width:0;border-radius:4px;background:linear-gradient(90deg,#C09A4B,#E6C98A)}",
    ".kn-step{color:#E6C98A;font:600 .72rem Inter,system-ui,sans-serif;font-variant-numeric:tabular-nums;min-height:1em}",
    /* slim top bar */
    "#kn-bar{position:fixed;top:0;left:0;height:3px;width:0;z-index:99998;opacity:0;background:linear-gradient(90deg,#C09A4B,#E6C98A);box-shadow:0 0 8px rgba(192,154,75,.6);pointer-events:none}",
    "body.kn-leaving{opacity:.75;transition:opacity .25s;pointer-events:none}",
    /* pay buttons + app feel */
    ".kn-pay-nav{background:var(--gold,#C09A4B);color:#1B1405!important;padding:8px 14px;border-radius:8px;font-weight:700}",
    ".kn-pay-nav:hover{background:#D4AE5F}",
    ".kn-ico{width:16px;height:16px;flex-shrink:0}",
    "a,button,summary,input,select,textarea{touch-action:manipulation}",
    ".kn-tabs{display:none}",
    "@media(max-width:950px){",
    " html{-webkit-tap-highlight-color:transparent}",
    " body{overscroll-behavior-y:contain;padding-bottom:calc(68px + env(safe-area-inset-bottom))}",
    " .btn,.kn-tabs,.nav,summary,.chip,.strip-item,.platform-chip,.query-chip{-webkit-user-select:none;user-select:none}",
    " .btn,.strip-item,.service-card,.price-card,.project,.it-card,.chip,.pay{transition:transform .12s ease,background .2s,box-shadow .2s}",
    " .btn:active,.strip-item:active,.service-card:active,.price-card:active,.project:active,.it-card:active,.chip:active,.pay:active{transform:scale(.97)}",
    " .nav-links .kn-pay-nav{text-align:center;margin-top:12px;padding:14px;border-bottom:none}",
    " .whatsapp,.pay-float{display:none!important}",
    " #topBtn{bottom:calc(80px + env(safe-area-inset-bottom))!important;right:14px!important}",
    " .kn-tabs{display:grid;grid-template-columns:repeat(5,1fr);position:fixed;left:0;right:0;bottom:0;z-index:1500;background:rgba(255,255,255,.97);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);border-top:1px solid #E2E8F0;padding-bottom:env(safe-area-inset-bottom);box-shadow:0 -6px 24px rgba(11,31,58,.08);transition:transform .2s}",
    " .kn-tabs.kn-away{transform:translateY(110%)}",
    " .kn-tabs a{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:62px;font:600 .66rem Inter,system-ui,sans-serif;color:#64748B;text-decoration:none}",
    " .kn-tabs a:active{background:#F1F5F9}",
    " .kn-tabs svg{width:22px;height:22px}",
    " .kn-tabs a.on{color:#0B1F3A}",
    " .kn-tabs a.on svg{stroke:#1E4FD8}",
    " .kn-tabs .kn-tab-pay{color:#0B1F3A}",
    " .kn-fab{display:grid;place-items:center;width:46px;height:46px;margin-top:-22px;border-radius:50%;background:#C09A4B;border:4px solid #fff;box-shadow:0 6px 16px rgba(11,31,58,.25)}",
    " .kn-tabs .kn-tab-pay svg{stroke:#1B1405}",
    "}"
  ].join("\n");
  var st = d.createElement("style"); st.textContent = css; d.head.appendChild(st);

  /* ---- smart loader ---- */
  var first = true;
  try { first = !sessionStorage.getItem("kn_seen"); sessionStorage.setItem("kn_seen", "1"); } catch (e) {}

  var splash = null, fill = null, step = null, bar = d.createElement("div");
  bar.id = "kn-bar"; root.appendChild(bar);

  if (first) {
    splash = d.createElement("div");
    splash.id = "kn-splash"; splash.setAttribute("role", "status"); splash.setAttribute("aria-label", "Loading");
    splash.innerHTML = '<div class="kn-mark">KN</div><div class="kn-name">Kipkoech Ngetich</div><div class="kn-sub">Digital &amp; Business Solutions</div>' +
      '<div class="kn-track"><div class="kn-fill"></div></div><div class="kn-step">Starting…</div>';
    root.appendChild(splash);
    root.classList.add("kn-lock");
    fill = splash.querySelector(".kn-fill"); step = splash.querySelector(".kn-step");
  }

  var shown = 0, target = 8, label = "Starting", finished = false, t0 = Date.now(), raf = 0;
  function set(v, text) { if (finished) return; if (v > target) { target = v; if (text) label = text; } }
  function paint() {
    shown += (target - shown) * (reduce ? 1 : 0.14);
    if (target < 90) target = Math.min(90, target + 0.15);   // slow creep so it never looks frozen
    var w = shown.toFixed(1) + "%";
    if (fill) { fill.style.width = w; step.textContent = label + " " + Math.round(shown) + "%"; }
    else { bar.style.opacity = 1; bar.style.width = w; }
    if (!finished || shown < 99.5) raf = requestAnimationFrame(paint);
  }
  raf = requestAnimationFrame(paint);

  function finish() {
    if (finished) return;
    finished = true; target = 100; label = "Ready";
    var wait = first && !reduce ? Math.max(0, 750 - (Date.now() - t0)) : 0;   // splash shows at least a moment
    setTimeout(function () {
      if (splash) { splash.classList.add("out"); root.classList.remove("kn-lock"); setTimeout(function () { splash.remove(); }, 600); }
      setTimeout(function () { bar.style.opacity = 0; }, 250);
    }, wait + 150);
  }
  setTimeout(finish, 4500);                                   // failsafe: never block the page

  d.addEventListener("DOMContentLoaded", function () { set(45, "Loading content"); });
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { set(72, "Loading fonts"); }).catch(function () {});
  if (d.readyState === "complete") { finish(); } else { addEventListener("load", function () { set(95, "Almost ready"); finish(); }); }

  /* page transitions: slim bar when moving to another page on this site */
  d.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === "_blank" || a.hasAttribute("download")) return;
    var u; try { u = new URL(a.href, location.href); } catch (x) { return; }
    if (u.origin !== location.origin || (u.pathname === location.pathname && u.search === location.search)) return;
    go();
  });
  d.addEventListener("submit", function (e) { if (!e.defaultPrevented) go(); });
  function go() {
    bar.style.transition = "width 8s cubic-bezier(.1,.7,.1,1)"; bar.style.opacity = 1; bar.style.width = "0%";
    requestAnimationFrame(function () { requestAnimationFrame(function () { bar.style.width = "80%"; }); });
    if (d.body) d.body.classList.add("kn-leaving");
  }
  addEventListener("pageshow", function (e) {           // back button / bfcache restore
    if (e.persisted) { bar.style.opacity = 0; bar.style.width = "0%"; if (d.body) d.body.classList.remove("kn-leaving"); }
  });

  /* ---- everything below needs the page body ---- */
  function build() {
    var card = '<svg class="kn-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2.5"/><path d="M2 10h20M6 15h4"/></svg>';
    function add(sel, html, where) { var el = d.querySelector(sel); if (el) el.insertAdjacentHTML(where, html); }

    /* Pay Me buttons */
    if (!isPay && !d.querySelector('a[href$="pay.html"]')) {   // skip if Pay Me buttons were already added by hand
      add("#navLinks .nav-button", '<a href="pay.html" class="kn-pay-nav">Pay Me</a>', "beforebegin");
      add(".hero-buttons", '<a href="pay.html" class="btn btn-outline">' + card + 'Pay Me</a>', "beforeend");
      add(".cta-buttons", '<a href="pay.html" class="btn btn-outline" style="background:transparent;color:#fff;border-color:rgba(255,255,255,.4)">' + card + 'Pay Me</a>', "beforeend");
      add(".contact-buttons", '<a href="pay.html" class="btn btn-cv">' + card + 'Pay Me</a>', "beforeend");
      add(".footer-links", '<a href="pay.html">Pay Me</a>', "beforeend");
    }

    /* mobile app bar */
    var home = isPay ? "/" : "#", svc = (isPay ? "/" : "") + "#services", con = (isPay ? "/" : "") + "#contact";
    var ic = function (p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; };
    var tabs = d.createElement("nav");
    tabs.className = "kn-tabs"; tabs.setAttribute("aria-label", "App navigation");
    tabs.innerHTML =
      '<a href="' + home + '" data-t="home">' + ic('<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>') + 'Home</a>' +
      '<a href="' + svc + '" data-t="services">' + ic('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>') + 'Services</a>' +
      '<a href="/pay.html" class="kn-tab-pay" data-t="pay"><span class="kn-fab">' + ic('<rect x="2" y="5" width="20" height="14" rx="2.5"/><path d="M2 10h20M6 15h4"/>') + '</span>Pay</a>' +
      '<a href="' + con + '" data-t="contact">' + ic('<path d="M4 4h16v12H8l-4 4z"/>') + 'Contact</a>' +
      '<a href="' + WA + '" target="_blank" rel="noopener" data-t="wa">' + ic('<path d="M21 12a9 9 0 1 1-4-7.5L21 3l-1.5 4.2A9 9 0 0 1 21 12z"/><path d="M9 9c0 3 3 6 6 6l1.5-1.5-2-1-1 .8c-1-.4-2-1.4-2.4-2.4l.8-1-1-2z"/>') + 'WhatsApp</a>';
    d.body.appendChild(tabs);

    var links = tabs.querySelectorAll("a");
    function setOn(t) { links.forEach(function (a) { a.classList.toggle("on", a.dataset.t === t); }); }
    if (isPay) setOn("pay");
    else {
      var sv = d.getElementById("services"), ab = d.getElementById("about"), ct = d.getElementById("contact"), tick = false;
      var spy = function () {
        tick = false; var h = innerHeight * 0.6;
        if (ct && ct.getBoundingClientRect().top < h) return setOn("contact");
        if (sv && sv.getBoundingClientRect().top < h && (!ab || ab.getBoundingClientRect().top > h)) return setOn("services");
        setOn("home");
      };
      addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(spy); } }, { passive: true });
      spy();
    }

    /* hide the bar while the phone keyboard is open */
    d.addEventListener("focusin", function (e) { if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) tabs.classList.add("kn-away"); });
    d.addEventListener("focusout", function () { tabs.classList.remove("kn-away"); });
  }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", build); else build();
})();
