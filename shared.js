/* Concept 1 (Hacker): pieces used by both the home page and project pages. */
(function () {
  "use strict";

  const S = window.Site;
  if (!S) return;
  const c = S.config;
  S.iconClass = "ph-bold";
  S.fillYear();

  const $ = (sel) => document.querySelector(sel);
  const C1 = (window.C1 = {});

  /* ---------- Logo with a glitch on hover ---------- */

  const logo = $("#logo");
  if (logo) {
    logo.innerHTML = `<span class="logo__mark" aria-hidden="true">${S.esc(c.initials)}</span><span class="logo__name" data-text="${S.esc(c.name)}">${S.esc(c.name)}</span>`;
  }

  /* ---------- Files-cracked meter ---------- */

  C1.updateMeter = function () {
    const count = $("#meter-count");
    if (!count) return;
    const n = S.seen.count();
    count.textContent = `${n}/${S.seen.total}`;
    $("#meter-bar").style.width = `${(n / S.seen.total) * 100}%`;
    $("#meter").classList.toggle("is-complete", n === S.seen.total);
  };
  S.seen.onChange(C1.updateMeter);
  C1.updateMeter();

  /* ---------- Toast for little rewards ---------- */

  // Toasts queue up so two rewards in a row are both seen.
  const toastQueue = [];
  let toastBusy = false;
  function nextToast() {
    if (toastBusy || !toastQueue.length) return;
    toastBusy = true;
    let el = $("#toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "toast";
      el.className = "toast";
      el.setAttribute("role", "status");
      document.body.appendChild(el);
    }
    const item = toastQueue.shift();
    el.className = "toast" + (item.kind ? " toast--" + item.kind : "");
    el.innerHTML = item.html;
    requestAnimationFrame(() => el.classList.add("is-on"));
    setTimeout(() => {
      el.classList.remove("is-on");
      setTimeout(() => {
        toastBusy = false;
        nextToast();
      }, 260);
    }, 2400);
  }
  C1.toast = function (html, kind) {
    toastQueue.push({ html, kind });
    nextToast();
  };

  C1.celebrate = function () {
    const n = S.seen.count();
    if (n >= 1) C1.achieve("first-file");
    if (n >= Math.ceil(S.seen.total / 2)) C1.achieve("half-files");
    if (n === S.seen.total) {
      C1.achieve("all-files");
      C1.toast(`${S.icon("trophy")}<span>All ${n} files cracked. You are officially a hacker.</span>`);
    } else if (n === 1) C1.toast(`${S.icon("lock-key-open")}<span>First file cracked. ${S.seen.total - 1} to go.</span>`);
  };

  /* ---------- Achievements ---------- */

  const ACHIEVEMENTS = [
    { id: "boot", icon: "power", title: "Powered on", desc: "Ran the boot sequence.", hint: "Watch the intro all the way through." },
    { id: "flip", icon: "identification-card", title: "Show me your papers", desc: "Flipped the ID card.", hint: "Something on the About page turns over." },
    { id: "first-file", icon: "lock-key-open", title: "First crack", desc: "Cracked your first project file.", hint: "Open a project file." },
    { id: "half-files", icon: "lightning", title: "Halfway in", desc: "Cracked half of the project files.", hint: "Keep cracking files." },
    { id: "all-files", icon: "crown", title: "Root access", desc: "Cracked every project file.", hint: "Crack them all." },
    { id: "terminal", icon: "terminal-window", title: "Hello, world", desc: "Ran a command in the terminal.", hint: "Developers have their own tab." },
    { id: "power-user", icon: "keyboard", title: "Power user", desc: "Ran 10 commands in the terminal.", hint: "Keep typing in the terminal." },
    { id: "sudo", icon: "warning-octagon", title: "Nice try", desc: "Asked the terminal for superpowers.", hint: "What do admins type?", secret: true },
    { id: "konami", icon: "game-controller", title: "Old school", desc: "Entered the Konami code.", hint: "Up, up, down, down...", secret: true },
    { id: "credits", icon: "film-strip", title: "Roll credits", desc: "Found the hidden credits.", hint: "My ID number wants your attention. Lots of it.", secret: true }
  ];
  const achKey = "ach:" + location.pathname.replace(/[^/]*$/, "");
  const readAch = () => {
    try {
      return new Set(JSON.parse(localStorage.getItem(achKey) || "[]"));
    } catch (err) {
      return new Set();
    }
  };

  function updateAchCount() {
    const el = $("#ach-count");
    if (el) el.textContent = `${readAch().size}/${ACHIEVEMENTS.length}`;
  }

  /** Unlocks an achievement once, with a toast. */
  C1.achieve = function (id) {
    const got = readAch();
    const a = ACHIEVEMENTS.find((x) => x.id === id);
    if (!a || got.has(id)) return;
    got.add(id);
    try {
      localStorage.setItem(achKey, JSON.stringify([...got]));
    } catch (err) {
      /* storage unavailable */
    }
    updateAchCount();
    C1.toast(`${S.icon(a.icon)}<span><small>Achievement unlocked</small>${S.esc(a.title)}</span>`, "ach");
  };
  updateAchCount();

  let achDialog = null;
  function openAchievements() {
    if (!achDialog) {
      achDialog = document.createElement("dialog");
      achDialog.className = "cf achd";
      achDialog.setAttribute("aria-labelledby", "achd-title");
      document.body.appendChild(achDialog);
      achDialog.addEventListener("click", (event) => {
        if (event.target === achDialog || event.target.closest("[data-close-ach]")) achDialog.close();
      });
    }
    const got = readAch();
    achDialog.innerHTML = `
      <div class="cf__panel">
        <div class="cf__head">
          <h2 class="cf__title" id="achd-title">${S.icon("trophy")}<span>Achievements ${got.size}/${ACHIEVEMENTS.length}</span></h2>
          <button type="button" class="cf__close" data-close-ach aria-label="Close achievements">${S.icon("x")}</button>
        </div>
        <ul class="achd__list">
          ${ACHIEVEMENTS.map((a) => {
            const on = got.has(a.id);
            return `<li class="achd__item${on ? " is-on" : ""}">
              <span class="achd__icon">${S.icon(on ? a.icon : "lock-simple")}</span>
              <span><strong>${on || !a.secret ? S.esc(a.title) : "Secret"}</strong><small>${S.esc(on ? a.desc : a.hint)}</small></span>
            </li>`;
          }).join("")}
        </ul>
      </div>`;
    achDialog.showModal();
  }
  const achBtn = $("#ach-btn");
  if (achBtn) achBtn.addEventListener("click", openAchievements);
  C1.openAchievements = openAchievements;

  /* ---------- Konami code ---------- */

  const konami = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
  let konamiPos = 0;
  document.addEventListener("keydown", (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    konamiPos = key === konami[konamiPos] ? konamiPos + 1 : key === konami[0] ? 1 : 0;
    if (konamiPos === konami.length) {
      konamiPos = 0;
      C1.rainBoost = 6;
      document.documentElement.classList.add("is-overdrive");
      C1.achieve("konami");
      C1.toast(`${S.icon("game-controller")}<span>Overdrive mode. The rain is real now.</span>`);
      setTimeout(() => {
        C1.rainBoost = 1;
        document.documentElement.classList.remove("is-overdrive");
      }, 12000);
    }
  });

  /* ---------- Project animations ---------- */

  /** Markup for a project's small looping animation. */
  C1.animFigure = function (p) {
    if (!window.C1Anim || !window.C1Anim.has(p.id)) return "";
    return `
      <figure class="anim">
        <canvas class="anim__canvas" data-anim="${S.esc(p.id)}" role="img" aria-label="${S.esc(window.C1Anim.label(p.id))}"></canvas>
        <figcaption class="anim__cap"><span class="anim__dot" aria-hidden="true"></span>Live preview</figcaption>
      </figure>`;
  };

  /** Starts the animation inside root. Returns a stop function. */
  C1.startAnim = function (root, p) {
    const canvas = root.querySelector("[data-anim]");
    if (!canvas || !window.C1Anim) return () => {};
    return window.C1Anim.mount(canvas, p.id);
  };

  /* ---------- Matrix rain ---------- */

  const canvas = $("#rain");
  if (canvas && !S.reducedMotion) {
    const ctx = canvas.getContext("2d");
    const glyphs = "01アイウエオカキクケコサシスセソABCDEF#$%<>";
    const size = 16;
    let cols = [];
    let last = 0;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      cols = Array.from({ length: Math.ceil(canvas.width / size) }, () => Math.random() * -50);
    };
    resize();
    window.addEventListener("resize", resize);
    if (!C1.rainBoost) C1.rainBoost = 1;
    const draw = (now) => {
      requestAnimationFrame(draw);
      if (document.hidden || now - last < 60 / C1.rainBoost) return;
      last = now;
      ctx.fillStyle = "rgba(3, 6, 3, 0.16)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.font = `${size}px VT323, monospace`;
      cols.forEach((y, i) => {
        const ch = glyphs[(Math.random() * glyphs.length) | 0];
        ctx.fillStyle = Math.random() > 0.96 ? "#d7ffe2" : "#2bd46a";
        ctx.fillText(ch, i * size, y * size);
        cols[i] = y * size > canvas.height && Math.random() > 0.975 ? 0 : y + 1;
      });
    };
    requestAnimationFrame(draw);
  }

  /* ---------- Contact and replay ---------- */

  C1.contact = S.mountContact({
    title: "Send me a message",
    titleIcon: "chat-teardrop-text",
    intro: "Goes straight to my inbox. I reply by email.",
    labels: { name: "Your name", email: "Your email", message: "Your message" },
    placeholders: { name: "Ada Lovelace", email: "ada@example.com", message: "Hi Vihaan, ..." },
    submitLabel: "Send",
    submitIcon: "paper-plane-tilt",
    cancelLabel: "Cancel"
  });

  const replay = $("#replay");
  if (replay) replay.addEventListener("click", S.replayIntro);
})();
