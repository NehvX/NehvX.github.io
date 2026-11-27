/* Concept 1 (Hacker): one project's full file, with next/previous navigation. */
(function () {
  "use strict";

  const S = window.Site;
  const C1 = window.C1;
  if (!S || !C1) return;
  const e = S.esc;
  const $ = (sel) => document.querySelector(sel);
  const card = $("#dossier");
  const p = S.currentProject();

  if (!p) {
    document.title = "File not found";
    card.innerHTML = `
      <h1 class="case__title">File not found</h1>
      <p class="case__hook">That file does not exist. It may have been moved.</p>
      <a class="btn btn--big" href="index.html#projects">${S.icon("arrow-left")}<span>Back to all files</span></a>`;
    return;
  }

  document.title = `${p.name} | ${S.config.name}`;
  const total = S.seen.total;
  const { prev, next } = S.neighbours(p.id);

  card.innerHTML = `
    <svg class="dossier__trace" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <rect x="0.5" y="0.5" width="99" height="99" pathLength="1"/>
    </svg>
    <header class="case__head">
      <span class="case__no">File ${p.no} of ${total}</span>
      <span class="case__status case__status--${p.status === "active" ? "live" : "done"}">${S.icon(p.status === "active" ? "pulse" : "check-circle")}${p.status === "active" ? "Still building" : "Finished"}</span>
    </header>
    <div class="case__top">
      <div class="case__intro">
        <p class="case__kind">${S.icon(p.icon)}<span>${p.kind === "hardware" ? "Hardware" : "Software"} &middot; ${e(p.date)}</span></p>
        <h1 class="case__title dossier__title" id="title">${e(p.name)}</h1>
        <p class="case__hook">${e(p.short)}</p>
      </div>
      ${C1.animFigure(p)}
    </div>
    <div class="dossier__grid">
      <div class="case__metric case__metric--big">
        <span class="case__metric-value" id="metric">${e(p.metric.value)}</span>
        <span class="case__metric-label">${e(p.metric.label)}</span>
      </div>
      <p class="case__summary dossier__summary">${e(p.summary)}</p>
    </div>
    <h2 class="sub">${S.icon("magnifying-glass")}What is inside this file</h2>
    <ol class="evidence">${p.details.map((d, i) => `<li style="--i:${i}"><span class="evidence__no" aria-hidden="true">${String(i + 1).padStart(2, "0")}</span><span>${e(d)}</span></li>`).join("")}</ol>
    <ul class="tags">${p.tags.map((t) => `<li>${e(t)}</li>`).join("")}</ul>
    ${p.link ? `<div class="case__actions">${S.projectLinkHTML(p, { className: "btn btn--big", icon: "github-logo" })}</div>` : ""}`;

  $("#pager").innerHTML = `
    <a class="pager__link" href="${S.projectHref(prev.id)}" rel="prev">${S.icon("arrow-left")}<span><small>Previous file</small>${e(prev.name)}</span></a>
    <a class="btn btn--small" href="index.html#projects">${S.icon("squares-four")}<span>All files</span></a>
    <a class="pager__link pager__link--next" href="${S.projectHref(next.id)}" rel="next"><span><small>Next file</small>${e(next.name)}</span>${S.icon("arrow-right")}</a>`;

  S.scramble($("#title"), p.name, { duration: 800 });
  S.countUp($("#metric"), p.metric.value, { duration: 1100 });
  if (S.seen.mark(p.id)) C1.celebrate();

  C1.startAnim(card, p);

  document.addEventListener("keydown", (event) => {
    if (S.isTyping(event) || document.querySelector("dialog[open]")) return;
    if (event.key === "ArrowRight") location.href = S.projectHref(next.id);
    if (event.key === "ArrowLeft") location.href = S.projectHref(prev.id);
  });
})();
