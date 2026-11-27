/* Concept 1 (Hacker): home page. About first, then the project files. */
(function () {
  "use strict";

  const S = window.Site;
  const C1 = window.C1;
  if (!S || !C1) return;
  const c = S.config;
  const e = S.esc;
  const $ = (sel) => document.querySelector(sel);
  const projects = S.projects();

  document.title = `${c.name} | Portfolio`;

  // The running project animation, if any (declared first: views call stopAnim on load).
  let stopCurrent = null;
  function stopAnim() {
    if (stopCurrent) stopCurrent();
    stopCurrent = null;
  }

  /* ---------- Views ---------- */

  // Views can switch before the rest of this file has run (from the URL hash),
  // so view-dependent work waits until "ready" and is replayed at the end.
  let ready = false;
  let selected = null;
  let statsDone = false;
  function onViewReady(name) {
    if (name === "projects" && !selected) select(firstPick());
    if (name === "about" && !statsDone) {
      statsDone = true;
      document.querySelectorAll("[data-stat]").forEach((el) => S.countUp(el, el.dataset.stat, { duration: 1200 }));
    }
  }
  C1.views = S.views({
    onChange(name) {
      if (name !== "projects") stopAnim();
      if (ready) onViewReady(name);
      if (C1.onView) C1.onView(name);
    }
  });

  /* ---------- About (landing) ---------- */

  // The name flips between English and the other script with a decrypt effect.
  const nameEl = $("#about-name");
  $("#about-name-sr").textContent = c.name;
  nameEl.textContent = c.name;
  if (c.nameAlt && !S.reducedMotion) {
    const names = [c.name, c.nameAlt];
    let which = 0;
    const devanagari = "अआइईउऊएऐओकखगघचछजझटठडढतथदधनपफबभमयरलवशसह";
    setInterval(() => {
      if (document.hidden || C1.views.current !== "about") return;
      which = 1 - which;
      nameEl.classList.toggle("is-alt", which === 1);
      S.scramble(nameEl, names[which], { duration: 900, chars: which === 1 ? devanagari : undefined });
    }, 3600);
  }

  $("#about-role").textContent = `${c.title}. ${c.tagline}.`;
  $("#about-bio").innerHTML = c.bio.map((p) => `<p>${e(p)}</p>`).join("");

  $("#stats").innerHTML = c.stats
    .map((s) => `<li class="stat"><span class="stat__value" data-stat="${e(s.value)}">${e(s.value)}</span><span class="stat__label">${e(s.label)}</span></li>`)
    .join("");

  $("#now").innerHTML = projects
    .filter((p) => p.status === "active")
    .map(
      (p) => `
      <li>
        <button type="button" class="now__item" data-open="${e(p.id)}">
          <span class="now__dot" aria-hidden="true"></span>
          ${S.icon(p.icon)}
          <span class="now__text"><strong>${e(p.name)}</strong><small>${e(p.short)}</small></span>
          <span class="now__go" aria-hidden="true">${S.icon("arrow-right")}</span>
        </button>
      </li>`
    )
    .join("");
  $("#now").addEventListener("click", (event) => {
    const b = event.target.closest("[data-open]");
    if (b) C1.selectProject(b.dataset.open);
  });

  const founder = c.experience.find((x) => /founder/i.test(x.role));
  $("#school").innerHTML = [
    founder ? `<li class="cred cred--founder">${S.icon("rocket-launch")}<span><strong>${e(founder.role)}, ${e(founder.org)}</strong><small>${e(founder.date)}. ${founder.bullets.map(e).join(" ")}</small></span></li>` : "",
    ...c.education.map((x) => `<li class="cred">${S.icon("graduation-cap")}<span><strong>${e(x.school)}</strong><small>${e(x.detail)}. ${e(x.year)}.</small></span></li>`),
    ...c.certifications.map((x) => `<li class="cred">${S.icon("certificate")}<span><strong>${e(x.name)}</strong><small>${e(x.issuer)}</small></span></li>`)
  ].join("");

  $("#skills").innerHTML = c.skills
    .map(
      (g) => `
      <div class="skill">
        <p class="skill__head">${S.icon(g.icon)}<span>${e(g.group)}</span></p>
        <ul class="tags">${g.items.map((i) => `<li>${e(i)}</li>`).join("")}</ul>
      </div>`
    )
    .join("");

  $("#quests").innerHTML = (c.extras || [])
    .map((q) => `<li class="quest">${S.icon(q.icon)}<span><strong>${e(q.title)}</strong><small>${e(q.text)}</small></span></li>`)
    .join("");

  $("#links").innerHTML = S.links()
    .map((l) => `<li>${S.linkHTML(l, { className: "chiplink" })}</li>`)
    .join("");

  /* ---------- ID card and the credits easter egg ---------- */

  S.setPhoto($("#idcard-photo"));
  $("#idcard-back").innerHTML = `
    <div class="pass">
      <canvas class="pass__circuit" id="pass-circuit" aria-hidden="true"></canvas>
      <p class="pass__head">
        <svg class="pass__chip" viewBox="0 0 48 36" aria-hidden="true">
          <rect x="1" y="1" width="46" height="34" rx="6" class="chip__body"/>
          <path d="M1 12H16M1 24H16M32 12H47M32 24H47M16 1V35M32 1V35" class="chip__lines"/>
          <rect x="18" y="10" width="12" height="16" class="chip__die"/>
          <path d="M20 13H28M20 16H28M20 19H28M20 22H28M22 11V25M26 11V25" class="chip__grid"/>
        </svg>
        <span>Access pass</span>
      </p>
      <p class="pass__name">${e(c.name)}</p>
      <p class="pass__role">${e(c.title)}</p>
      <dl class="pass__fields">
        <div><dt>ID</dt><dd><button type="button" class="pass__id glow" id="pass-id" aria-label="ID number ${e(c.idNumber)}">${e(c.idNumber)}</button></dd></div>
        <div><dt>Level</dt><dd>${e(S.clearance())}</dd></div>
        <div><dt>Base</dt><dd>${e(c.location)}</dd></div>
      </dl>
      <ul class="pass__links">${S.links()
        .map((l) => `<li>${S.linkHTML(l, { className: "pass__link", showHandle: true })}</li>`)
        .join("")}</ul>
      <button type="button" class="btn btn--small pass__back" id="idcard-unflip">${S.icon("arrow-counter-clockwise")}<span>Flip back</span></button>
    </div>`;
  S.flipCard({
    card: $("#idcard"),
    front: $("#idcard-front"),
    back: $("#idcard-back"),
    flipButton: $("#idcard-flip"),
    backButton: $("#idcard-unflip")
  });
  $("#idcard-flip").addEventListener("click", () => C1.achieve("flip"));

  // The model CPU fab line under the links.
  if (window.C1Fab) C1Fab.mount($("#fab-canvas"));

  // Live logic circuitry etched behind the access pass, running only while it is showing.
  if (window.C1Circuit) {
    C1Circuit.mount($("#pass-circuit"), {
      cell: [34, 26],
      alpha: 0.45,
      seed: 21,
      period: 2.6,
      labels: false,
      active: () => $("#idcard").classList.contains("is-flipped")
    });
  }

  // Clicking the ID seven times in a row opens the hidden credits page.
  let idClicks = 0;
  let idTimer = 0;
  $("#pass-id").addEventListener("click", (event) => {
    const btn = event.currentTarget;
    clearTimeout(idTimer);
    idTimer = setTimeout(() => {
      idClicks = 0;
    }, 900);
    idClicks++;
    btn.classList.remove("is-poked");
    void btn.offsetWidth;
    btn.classList.add("is-poked");
    const left = 7 - idClicks;
    if (left <= 0) {
      idClicks = 0;
      C1.toast(`${S.icon("film-strip")}<span>Access level: director. Rolling credits...</span>`);
      setTimeout(() => {
        location.href = "credits.html";
      }, 700);
    } else if (idClicks >= 3) {
      C1.toast(`${S.icon("fingerprint")}<span>You are ${left} ${left === 1 ? "step" : "steps"} away from something.</span>`);
    }
  });

  /* ---------- Project files ---------- */

  const tilesEl = $("#tiles");
  tilesEl.innerHTML = projects
    .map(
      (p) => `
      <li data-kind="${e(p.kind)}">
        <button type="button" class="tile" data-id="${e(p.id)}">
          <span class="tile__top"><span class="tile__no">${p.no}</span><span class="tile__lock" aria-hidden="true">${S.icon("lock-key")}${S.icon("lock-key-open")}</span></span>
          <span class="tile__icon" aria-hidden="true">${S.icon(p.icon)}</span>
          <span class="tile__name">${e(p.name)}</span>
          <span class="tile__hook">${e(p.short)}</span>
          <span class="tile__metric" aria-hidden="true">${e(p.metric.value)}</span>
          <span class="sr-only tile__state"></span>
        </button>
      </li>`
    )
    .join("");
  const tiles = [...tilesEl.querySelectorAll(".tile")];

  function refreshLocks() {
    tiles.forEach((t) => {
      const open = S.seen.has(t.dataset.id);
      t.classList.toggle("is-open", open);
      t.querySelector(".tile__state").textContent = open ? "(opened)" : "(locked, click to crack)";
    });
    applyFilter();
  }

  let filter = "all";
  function applyFilter() {
    [...tilesEl.children].forEach((li) => {
      const id = li.querySelector(".tile").dataset.id;
      li.hidden =
        (filter === "software" || filter === "hardware") ? li.dataset.kind !== filter :
        filter === "locked" ? S.seen.has(id) && !(selected && selected.id === id) : false;
    });
  }
  document.querySelectorAll(".filter").forEach((btn) =>
    btn.addEventListener("click", () => {
      filter = btn.dataset.filter;
      document.querySelectorAll(".filter").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      applyFilter();
    })
  );

  const caseBody = $("#case-body");
  const lock = $("#case-lock");
  const lockBar = $("#case-lock-bar");
  let crackTimer = 0;

  // The first file shown: the first one not cracked yet, or the first project.
  function firstPick() {
    return (projects.find((p) => !S.seen.has(p.id)) || projects[0]).id;
  }

  function renderCase(p) {
    stopAnim();
    const { prev, next } = S.neighbours(p.id);
    const linkBtn = p.link ? S.projectLinkHTML(p, { className: "btn btn--ghost", icon: "github-logo" }) : "";
    caseBody.innerHTML = `
      <header class="case__head">
        <span class="case__no">File ${p.no} of ${projects.length}</span>
        <span class="case__status case__status--${p.status === "active" ? "live" : "done"}">${S.icon(p.status === "active" ? "pulse" : "check-circle")}${p.status === "active" ? "Still building" : "Finished"}</span>
      </header>
      <div class="case__top">
        <div class="case__intro">
          <p class="case__kind">${S.icon(p.icon)}<span>${p.kind === "hardware" ? "Hardware" : "Software"} &middot; ${e(p.date)}</span></p>
          <h2 class="case__title" id="case-title">${e(p.name)}</h2>
          <p class="case__hook">${e(p.short)}</p>
          <div class="case__metric">
            <span class="case__metric-value" id="case-metric">${e(p.metric.value)}</span>
            <span class="case__metric-label">${e(p.metric.label)}</span>
          </div>
        </div>
        ${C1.animFigure(p)}
      </div>
      <p class="case__summary">${e(p.summary)}</p>
      <ul class="tags">${p.tags.map((t) => `<li>${e(t)}</li>`).join("")}</ul>
      <div class="case__actions">
        <a class="btn btn--big" href="${S.projectHref(p.id)}">${S.icon("folder-open")}<span>Open the full file</span></a>
        ${linkBtn}
      </div>
      <nav class="case__nav" aria-label="Neighbouring files">
        <button type="button" class="linkish" data-go="${e(prev.id)}">${S.icon("caret-left")}${e(prev.name)}</button>
        <button type="button" class="linkish" data-go="${e(next.id)}">${e(next.name)}${S.icon("caret-right")}</button>
      </nav>`;
    S.scramble($("#case-title"), p.name, { duration: 600 });
    S.countUp($("#case-metric"), p.metric.value, { duration: 900 });
    stopCurrent = C1.startAnim(caseBody, p);
  }

  caseBody.addEventListener("click", (event) => {
    const go = event.target.closest("[data-go]");
    if (go) select(go.dataset.go);
  });

  function select(id, opts) {
    const o = opts || {};
    const p = projects.find((x) => x.id === id);
    if (!p) return;
    selected = p;
    tiles.forEach((t) => {
      const on = t.dataset.id === id;
      t.classList.toggle("is-selected", on);
      if (on) t.setAttribute("aria-current", "true");
      else t.removeAttribute("aria-current");
      if (on && o.focus) t.focus();
      if (on) t.scrollIntoView({ block: "nearest", inline: "nearest" });
    });

    clearTimeout(crackTimer);
    const reveal = () => {
      lock.hidden = true;
      caseBody.hidden = false;
      renderCase(p);
      if (S.seen.mark(id)) C1.celebrate();
    };
    if (!S.seen.has(id) && !S.reducedMotion) {
      // A short "cracking" moment before the file opens, only the first time.
      stopAnim();
      caseBody.hidden = true;
      lock.hidden = false;
      lockBar.style.transition = "none";
      lockBar.style.width = "0%";
      requestAnimationFrame(() => {
        lockBar.style.transition = "width 0.7s steps(10)";
        lockBar.style.width = "100%";
      });
      crackTimer = setTimeout(reveal, 750);
    } else {
      reveal();
    }
  }
  C1.selectProject = (id) => {
    select(id);
    C1.views.show("projects");
  };

  function step(delta) {
    const visible = tiles.filter((t) => !t.closest("li").hidden).map((t) => t.dataset.id);
    const list = visible.length ? visible : projects.map((p) => p.id);
    const i = selected ? list.indexOf(selected.id) : -1;
    select(list[(i + delta + list.length) % list.length], { focus: true });
  }

  tilesEl.addEventListener("click", (event) => {
    const t = event.target.closest(".tile");
    if (t) select(t.dataset.id);
  });

  document.addEventListener("keydown", (event) => {
    if (S.isTyping(event) || C1.views.current !== "projects" || event.metaKey || event.ctrlKey || event.altKey) return;
    if (document.querySelector("dialog[open]")) return;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      event.preventDefault();
      step(1);
    } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      event.preventDefault();
      step(-1);
    } else if (event.key === "Enter" && selected && event.target === document.body) {
      location.href = S.projectHref(selected.id);
    }
  });

  $("#reset-btn").addEventListener("click", () => {
    S.seen.reset();
    C1.toast(`${S.icon("lock-key")}<span>All files locked again.</span>`);
    select(projects[0].id);
  });

  refreshLocks();
  S.seen.onChange(refreshLocks);
  ready = true;
  onViewReady(C1.views.current);

  /* ---------- Boot: BIOS power-on self test ---------- */

  const steps = [
    { s: "OK", t: "POST: memory test 16384K passed" },
    { s: "OK", t: "Mounting /dev/python (primary)" },
    { s: "OK", t: "Loading module three_body.sim (500,000 runs)" },
    { s: "OK", t: "Starting ollama.service (llama3.2, local)" },
    { s: "OK", t: "Probing ESP32 bus: 2 MCUs found" },
    { s: "WARN", t: "Light pollution detected over Bengaluru. Continuing." },
    { s: "OK", t: "Charging electrostatic capacitor bank" },
    { s: "OK", t: "Reached target portfolio.target" }
  ];
  const log = $("#boot-log");
  const bar = $("#boot-bar");
  const BOOT_MS = 2700;

  // The CPU die behind the boot screen idles, then computes in step with the boot.
  let bootStarted = 0;
  let bootCircuit = null;
  if (window.C1Circuit) {
    bootCircuit = C1Circuit.mount($("#boot-circuit"), {
      cell: [58, 40],
      alpha: 0.75,
      seed: 7,
      period: 3.4,
      labels: true,
      progress: () => (bootStarted ? Math.min(1, (performance.now() - bootStarted) / BOOT_MS) : null)
    });
  }

  S.boot({
    overlay: $("#boot"),
    app: $("#app"),
    startButton: $("#boot-start"),
    skipButton: $("#boot-skip"),
    steps,
    duration: BOOT_MS,
    exitMs: 380,
    focusTarget: $("#main"),
    onSkip() {
      if (bootCircuit) bootCircuit.stop();
    },
    onStart() {
      bootStarted = performance.now();
      setTimeout(() => bootCircuit && bootCircuit.stop(), BOOT_MS + 800);
    },
    renderStep(step, i, n) {
      const li = document.createElement("li");
      li.className = "boot__line";
      li.innerHTML = `<span class="boot__status boot__status--${step.s.toLowerCase()}">[${step.s === "OK" ? " OK " : step.s}]</span> ${e(step.t)}`;
      log.appendChild(li);
      bar.style.width = `${Math.round(((i + 1) / n) * 100)}%`;
      if (i === n - 1) C1.achieve("boot");
    }
  });
})();
