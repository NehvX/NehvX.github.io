/* Concept 1 (Hacker): the developer terminal view. A small command-line over site-config.js. */
(function () {
  "use strict";

  const S = window.Site;
  const C1 = window.C1;
  if (!S || !C1) return;
  const c = S.config;
  const e = S.esc;
  const $ = (sel) => document.querySelector(sel);
  const projects = S.projects();

  const out = $("#term-out");
  const input = $("#term-in");
  const form = $("#term-form");
  const user = "guest";
  const host = c.name.split(" ")[0].toLowerCase();
  const prompt = `${user}@${host}:~$`;
  $("#term-ps1").textContent = prompt;
  $("#term-title-bar").textContent = `${user}@${host}: ~`;

  const history = [];
  let histIndex = 0;
  let booted = false;

  /* ---------- Output helpers ---------- */

  function print(html, cls) {
    const line = document.createElement("div");
    line.className = "tl-line" + (cls ? " " + cls : "");
    line.innerHTML = html;
    out.appendChild(line);
    out.scrollTop = out.scrollHeight;
  }
  const blank = () => print("&nbsp;");
  const cmdLink = (cmd, label) => `<button type="button" class="tl-cmd" data-run="${e(cmd)}">${e(label || cmd)}</button>`;
  const pad = (s, n) => {
    const str = String(s);
    return str.length >= n ? str : str + " ".repeat(n - str.length);
  };
  const findProject = (arg) => {
    const a = String(arg || "").toLowerCase().trim();
    if (!a) return null;
    const n = parseInt(a, 10);
    if (!Number.isNaN(n) && String(n) === a.replace(/^0+/, "") ) return projects[n - 1] || null;
    return projects.find((p) => p.id === a) || projects.find((p) => p.name.toLowerCase().includes(a)) || null;
  };

  /* ---------- Commands ---------- */

  const commands = {
    help: {
      desc: "list every command",
      run() {
        print(`<span class="tl-h">Available commands</span> <span class="tl-dim">(click one or type it)</span>`);
        Object.entries(commands)
          .filter(([, v]) => !v.hidden)
          .forEach(([name, v]) => {
            const shown = name + (v.args ? " " + v.args : "");
            print(`  ${cmdLink(name, shown)}${" ".repeat(Math.max(1, 18 - shown.length))}<span class="tl-dim">${e(v.desc)}</span>`, "tl-pre");
          });
      }
    },
    whoami: {
      desc: "who I am, in one screen",
      run() {
        print(`<span class="tl-h">${e(c.name)}</span>  <span class="tl-amber">${e(c.title)}</span>`);
        print(`<span class="tl-dim">${e(c.tagline)} &middot; ${e(c.location)}</span>`);
        print(e(c.status));
        blank();
        c.bio.forEach((b) => print(e(b)));
      }
    },
    ls: {
      desc: "list all projects",
      run() {
        print(`<span class="tl-dim">${pad("#", 4)}${pad("STATUS", 10)}${pad("DATE", 22)}NAME</span>`, "tl-pre");
        projects.forEach((p) =>
          print(
            `${pad(p.no, 4)}<span class="${p.status === "active" ? "tl-amber" : "tl-ok"}">${pad(p.status === "active" ? "building" : "done", 10)}</span>${pad(p.date, 22)}${cmdLink("open " + p.no, p.name)}`,
            "tl-pre"
          )
        );
        print(`<span class="tl-dim">Run</span> open &lt;number or name&gt; <span class="tl-dim">for details, e.g.</span> ${cmdLink("open 1")}`);
      }
    },
    open: {
      args: "<n>",
      desc: "show one project in full",
      run(arg) {
        const p = findProject(arg);
        if (!p) {
          print(`open: no project matches "${e(arg || "")}". Try ${cmdLink("ls")} to see them.`, "tl-err");
          return;
        }
        print(`<span class="tl-h">[${p.no}] ${e(p.name)}</span>  <span class="tl-dim">${e(p.date)} &middot; ${p.kind} &middot; ${p.status === "active" ? "building" : "done"}</span>`);
        print(`<span class="tl-metric">${e(p.metric.value)}</span> <span class="tl-dim">${e(p.metric.label)}</span>`);
        print(e(p.summary));
        p.details.forEach((d) => print(`  <span class="tl-ok">-</span> ${e(d)}`));
        print(`<span class="tl-dim">tags:</span> ${p.tags.map(e).join(", ")}`);
        const links = [`<a href="${S.projectHref(p.id)}">full page</a>`];
        if (p.link && !S.isPlaceholder(p.link)) links.push(`<a href="${e(p.link)}" target="_blank" rel="noopener noreferrer">${e(p.linkLabel || "link")}</a>`);
        print(`<span class="tl-dim">links:</span> ${links.join(" &middot; ")}`);
        if (S.seen.mark(p.id)) {
          print(`<span class="tl-ok">[ file cracked: ${S.seen.count()}/${S.seen.total} ]</span>`);
          C1.celebrate();
        }
      }
    },
    skills: {
      desc: "languages, tools and hardware",
      run() {
        c.skills.forEach((g) => print(`<span class="tl-amber">${pad(g.group.toLowerCase().replace(/\s+/g, "_"), 12)}</span>${g.items.map(e).join(", ")}`, "tl-pre"));
      }
    },
    experience: {
      desc: "roles and things I have run",
      run() {
        c.experience.forEach((x) => {
          print(`<span class="tl-h">${e(x.role)}</span> @ <span class="tl-amber">${e(x.org)}</span> <span class="tl-dim">(${e(x.date)})</span>`);
          x.bullets.forEach((b) => print(`  <span class="tl-ok">-</span> ${e(b)}`));
        });
      }
    },
    education: {
      desc: "schools and certificates",
      run() {
        c.education.forEach((x) => print(`<span class="tl-h">${e(x.school)}</span> <span class="tl-dim">${e(x.detail)}, ${e(x.year)}</span>`));
        c.certifications.forEach((x) => print(`<span class="tl-ok">cert</span> ${e(x.name)} <span class="tl-dim">(${e(x.issuer)})</span>`));
      }
    },
    honors: {
      desc: "awards and extras",
      run() {
        c.honors.forEach((h) => print(`  <span class="tl-ok">*</span> ${e(h)}`));
      }
    },
    links: {
      desc: "GitHub, email and socials",
      run() {
        S.links().forEach((l) => {
          const target = l.placeholder
            ? `<span class="tl-dim">${e(l.url)} (not set yet)</span>`
            : `<a href="${e(l.url)}"${l.external ? ' target="_blank" rel="noopener noreferrer"' : ""}>${e(l.handle || l.url)}</a>`;
          print(`<span class="tl-amber">${pad(l.label.toLowerCase(), 10)}</span>${target}`, "tl-pre");
        });
      }
    },
    contact: {
      desc: "open the message form",
      run() {
        print("Opening the message form...");
        if (C1.contact) C1.contact.open();
      }
    },
    neofetch: {
      desc: "system summary, developer style",
      run() {
        const art = [" __   __ _   ", " \\ \\ / //_\\  ", "  \\ V // _ \\ ", "   \\_//_/ \\_\\", "             "];
        const info = [
          `<span class="tl-h">${user}@${host}</span>`,
          `<span class="tl-amber">name</span>     ${e(c.name)}`,
          `<span class="tl-amber">role</span>     ${e(c.title)}`,
          `<span class="tl-amber">base</span>     ${e(c.location)}`,
          `<span class="tl-amber">projects</span> ${projects.length} (${S.seen.count()} cracked)`,
          `<span class="tl-amber">stack</span>    ${e(c.skills[0].items.slice(0, 3).join(", "))}`
        ];
        info.forEach((line, i) => print(`<span class="tl-ok">${e(art[i] || " ".repeat(13))}</span>  ${line}`, "tl-pre"));
      }
    },
    progress: {
      desc: "how many project files you have cracked",
      run() {
        const n = S.seen.count();
        const bar = "#".repeat(n) + ".".repeat(S.seen.total - n);
        print(`[${bar}] ${n}/${S.seen.total} files cracked`, "tl-pre");
      }
    },
    history: {
      desc: "commands you have typed",
      run() {
        if (!history.length) print("<span class='tl-dim'>No history yet.</span>");
        history.forEach((h, i) => print(`${pad(i + 1, 4)}${e(h)}`, "tl-pre"));
      }
    },
    achievements: {
      desc: "show the achievements you have unlocked",
      run() {
        print("Opening achievements...");
        C1.openAchievements();
      }
    },
    clear: {
      desc: "clear the screen",
      run() {
        out.innerHTML = "";
      }
    },
    exit: {
      desc: "leave the terminal",
      run() {
        print("Bye. Back to the About page.");
        setTimeout(() => C1.views.show("about"), 300);
      }
    },
    date: { hidden: true, desc: "", run: () => print(new Date().toString()) },
    pwd: { hidden: true, desc: "", run: () => print(`/home/${user}`) },
    echo: { hidden: true, desc: "", run: (arg) => print(e(arg || "")) },
    sudo: {
      hidden: true,
      desc: "",
      run: () => {
        print(`${user} is not in the sudoers file. This incident will be reported.`, "tl-err");
        C1.achieve("sudo");
      }
    },
    rm: { hidden: true, desc: "", run: () => print("Nice try.", "tl-err") }
  };

  const aliases = {
    about: "whoami", me: "whoami", projects: "ls", dir: "ls", cat: "open", show: "open",
    exp: "experience", work: "experience", edu: "education", school: "education",
    socials: "links", email: "links", github: "links", cls: "clear", quit: "exit", man: "help", "?": "help"
  };

  /* ---------- Running commands ---------- */

  function run(raw) {
    const text = raw.trim();
    print(`<span class="tl-ps1">${e(prompt)}</span> ${e(text)}`);
    if (!text) return;
    history.push(text);
    histIndex = history.length;
    C1.achieve("terminal");
    if (history.length >= 10) C1.achieve("power-user");
    const [first, ...rest] = text.split(/\s+/);
    const name = first.toLowerCase();
    const key = commands[name] ? name : aliases[name];
    if (!key) {
      print(`${e(first)}: command not found. Type ${cmdLink("help")} to see what works.`, "tl-err");
      return;
    }
    commands[key].run(rest.join(" "));
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    run(input.value);
    input.value = "";
  });

  out.addEventListener("click", (event) => {
    const b = event.target.closest("[data-run]");
    if (b) {
      run(b.dataset.run);
      input.focus();
    }
  });

  // Clicking anywhere on the terminal (but not on a link or button) focuses the prompt.
  $("#term").addEventListener("click", (event) => {
    if (!event.target.closest("a, button") && !window.getSelection().toString()) input.focus();
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (histIndex > 0) input.value = history[--histIndex];
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      histIndex = Math.min(history.length, histIndex + 1);
      input.value = history[histIndex] || "";
    } else if (event.key === "Tab") {
      // Complete command names, or project ids after "open".
      event.preventDefault();
      const value = input.value;
      const parts = value.split(/\s+/);
      if (parts.length <= 1) {
        const matches = Object.keys(commands).filter((k) => !commands[k].hidden && k.startsWith(value.toLowerCase()));
        if (matches.length === 1) input.value = matches[0] + " ";
        else if (matches.length > 1) print(matches.join("  "), "tl-dim tl-pre");
      } else if (["open", "cat", "show"].includes(parts[0].toLowerCase())) {
        const partial = parts.slice(1).join(" ").toLowerCase();
        const matches = projects.map((p) => p.id).filter((id) => id.startsWith(partial));
        if (matches.length === 1) input.value = `${parts[0]} ${matches[0]}`;
        else if (matches.length > 1) print(matches.join("  "), "tl-dim tl-pre");
      }
    } else if (event.key === "l" && event.ctrlKey) {
      event.preventDefault();
      out.innerHTML = "";
    }
  });

  /* ---------- Welcome ---------- */

  function welcome() {
    if (booted) return;
    booted = true;
    print(`<span class="tl-dim">Last login: ${new Date().toDateString()} on ttys001</span>`);
    commands.neofetch.run();
    blank();
    print(`Welcome. This terminal is for developers. Type ${cmdLink("help")} to list commands, or try ${cmdLink("ls")} and ${cmdLink("open 1")}.`);
  }

  C1.onView = function (name) {
    if (name !== "terminal") return;
    welcome();
    setTimeout(() => input.focus({ preventScroll: true }), 60);
  };
  if (C1.views && C1.views.current === "terminal") C1.onView("terminal");
})();
