/*
 * shared/core.js
 *
 * Behaviour shared by every concept:
 *   - reading site-config.js and resolving asset paths
 *   - icon and link markup (Phosphor Icons)
 *   - the photo with placeholder fallback
 *   - the click-to-start boot sequence (skippable, reduced-motion aware)
 *   - the flip ID card
 *   - the contact form dialog (validation, success and error states)
 *
 * Each concept supplies its own markup and styles and calls these helpers.
 * Load order on every page: site-config.js, shared/core.js, then the concept's main.js.
 */
(function () {
  "use strict";

  const cfg = window.SITE_CONFIG;
  if (!cfg) {
    console.error("site-config.js must be loaded before shared/core.js");
    return;
  }

  // The site root is the folder above /shared, wherever the site is hosted.
  const scriptUrl = document.currentScript ? document.currentScript.src : location.href;
  const root = new URL("../", scriptUrl);
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const params = new URLSearchParams(location.search);

  const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const esc = (value) => String(value == null ? "" : value).replace(/[&<>"']/g, (c) => ESCAPES[c]);
  const isPlaceholder = (value) =>
    typeof value !== "string" || value.trim() === "" || /\[[^\]]*\]/.test(value);
  const asset = (path) => new URL(path, root).href;
  const isExternal = (url) => /^https?:/i.test(url || "");

  const Site = {
    config: cfg,
    esc,
    isPlaceholder,
    asset,
    /** Phosphor weight class for this concept: ph, ph-thin, ph-light, ph-bold, ph-fill, ph-duotone. */
    iconClass: "ph",
    get reducedMotion() {
      return motionQuery.matches;
    },
    year: new Date().getFullYear()
  };

  /* ---------- Icons and links ---------- */

  Site.icon = function (name, extraClass) {
    return `<i class="${Site.iconClass} ph-${esc(name)}${extraClass ? " " + esc(extraClass) : ""}" aria-hidden="true"></i>`;
  };

  /** Links from the config with placeholder and external flags resolved. */
  Site.links = function () {
    return cfg.links.map((link) => ({
      ...link,
      placeholder: isPlaceholder(link.url),
      external: isExternal(link.url)
    }));
  };

  /** Email address from the config's mailto link, if one is set. */
  Site.email = function () {
    const mail = cfg.links.find((l) => /^mailto:/i.test(l.url || "") && !isPlaceholder(l.url));
    return mail ? mail.url.replace(/^mailto:/i, "") : "";
  };

  /**
   * Markup for one link.
   * options.className  class for the a/span
   * options.iconOnly   show only the icon (label stays available to screen readers)
   * options.showHandle append the handle after the label
   */
  Site.linkHTML = function (link, options) {
    const o = options || {};
    const cls = o.className || "";
    const label = o.iconOnly
      ? `<span class="sr-only">${esc(link.label)}</span>`
      : `<span class="link__label">${esc(link.label)}</span>`;
    const handle = o.showHandle && link.handle ? `<span class="link__handle">${esc(link.handle)}</span>` : "";
    const body = Site.icon(link.icon) + label + handle;

    if (isPlaceholder(link.url)) {
      return `<span class="${cls} is-placeholder" title="Placeholder: add the ${esc(link.label)} link in site-config.js">${body}</span>`;
    }
    const external = isExternal(link.url);
    const newTab = external ? ' target="_blank" rel="noopener noreferrer"' : "";
    const note = external ? '<span class="sr-only"> (opens in a new tab)</span>' : "";
    const aria = o.iconOnly ? ` aria-label="${esc(link.label)}${external ? " (opens in a new tab)" : ""}"` : "";
    return `<a class="${cls}" href="${esc(link.url)}"${newTab}${aria}>${body}${o.iconOnly ? "" : note}</a>`;
  };

  /** Markup for a project's link, or an empty string when it has none. */
  Site.projectLinkHTML = function (project, options) {
    const o = options || {};
    if (!project.link) return "";
    return Site.linkHTML(
      { label: project.linkLabel || "Link", url: project.link, icon: o.icon || "arrow-up-right" },
      { className: o.className || "" }
    );
  };

  /* ---------- Photo ---------- */

  /** Points an <img> at the configured photo, falling back to the placeholder if it is missing. */
  Site.setPhoto = function (img) {
    const onError = () => {
      img.removeEventListener("error", onError);
      img.src = asset(cfg.photoFallback);
    };
    img.addEventListener("error", onError);
    img.alt = cfg.photoAlt || cfg.name;
    img.decoding = "async";
    img.src = asset(cfg.photo);
  };

  /* ---------- Boot sequence ---------- */

  /**
   * Click-to-start boot sequence.
   *
   * options.overlay      the full-screen boot element
   * options.app          the page wrapper, kept inert until the boot finishes
   * options.startButton  starts the sequence
   * options.skipButton   ends it immediately (Escape does the same)
   * options.steps        array of step objects, passed back to renderStep
   * options.renderStep   function (step, index, total) that draws one step
   * options.onStart      optional, called when the visitor starts the boot
   * options.duration     total length in ms (default 2600, kept under 3s)
   * options.exitMs       length of the overlay's exit transition in ms
   * options.focusTarget  element focused once the page is revealed
   *
   * Add ?skip-intro to the URL to bypass the boot entirely.
   */
  Site.boot = function (options) {
    const o = options;
    const html = document.documentElement;
    const steps = o.steps || [];
    const duration = Math.min(o.duration || 2600, 3000);
    const timers = [];
    const bootKey = "booted:" + location.pathname;
    let started = false;
    let finished = false;

    function reveal() {
      try {
        sessionStorage.setItem(bootKey, "1");
      } catch (err) {
        /* storage unavailable: the intro simply plays again next time */
      }
      o.overlay.hidden = true;
      html.classList.remove("is-booting");
      html.classList.add("is-booted");
      o.app.inert = false;
      const target = o.focusTarget || o.app;
      if (target) target.focus({ preventScroll: true });
    }

    function finish() {
      if (finished) return;
      finished = true;
      timers.forEach(clearTimeout);
      document.removeEventListener("keydown", onKey);
      o.overlay.classList.add("is-leaving");
      if (motionQuery.matches || !o.exitMs) reveal();
      else timers.push(setTimeout(reveal, o.exitMs));
    }

    function start() {
      if (started) return;
      started = true;
      o.overlay.classList.add("is-running");
      o.startButton.disabled = true;
      if (o.onStart) o.onStart();

      if (motionQuery.matches) {
        // Reduced motion: print everything at once and move on.
        steps.forEach((step, i) => o.renderStep(step, i, steps.length));
        timers.push(setTimeout(finish, 350));
        return;
      }
      const gap = (duration - 300) / Math.max(steps.length, 1);
      steps.forEach((step, i) => {
        timers.push(setTimeout(() => o.renderStep(step, i, steps.length), Math.round(gap * i + 120)));
      });
      timers.push(setTimeout(finish, duration));
    }

    function onKey(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        finish();
      }
    }

    // Play the intro once per browser session; ?intro forces it, ?skip-intro bypasses it.
    let seenThisSession = false;
    try {
      seenThisSession = sessionStorage.getItem(bootKey) === "1";
    } catch (err) {
      seenThisSession = false;
    }
    if (params.has("skip-intro") || (seenThisSession && !params.has("intro"))) {
      if (o.onSkip) o.onSkip();
      o.overlay.hidden = true;
      html.classList.add("is-booted");
      o.app.inert = false;
      return { start, finish };
    }

    html.classList.add("is-booting");
    o.app.inert = true;
    o.overlay.hidden = false;
    o.startButton.addEventListener("click", start);
    if (o.skipButton) o.skipButton.addEventListener("click", finish);
    document.addEventListener("keydown", onKey);
    o.startButton.focus({ preventScroll: true });
    return { start, finish };
  };

  /* ---------- Flip ID card ---------- */

  /**
   * options.card        element that receives the .is-flipped class
   * options.front       front face element
   * options.back        back face element
   * options.flipButton  button on the front that flips to the back
   * options.backButton  button on the back that flips to the front
   */
  Site.flipCard = function (options) {
    const o = options;
    function set(flipped, moveFocus) {
      o.card.classList.toggle("is-flipped", flipped);
      o.front.inert = flipped;
      o.back.inert = !flipped;
      o.flipButton.setAttribute("aria-expanded", String(flipped));
      if (moveFocus) (flipped ? o.backButton : o.flipButton).focus({ preventScroll: true });
    }
    set(false, false);
    o.flipButton.addEventListener("click", () => set(true, true));
    o.backButton.addEventListener("click", () => set(false, true));
    o.back.addEventListener("keydown", (event) => {
      if (event.key === "Escape") set(false, true);
    });
    return { flip: () => set(true, true), unflip: () => set(false, true) };
  };

  /* ---------- Contact form ---------- */

  const VALIDATORS = {
    name: (v) => (v.trim().length >= 2 ? "" : "Please enter your name."),
    email: (v) =>
      /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? "" : "Please enter a valid email address.",
    message: (v) => (v.trim().length >= 10 ? "" : "Please write a message of at least 10 characters.")
  };

  /**
   * Builds the contact dialog, appends it to <body> and wires every
   * [data-open-contact] element to open it.
   *
   * options.title, options.intro, options.submitLabel, options.cancelLabel
   * options.labels       { name, email, message }
   * options.placeholders { name, email, message }
   * options.titleIcon, options.submitIcon
   */
  Site.mountContact = function (options) {
    const o = options || {};
    const labels = Object.assign({ name: "Name", email: "Email", message: "Message" }, o.labels);
    const ph = Object.assign({ name: "", email: "", message: "" }, o.placeholders);
    const submitLabel = o.submitLabel || "Send message";

    const dialog = document.createElement("dialog");
    dialog.className = "cf";
    dialog.setAttribute("aria-labelledby", "cf-title");
    dialog.setAttribute("aria-describedby", "cf-intro");
    dialog.innerHTML = `
      <div class="cf__panel">
        <div class="cf__head">
          <h2 class="cf__title" id="cf-title">${o.titleIcon ? Site.icon(o.titleIcon) : ""}<span>${esc(o.title || "Contact")}</span></h2>
          <button type="button" class="cf__close" data-close-contact aria-label="Close contact form">${Site.icon("x")}</button>
        </div>
        <p class="cf__intro" id="cf-intro">${esc(o.intro || "Send me a message and I will reply by email.")}</p>
        <form class="cf__form" novalidate>
          <div class="cf__field">
            <label class="cf__label" for="cf-name">${esc(labels.name)}</label>
            <input class="cf__input" id="cf-name" name="name" type="text" autocomplete="name" required
              placeholder="${esc(ph.name)}" aria-describedby="cf-name-error">
            <p class="cf__error" id="cf-name-error" data-error-for="name"></p>
          </div>
          <div class="cf__field">
            <label class="cf__label" for="cf-email">${esc(labels.email)}</label>
            <input class="cf__input" id="cf-email" name="email" type="email" autocomplete="email" required
              placeholder="${esc(ph.email)}" aria-describedby="cf-email-error">
            <p class="cf__error" id="cf-email-error" data-error-for="email"></p>
          </div>
          <div class="cf__field">
            <label class="cf__label" for="cf-message">${esc(labels.message)}</label>
            <textarea class="cf__input cf__textarea" id="cf-message" name="message" rows="5" required
              placeholder="${esc(ph.message)}" aria-describedby="cf-message-error"></textarea>
            <p class="cf__error" id="cf-message-error" data-error-for="message"></p>
          </div>
          <div class="cf__hp" aria-hidden="true">
            <label>Leave this field empty <input type="text" name="_gotcha" tabindex="-1" autocomplete="off"></label>
          </div>
          <div class="cf__status" role="status" aria-live="polite"></div>
          <div class="cf__actions">
            <button type="button" class="cf__cancel" data-close-contact>${esc(o.cancelLabel || "Cancel")}</button>
            <button type="submit" class="cf__submit">${Site.icon(o.submitIcon || "paper-plane-tilt")}<span class="cf__submit-label">${esc(submitLabel)}</span></button>
          </div>
        </form>
      </div>`;
    document.body.appendChild(dialog);

    const form = dialog.querySelector("form");
    const status = dialog.querySelector(".cf__status");
    const submit = dialog.querySelector(".cf__submit");
    const submitText = dialog.querySelector(".cf__submit-label");
    const fields = ["name", "email", "message"].map((n) => form.elements[n]);
    let opener = null;

    function setStatus(kind, html) {
      status.className = "cf__status" + (kind ? " is-" + kind : "");
      if (!kind) {
        status.innerHTML = "";
        return;
      }
      const icon = kind === "success" ? "check-circle" : kind === "error" ? "warning-circle" : "circle-notch";
      status.innerHTML = `<span class="cf__status-icon">${Site.icon(icon)}</span><span class="cf__status-text">${html}</span>`;
    }

    function validate(input) {
      const message = VALIDATORS[input.name](input.value);
      const error = form.querySelector(`[data-error-for="${input.name}"]`);
      error.textContent = message;
      input.setAttribute("aria-invalid", message ? "true" : "false");
      input.closest(".cf__field").classList.toggle("is-invalid", Boolean(message));
      return !message;
    }

    function clearValidation() {
      fields.forEach((input) => {
        input.removeAttribute("aria-invalid");
        input.closest(".cf__field").classList.remove("is-invalid");
        form.querySelector(`[data-error-for="${input.name}"]`).textContent = "";
      });
    }

    function setBusy(busy) {
      submit.disabled = busy;
      form.setAttribute("aria-busy", String(busy));
      submitText.textContent = busy ? "Sending..." : submitLabel;
    }

    function fallbackHTML() {
      const email = Site.email();
      return email ? ` You can also email <a href="mailto:${esc(email)}">${esc(email)}</a>.` : "";
    }

    fields.forEach((input) => {
      input.addEventListener("blur", () => {
        if (input.value) validate(input);
      });
      input.addEventListener("input", () => {
        if (input.getAttribute("aria-invalid") === "true") validate(input);
      });
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const valid = fields.map(validate);
      const firstInvalid = fields[valid.indexOf(false)];
      if (firstInvalid) {
        setStatus("error", "Please fix the highlighted fields.");
        firstInvalid.focus();
        return;
      }

      // Bots fill the hidden field; pretend it worked and send nothing.
      if (form.elements._gotcha.value) {
        setStatus("success", "Thanks, your message was sent.");
        form.reset();
        return;
      }

      const endpoint = cfg.contact && cfg.contact.endpoint;
      if (isPlaceholder(endpoint)) {
        setStatus("error", "The contact form is not connected yet (set contact.endpoint in site-config.js)." + fallbackHTML());
        return;
      }

      const data = new FormData(form);
      data.delete("_gotcha");
      if (cfg.contact.subject) data.append("_subject", cfg.contact.subject);
      Object.entries(cfg.contact.extraFields || {}).forEach(([key, value]) => data.append(key, value));

      setBusy(true);
      setStatus("pending", "Sending your message...");
      try {
        const response = await fetch(endpoint, {
          method: "POST",
          body: data,
          headers: { Accept: "application/json" }
        });
        if (!response.ok) throw new Error("HTTP " + response.status);
        setStatus("success", "Thanks, your message was sent. I will get back to you soon.");
        form.reset();
        clearValidation();
      } catch (err) {
        console.error("Contact form error:", err);
        setStatus("error", "Sorry, the message could not be sent. Please try again." + fallbackHTML());
      } finally {
        setBusy(false);
      }
    });

    function open(trigger) {
      opener = trigger || document.activeElement;
      setStatus("");
      dialog.showModal();
      fields[0].focus();
    }

    function close() {
      dialog.close();
    }

    dialog.addEventListener("close", () => {
      if (opener && typeof opener.focus === "function") opener.focus({ preventScroll: true });
    });
    // Clicking the backdrop closes the dialog. The panel fills the dialog box,
    // so a click whose target is the dialog itself landed on the backdrop.
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) close();
    });
    dialog.querySelectorAll("[data-close-contact]").forEach((btn) => btn.addEventListener("click", close));
    document.querySelectorAll("[data-open-contact]").forEach((btn) =>
      btn.addEventListener("click", (event) => {
        event.preventDefault();
        open(btn);
      })
    );

    return { open, close, dialog };
  };

  /** Access level for the ID card: clearanceLater.value once its date has passed. */
  Site.clearance = function () {
    const later = cfg.clearanceLater;
    if (later && later.from && new Date() >= new Date(later.from + "T00:00:00")) return later.value;
    return cfg.clearance;
  };

  /** Reloads the page with the intro forced on. */
  Site.replayIntro = function () {
    location.href = location.pathname + "?intro";
  };

  /* ---------- Projects ---------- */

  /** Projects with their position added (index, two-digit number). */
  Site.projects = function () {
    return cfg.projects.map((p, i) => ({ ...p, index: i, no: String(i + 1).padStart(2, "0") }));
  };

  Site.projectHref = function (id) {
    return "project.html?p=" + encodeURIComponent(id);
  };

  /** The project named by ?p= in the URL, or null. */
  Site.currentProject = function () {
    const id = params.get("p");
    return Site.projects().find((p) => p.id === id) || null;
  };

  /** Previous and next projects, wrapping around. */
  Site.neighbours = function (id) {
    const list = Site.projects();
    const i = list.findIndex((p) => p.id === id);
    return { prev: list[(i - 1 + list.length) % list.length], next: list[(i + 1) % list.length] };
  };

  /* ---------- Exploration tracker ---------- */

  // Remembers which projects a visitor has opened, per concept folder, so the
  // page can show progress like "4 of 10 explored".
  const seenKey = "seen:" + location.pathname.replace(/[^/]*$/, "");
  const seenListeners = [];
  function readSeen() {
    try {
      return new Set(JSON.parse(localStorage.getItem(seenKey) || "[]"));
    } catch (err) {
      return new Set();
    }
  }
  function writeSeen(set) {
    try {
      localStorage.setItem(seenKey, JSON.stringify([...set]));
    } catch (err) {
      /* storage unavailable: progress lasts for this page only */
    }
    seenListeners.forEach((fn) => fn(Site.seen.count()));
  }
  Site.seen = {
    total: cfg.projects.length,
    has: (id) => readSeen().has(id),
    count: () => cfg.projects.filter((p) => readSeen().has(p.id)).length,
    /** Marks a project as seen. Returns true the first time. */
    mark(id) {
      const set = readSeen();
      if (set.has(id)) return false;
      set.add(id);
      writeSeen(set);
      return true;
    },
    reset() {
      writeSeen(new Set());
    },
    onChange(fn) {
      seenListeners.push(fn);
    },
    /** A random project not seen yet, or any project once all are seen. */
    randomUnseen() {
      const list = Site.projects();
      const unseen = list.filter((p) => !readSeen().has(p.id));
      const pool = unseen.length ? unseen : list;
      return pool[Math.floor(Math.random() * pool.length)];
    }
  };

  /* ---------- Text effects ---------- */

  const SCRAMBLE_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*+=<>/";

  /** Reveals text left to right through random characters, like decryption. */
  Site.scramble = function (el, text, options) {
    const o = options || {};
    if (el._scramble) cancelAnimationFrame(el._scramble);
    if (motionQuery.matches) {
      el.textContent = text;
      return Promise.resolve();
    }
    const chars = o.chars || SCRAMBLE_CHARS;
    const duration = o.duration || 650;
    const start = performance.now();
    el.setAttribute("aria-label", text);
    return new Promise((resolve) => {
      const frame = (now) => {
        const t = Math.min((now - start) / duration, 1);
        const shown = Math.floor(t * text.length);
        let out = text.slice(0, shown);
        for (let i = shown; i < text.length; i++) {
          out += /\s/.test(text[i]) ? text[i] : chars[(Math.random() * chars.length) | 0];
        }
        el.textContent = out;
        if (t < 1) {
          el._scramble = requestAnimationFrame(frame);
        } else {
          el.textContent = text;
          el.removeAttribute("aria-label");
          resolve();
        }
      };
      el._scramble = requestAnimationFrame(frame);
    });
  };

  /** Counts the number inside a value like "500,000+", "$1,000+" or "97.2%" up from zero. */
  Site.countUp = function (el, value, options) {
    const o = options || {};
    const text = String(value);
    const m = text.match(/^([^\d]*)([\d,]*\.?\d+)(.*)$/);
    if (el._count) cancelAnimationFrame(el._count);
    if (!m || motionQuery.matches) {
      el.textContent = text;
      return;
    }
    const [, pre, num, post] = m;
    const target = parseFloat(num.replace(/,/g, ""));
    const decimals = (num.split(".")[1] || "").length;
    const commas = num.includes(",");
    const duration = o.duration || 900;
    const start = performance.now();
    el.setAttribute("aria-label", text);
    const fmt = (v) =>
      commas
        ? v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
        : v.toFixed(decimals);
    const frame = (now) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = pre + fmt(target * eased) + post;
      if (t < 1) el._count = requestAnimationFrame(frame);
      else el.textContent = text;
    };
    el._count = requestAnimationFrame(frame);
  };

  /* ---------- Views (one page, several screens) ---------- */

  /**
   * Shows one [data-view="name"] section at a time. Links with
   * [data-view-link="name"] switch views and the URL hash (#name) follows,
   * so the back button and shared links work.
   * options.onChange(name, previous, direction) runs after each switch;
   * direction is "next", "prev" or "none" and is also set on
   * <html data-view-dir> for CSS transitions.
   */
  Site.views = function (options) {
    const o = options || {};
    const views = [...document.querySelectorAll("[data-view]")];
    const names = views.map((v) => v.dataset.view);
    const links = [...document.querySelectorAll("[data-view-link]")];
    let current = null;

    function show(name, opts) {
      const so = opts || {};
      if (!names.includes(name)) name = names[0];
      if (name === current) return;
      const dir = current === null ? "none" : names.indexOf(name) > names.indexOf(current) ? "next" : "prev";
      document.documentElement.dataset.viewDir = dir;
      views.forEach((v) => {
        const on = v.dataset.view === name;
        v.hidden = !on;
        v.classList.toggle("is-active", on);
      });
      links.forEach((l) => {
        if (l.dataset.viewLink === name) l.setAttribute("aria-current", "page");
        else l.removeAttribute("aria-current");
      });
      const prev = current;
      current = name;
      if (!so.fromUrl) history.pushState(null, "", "#" + name);
      if (o.onChange) o.onChange(name, prev, dir);
      if (prev !== null) {
        window.scrollTo(0, 0);
        const heading = views.find((v) => v.dataset.view === name).querySelector("h1, h2");
        if (heading && so.focus !== false) {
          heading.setAttribute("tabindex", "-1");
          heading.focus({ preventScroll: true });
        }
      }
    }

    links.forEach((l) =>
      l.addEventListener("click", (event) => {
        event.preventDefault();
        show(l.dataset.viewLink);
      })
    );
    window.addEventListener("popstate", () => {
      const name = location.hash.slice(1);
      if (!name || names.includes(name)) show(name || names[0], { fromUrl: true });
    });
    show(location.hash.slice(1), { fromUrl: true, focus: false });

    return {
      show,
      names,
      get current() {
        return current;
      },
      next() {
        show(names[(names.indexOf(current) + 1) % names.length]);
      },
      prev() {
        show(names[(names.indexOf(current) - 1 + names.length) % names.length]);
      }
    };
  };

  /** True when the keyboard event comes from a text field, so shortcuts stay out of the way. */
  Site.isTyping = function (event) {
    const t = event.target;
    return t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
  };

  /** Fills every [data-year] element with the current year. */
  Site.fillYear = function () {
    document.querySelectorAll("[data-year]").forEach((el) => {
      el.textContent = String(Site.year);
    });
  };

  window.Site = Site;
})();
