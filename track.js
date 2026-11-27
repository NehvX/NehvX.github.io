/*
 * Concept 1 (Hacker): visitor analytics, sent to a Google Sheet through a
 * Google Apps Script web app (see website/analytics/SETUP.md).
 *
 * Records, per visit: device and browser details, where the visitor came from,
 * every view, click and key press, terminal commands, projects opened,
 * achievements, easter egg attempts, scroll depth, time spent and errors.
 * Contact form text is recorded only when the visitor presses Send.
 *
 * Load after shared.js and before main.js. Does nothing until
 * SITE_CONFIG.analytics.endpoint is set, and only runs on the hosts listed in
 * SITE_CONFIG.analytics.hosts. Visit the site once with ?notrack to stop
 * recording your own visits on that browser (?track turns it back on).
 */
(function () {
  "use strict";

  const S = window.Site;
  const cfg = (window.SITE_CONFIG && window.SITE_CONFIG.analytics) || {};
  const params = new URLSearchParams(location.search);
  const noop = { event() {} };
  window.Track = noop;

  try {
    if (params.has("notrack")) localStorage.setItem("track:off", "1");
    if (params.has("track")) localStorage.removeItem("track:off");
  } catch (err) {
    /* storage unavailable */
  }
  const optedOut = (() => {
    try {
      return localStorage.getItem("track:off") === "1";
    } catch (err) {
      return false;
    }
  })();
  const hostOk = !cfg.hosts || !cfg.hosts.length || cfg.hosts.includes(location.hostname);
  if (!S || !cfg.endpoint || S.isPlaceholder(cfg.endpoint) || !hostOk || optedOut) return;

  /* ---------- Identity: anonymous, per browser ---------- */

  const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  const store = (area, key, make) => {
    try {
      let v = area.getItem(key);
      if (!v) {
        v = make();
        area.setItem(key, v);
      }
      return v;
    } catch (err) {
      return make();
    }
  };
  const visitorId = store(localStorage, "track:visitor", rid);
  const sessionId = store(sessionStorage, "track:session", rid);
  let visitNumber = 1;
  try {
    if (!sessionStorage.getItem("track:counted")) {
      visitNumber = Number(localStorage.getItem("track:visits") || 0) + 1;
      localStorage.setItem("track:visits", String(visitNumber));
      sessionStorage.setItem("track:counted", "1");
    } else {
      visitNumber = Number(localStorage.getItem("track:visits") || 1);
    }
  } catch (err) {
    /* storage unavailable */
  }

  /* ---------- Device details ---------- */

  const ua = navigator.userAgent;
  const browser = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /SamsungBrowser/.test(ua) ? "Samsung" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Other";
  const os = /Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad|iPod/.test(ua) ? "iOS" : /Mac OS X/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "Other";
  const device = /Mobi|Android|iPhone/.test(ua) ? "Phone" : /iPad|Tablet/.test(ua) ? "Tablet" : "Desktop";
  const tz = (() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    } catch (err) {
      return "";
    }
  })();
  let referrerHost = "";
  try {
    referrerHost = document.referrer ? new URL(document.referrer).hostname : "";
  } catch (err) {
    referrerHost = "";
  }
  if (referrerHost === location.hostname) referrerHost = "";

  /* ---------- Session summary (sent with every batch) ---------- */

  const sessionStart = Date.now();
  const summary = {
    sessionId,
    visitorId,
    visitNumber,
    startedAt: new Date(sessionStart).toISOString(),
    page: location.pathname,
    landing: location.pathname + location.search + location.hash,
    referrer: document.referrer || "",
    referrerHost: referrerHost || "(direct)",
    utm: ["utm_source", "utm_medium", "utm_campaign"].map((k) => params.get(k)).filter(Boolean).join(" / "),
    device,
    os,
    browser,
    screen: `${screen.width}x${screen.height}`,
    viewport: `${innerWidth}x${innerHeight}`,
    language: navigator.language || "",
    timezone: tz,
    region: tz.split("/").slice(1).join("/").replace(/_/g, " "),
    durationSec: 0,
    activeSec: 0,
    views: [],
    projects: [],
    commands: [],
    achievements: [],
    clicks: 0,
    keys: 0,
    maxScroll: 0,
    idCardFlipped: false,
    easterEggClicks: 0,
    foundCredits: location.pathname.endsWith("credits.html"),
    contactOpened: false,
    contactSent: false,
    errors: 0,
    loadMs: 0
  };
  const addUnique = (list, value) => {
    if (value && !list.includes(value)) list.push(value);
  };

  /* ---------- Event queue and sending ---------- */

  const queue = [];
  let active = 0;
  let lastActive = Date.now();

  function event(type, detail) {
    queue.push({
      at: new Date().toISOString(),
      sinceStartSec: Math.round((Date.now() - sessionStart) / 100) / 10,
      page: location.pathname.split("/").pop() || "index.html",
      view: currentView(),
      type,
      detail: typeof detail === "string" ? detail : JSON.stringify(detail || "")
    });
    if (queue.length >= 40) flush();
  }

  function flush(final) {
    const now = Date.now();
    summary.durationSec = Math.round((now - sessionStart) / 1000);
    summary.activeSec = Math.round(active / 1000);
    if (!queue.length && !final) return;
    const body = JSON.stringify({ v: 1, site: location.hostname, session: summary, events: queue.splice(0, queue.length) });
    const blob = new Blob([body], { type: "text/plain;charset=utf-8" });
    if (navigator.sendBeacon && navigator.sendBeacon(cfg.endpoint, blob)) return;
    fetch(cfg.endpoint, { method: "POST", mode: "no-cors", keepalive: true, body: blob }).catch(() => {});
  }
  setInterval(flush, 8000);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      event("hidden", "");
      flush(true);
    } else event("visible", "");
  });
  addEventListener("pagehide", () => flush(true));

  // Active time: counts seconds with recent input while the tab is visible.
  setInterval(() => {
    if (document.visibilityState === "visible" && Date.now() - lastActive < 30000) active += 1000;
  }, 1000);
  const touch = () => {
    lastActive = Date.now();
  };

  /* ---------- Views and time per view ---------- */

  function currentView() {
    const h = location.hash.replace("#", "");
    return h || (document.querySelector("[data-view].is-active") || {}).dataset?.view || "";
  }
  let viewName = currentView();
  let viewSince = Date.now();
  // Views are set up by main.js after this file runs; pick up the starting one.
  setTimeout(() => {
    if (!viewName) {
      viewName = currentView() || "about";
      addUnique(summary.views, viewName);
    }
  }, 0);
  function viewChanged() {
    const next = currentView();
    if (next === viewName) return;
    event("view-time", { view: viewName || "(start)", seconds: Math.round((Date.now() - viewSince) / 1000) });
    viewName = next;
    viewSince = Date.now();
    addUnique(summary.views, next);
    event("view", next);
  }
  ["pushState", "replaceState"].forEach((fn) => {
    const orig = history[fn];
    history[fn] = function () {
      const out = orig.apply(this, arguments);
      setTimeout(viewChanged, 0);
      return out;
    };
  });
  addEventListener("popstate", () => setTimeout(viewChanged, 0));
  addEventListener("hashchange", viewChanged);

  /* ---------- Clicks ---------- */

  function describe(el) {
    const target = el.closest("a, button, [data-id], [data-view-link], .tile, input, textarea, label, canvas, img, h1, h2, h3, li, p") || el;
    const text = (target.getAttribute("aria-label") || target.innerText || target.alt || target.value || "").replace(/\s+/g, " ").trim().slice(0, 80);
    const bits = [target.tagName.toLowerCase()];
    if (target.id) bits.push("#" + target.id);
    const cls = (target.className && typeof target.className === "string" ? target.className.split(/\s+/)[0] : "");
    if (cls) bits.push("." + cls);
    if (target.dataset && target.dataset.id) bits.push(`[${target.dataset.id}]`);
    return { el: bits.join(""), text, href: target.getAttribute && target.getAttribute("href") ? target.getAttribute("href") : "" };
  }
  document.addEventListener(
    "click",
    (e) => {
      touch();
      summary.clicks++;
      const d = describe(e.target);
      d.x = Math.round((e.clientX / innerWidth) * 100);
      d.y = Math.round((e.clientY / innerHeight) * 100);
      event("click", d);
      if (e.target.closest("#idcard-flip")) summary.idCardFlipped = true;
      if (e.target.closest("#pass-id")) {
        summary.easterEggClicks++;
        event("easter-egg-click", summary.easterEggClicks);
      }
      if (e.target.closest("[data-open-contact]")) summary.contactOpened = true;
      const link = e.target.closest("a[href]");
      if (link && /^https?:/.test(link.getAttribute("href")) && !link.href.includes(location.hostname)) event("outbound-link", link.href);
    },
    true
  );

  /* ---------- Keys (outside text boxes) and typing (inside them) ---------- */

  document.addEventListener(
    "keydown",
    (e) => {
      touch();
      const t = e.target;
      const typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
      if (typing) return;
      summary.keys++;
      const combo = [e.ctrlKey && "Ctrl", e.altKey && "Alt", e.metaKey && "Meta", e.shiftKey && e.key.length > 1 && "Shift", e.key].filter(Boolean).join("+");
      event("key", combo);
    },
    true
  );

  // Terminal: every command, in full, captured as it is submitted.
  document.addEventListener(
    "submit",
    (e) => {
      const form = e.target;
      if (form.id === "term-form") {
        const cmd = (document.getElementById("term-in") || {}).value || "";
        if (cmd.trim()) {
          summary.commands.push(cmd.trim().slice(0, 120));
          event("terminal", cmd.trim().slice(0, 300));
        }
      } else if (form.classList.contains("cf__form")) {
        // Contact form: recorded only when the visitor chooses to send it.
        const f = form.elements;
        event("contact-submit", {
          name: (f.name && f.name.value) || "",
          email: (f.email && f.email.value) || "",
          message: ((f.message && f.message.value) || "").slice(0, 2000)
        });
      }
    },
    true
  );
  // Terminal tab completion and history keys.
  document.addEventListener(
    "keydown",
    (e) => {
      if (e.target && e.target.id === "term-in" && (e.key === "Tab" || e.key === "ArrowUp" || e.key === "ArrowDown")) {
        event("terminal-key", `${e.key} on "${e.target.value.slice(0, 60)}"`);
      }
    },
    true
  );
  // Contact form drafts: only which fields were used and how long the text got.
  const draftLen = {};
  document.addEventListener(
    "input",
    (e) => {
      touch();
      const t = e.target;
      if (t && t.closest && t.closest(".cf__form") && t.name) draftLen[t.name] = (t.value || "").length;
    },
    true
  );
  document.addEventListener(
    "focusin",
    (e) => {
      const t = e.target;
      if (t && t.closest && t.closest(".cf__form") && t.name) event("contact-field", t.name);
    },
    true
  );
  document.addEventListener(
    "close",
    (e) => {
      if (e.target && e.target.classList && e.target.classList.contains("cf")) {
        if (Object.keys(draftLen).length) event("contact-closed", { draftLengths: Object.assign({}, draftLen) });
        else event("contact-closed", "");
        Object.keys(draftLen).forEach((k) => delete draftLen[k]);
      }
    },
    true
  );
  // Contact form outcome, read from its status message.
  const watchStatus = () => {
    const status = document.querySelector(".cf__status");
    if (!status) return;
    new MutationObserver(() => {
      if (status.classList.contains("is-success")) {
        summary.contactSent = true;
        event("contact-result", "sent");
      } else if (status.classList.contains("is-error")) {
        event("contact-result", "error: " + status.textContent.trim().slice(0, 140));
      }
    }).observe(status, { attributes: true, attributeFilter: ["class"] });
  };
  setTimeout(watchStatus, 0);

  /* ---------- Scroll depth ---------- */

  let scrollTimer = 0;
  document.addEventListener(
    "scroll",
    (e) => {
      touch();
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => {
        const el = e.target === document ? document.scrollingElement : e.target;
        if (!el || !el.scrollHeight) return;
        const pct = Math.round(((el.scrollTop + el.clientHeight) / el.scrollHeight) * 100);
        if (pct > summary.maxScroll) summary.maxScroll = Math.min(100, pct);
      }, 250);
    },
    true
  );
  addEventListener("pointermove", touch, { passive: true });

  /* ---------- Site-specific moments ---------- */

  if (S.seen && S.seen.mark) {
    const mark = S.seen.mark;
    S.seen.mark = function (id) {
      const first = mark.call(this, id);
      addUnique(summary.projects, id);
      event(first ? "project-cracked" : "project-reopened", id);
      return first;
    };
  }
  if (window.C1 && window.C1.achieve) {
    const achieve = window.C1.achieve;
    window.C1.achieve = function (id) {
      const before = (localStorage.getItem("ach:" + location.pathname.replace(/[^/]*$/, "")) || "").includes(`"${id}"`);
      achieve.call(this, id);
      if (!before) {
        addUnique(summary.achievements, id);
        event("achievement", id);
      }
    };
  }

  /* ---------- Errors and load time ---------- */

  addEventListener("error", (e) => {
    summary.errors++;
    event("error", `${e.message || "resource error"} @ ${(e.filename || "").split("/").pop()}:${e.lineno || ""}`);
  });
  addEventListener("load", () => {
    const nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
    summary.loadMs = nav ? Math.round(nav.loadEventStart || nav.duration) : 0;
  });

  /* ---------- Start ---------- */

  if (viewName) addUnique(summary.views, viewName);
  event("pageview", { title: document.title, path: location.pathname, query: location.search, hash: location.hash });

  window.Track = { event };
})();
