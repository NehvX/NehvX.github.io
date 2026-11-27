/*
 * Concept 1 (Hacker): a model CPU whose die is being fabricated.
 * One chip stays on screen: a fab head scans down the die and "prints" the
 * floorplan (four cores, cache, memory controller, ring bus) line by line.
 * Once the die is complete the chip powers up and data runs between the cores.
 * C1Fab.mount(canvas) returns a stop function.
 */
(function () {
  "use strict";

  const G = "#39ff7a";
  const A = "#ffc44d";
  const C = "#5ef2ff";
  const F = "#cff7d8";
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const PRINT = 4.6; // seconds spent printing the die
  const RUN = 4; // seconds running once complete
  const FADE = 0.6; // seconds wiping back to a blank die
  const LOOP = PRINT + RUN + FADE;

  // Floorplan in die coordinates (0..1).
  const BLOCKS = [
    { name: "CORE 0", x: 0.05, y: 0.06, w: 0.27, h: 0.38, kind: "core" },
    { name: "CORE 1", x: 0.36, y: 0.06, w: 0.27, h: 0.38, kind: "core" },
    { name: "L3 CACHE", x: 0.67, y: 0.06, w: 0.28, h: 0.38, kind: "cache" },
    { name: "CORE 2", x: 0.05, y: 0.56, w: 0.27, h: 0.38, kind: "core" },
    { name: "CORE 3", x: 0.36, y: 0.56, w: 0.27, h: 0.38, kind: "core" },
    { name: "MEM CTRL", x: 0.67, y: 0.56, w: 0.28, h: 0.38, kind: "io" }
  ];

  function rng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  // The finished die is drawn once, offscreen, then revealed by the fab head.
  function drawDie(size, dpr) {
    const off = document.createElement("canvas");
    off.width = Math.round(size * dpr);
    off.height = Math.round(size * dpr);
    const ctx = off.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const r = rng(27);
    const S = (v) => v * size;

    ctx.fillStyle = "#061309";
    ctx.fillRect(0, 0, size, size);

    // Fine transistor texture over the whole die.
    ctx.fillStyle = "rgba(57, 255, 122, 0.07)";
    for (let y = 0; y < size; y += 3) {
      for (let x = (y / 3) % 2 ? 1.5 : 0; x < size; x += 3) {
        if (r() > 0.55) ctx.fillRect(x, y, 1, 1);
      }
    }

    BLOCKS.forEach((b) => {
      const x = S(b.x);
      const y = S(b.y);
      const w = S(b.w);
      const h = S(b.h);
      ctx.fillStyle = b.kind === "cache" ? "rgba(94, 242, 255, 0.1)" : b.kind === "io" ? "rgba(255, 196, 77, 0.1)" : "rgba(57, 255, 122, 0.1)";
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = b.kind === "cache" ? "rgba(94, 242, 255, 0.7)" : b.kind === "io" ? "rgba(255, 196, 77, 0.7)" : "rgba(57, 255, 122, 0.7)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

      if (b.kind === "cache") {
        // SRAM arrays: a dense regular grid.
        ctx.fillStyle = "rgba(94, 242, 255, 0.35)";
        for (let yy = y + 4; yy < y + h - 4; yy += 3) {
          for (let xx = x + 4; xx < x + w - 4; xx += 3) ctx.fillRect(xx, yy, 2, 2);
        }
        ctx.strokeStyle = "rgba(94, 242, 255, 0.6)";
        ctx.beginPath();
        ctx.moveTo(x + w / 2, y + 3);
        ctx.lineTo(x + w / 2, y + h - 3);
        ctx.stroke();
      } else if (b.kind === "core") {
        // Inside a core: ALU, FPU, decoder and L1, as random-ish logic.
        const subs = [[0.08, 0.1, 0.4, 0.35], [0.54, 0.1, 0.38, 0.35], [0.08, 0.52, 0.84, 0.18], [0.08, 0.76, 0.84, 0.16]];
        subs.forEach(([sx, sy, sw, sh], i) => {
          const bx = x + sx * w;
          const by = y + sy * h;
          const bw = sw * w;
          const bh = sh * h;
          ctx.strokeStyle = "rgba(207, 247, 216, 0.35)";
          ctx.strokeRect(bx, by, bw, bh);
          ctx.fillStyle = i === 3 ? "rgba(94, 242, 255, 0.35)" : "rgba(57, 255, 122, 0.4)";
          for (let k = 0; k < bw * bh * 0.05; k++) {
            ctx.fillRect(bx + 1 + r() * (bw - 3), by + 1 + r() * (bh - 3), 1 + r() * 2.5, 1);
          }
        });
      } else {
        // Memory controller: PHY lanes.
        ctx.strokeStyle = "rgba(255, 196, 77, 0.55)";
        for (let k = 0; k < 7; k++) {
          const yy = y + 6 + (k * (h - 12)) / 6;
          ctx.beginPath();
          ctx.moveTo(x + 4, yy);
          ctx.lineTo(x + w - 4, yy);
          ctx.stroke();
        }
      }
      ctx.fillStyle = "rgba(207, 247, 216, 0.75)";
      ctx.font = `${Math.max(6, size / 30)}px 'JetBrains Mono', monospace`;
      ctx.fillText(b.name, x + 3, y + h - 3);
    });

    // Ring bus joining everything.
    ctx.strokeStyle = "rgba(255, 196, 77, 0.75)";
    ctx.lineWidth = 2;
    ctx.strokeRect(S(0.03), S(0.47), S(0.94), S(0.06));

    // I/O pad ring around the die edge.
    ctx.fillStyle = "rgba(255, 196, 77, 0.6)";
    for (let k = 0.04; k < 0.97; k += 0.06) {
      ctx.fillRect(S(k), 1, 3, 2);
      ctx.fillRect(S(k), size - 3, 3, 2);
      ctx.fillRect(1, S(k), 2, 3);
      ctx.fillRect(size - 3, S(k), 2, 3);
    }
    return off;
  }

  const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  function mount(canvas) {
    const ctx = canvas.getContext("2d");
    let w = 0;
    let h = 0;
    let dpr = 1;
    let die = null;
    let geo = null;
    const sparks = [];

    const size = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width || 280;
      h = rect.height || 250;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const pkg = Math.min(w * 0.78, h - 46);
      const px = (w - pkg) / 2;
      const py = 18;
      const ds = pkg * 0.7;
      geo = { pkg, px, py, ds, dx: px + (pkg - ds) / 2, dy: py + (pkg - ds) / 2 };
      die = drawDie(ds, dpr);
    };

    function drawPackage() {
      const { pkg, px, py } = geo;
      // Substrate and pins.
      ctx.fillStyle = "rgba(255, 196, 77, 0.08)";
      ctx.strokeStyle = "rgba(255, 196, 77, 0.65)";
      ctx.lineWidth = 1.2;
      ctx.fillRect(px, py, pkg, pkg);
      ctx.strokeRect(px, py, pkg, pkg);
      ctx.fillStyle = A;
      const n = 10;
      for (let i = 0; i < n; i++) {
        const o = pkg * (0.08 + (i * 0.84) / (n - 1));
        ctx.fillRect(px + o - 1.5, py - 6, 3, 6);
        ctx.fillRect(px + o - 1.5, py + pkg, 3, 6);
        ctx.fillRect(px - 6, py + o - 1.5, 6, 3);
        ctx.fillRect(px + pkg, py + o - 1.5, 6, 3);
      }
      // Orientation mark.
      ctx.beginPath();
      ctx.moveTo(px + 5, py + 5);
      ctx.lineTo(px + 14, py + 5);
      ctx.lineTo(px + 5, py + 14);
      ctx.fill();
      // Bond wires from substrate to die.
      ctx.strokeStyle = "rgba(255, 196, 77, 0.35)";
      ctx.lineWidth = 0.7;
      const { dx, dy, ds } = geo;
      for (let i = 0; i < 8; i++) {
        const f = 0.1 + i * 0.115;
        ctx.beginPath();
        ctx.moveTo(px + pkg * f, py + 4);
        ctx.lineTo(dx + ds * f, dy);
        ctx.moveTo(px + pkg * f, py + pkg - 4);
        ctx.lineTo(dx + ds * f, dy + ds);
        ctx.moveTo(px + 4, py + pkg * f);
        ctx.lineTo(dx, dy + ds * f);
        ctx.moveTo(px + pkg - 4, py + pkg * f);
        ctx.lineTo(dx + ds, dy + ds * f);
        ctx.stroke();
      }
    }

    function render(t) {
      if (!geo) return;
      const T = t % LOOP;
      const { dx, dy, ds } = geo;
      ctx.clearRect(0, 0, w, h);
      drawPackage();

      // Blank wafer-grey die underneath.
      ctx.fillStyle = "#0b120d";
      ctx.fillRect(dx, dy, ds, ds);
      ctx.strokeStyle = "rgba(207, 247, 216, 0.35)";
      ctx.strokeRect(dx, dy, ds, ds);

      const printing = T < PRINT;
      const fading = T > PRINT + RUN;
      const reveal = printing ? clamp(T / PRINT, 0, 1) : 1;
      const scanY = dy + reveal * ds;

      // The printed part of the die.
      ctx.save();
      ctx.globalAlpha = fading ? 1 - (T - PRINT - RUN) / FADE : 1;
      ctx.beginPath();
      ctx.rect(dx, dy, ds, Math.max(0, scanY - dy));
      ctx.clip();
      ctx.drawImage(die, dx, dy, ds, ds);
      ctx.restore();

      if (printing) {
        // Fab head: a gantry with a hot write beam that zig-zags across the line.
        const beamX = dx + ((Math.sin(T * 9) + 1) / 2) * ds;
        ctx.save();
        ctx.shadowColor = C;
        ctx.shadowBlur = 10;
        ctx.strokeStyle = C;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(dx - 8, scanY);
        ctx.lineTo(dx + ds + 8, scanY);
        ctx.stroke();
        ctx.fillStyle = "#e9fdff";
        ctx.fillRect(beamX - 4, scanY - 5, 8, 5);
        ctx.fillStyle = "rgba(94, 242, 255, 0.35)";
        ctx.beginPath();
        ctx.moveTo(beamX - 3, geo.py - 4);
        ctx.lineTo(beamX + 3, geo.py - 4);
        ctx.lineTo(beamX + 1, scanY);
        ctx.lineTo(beamX - 1, scanY);
        ctx.fill();
        ctx.restore();
        if (Math.random() < 0.8) sparks.push({ x: beamX, y: scanY, vx: (Math.random() - 0.5) * 2.2, vy: -Math.random() * 1.8, life: 1 });
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.12;
        s.life -= 0.05;
        if (s.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.fillStyle = `rgba(255, 196, 77, ${s.life})`;
        ctx.fillRect(s.x, s.y, 1.6, 1.6);
      }

      // Running: cores flicker with activity and packets race around the ring bus.
      if (!printing && !fading) {
        const on = clamp((T - PRINT) / 0.4, 0, 1);
        BLOCKS.forEach((b, i) => {
          const load = 0.5 + 0.5 * Math.sin(t * (3 + i) + i * 2);
          ctx.fillStyle = b.kind === "core" ? `rgba(57, 255, 122, ${0.18 * load * on})` : `rgba(94, 242, 255, ${0.1 * load * on})`;
          ctx.fillRect(dx + b.x * ds, dy + b.y * ds, b.w * ds, b.h * ds);
        });
        const rx = dx + 0.03 * ds;
        const ry = dy + 0.47 * ds;
        const rw = 0.94 * ds;
        const rh = 0.06 * ds;
        const per = 2 * (rw + rh);
        ctx.save();
        ctx.shadowColor = A;
        ctx.shadowBlur = 8;
        ctx.fillStyle = A;
        for (let k = 0; k < 6; k++) {
          let d = (t * 90 + (k * per) / 6) % per;
          let x;
          let y;
          if (d < rw) {
            x = rx + d;
            y = ry;
          } else if ((d -= rw) < rh) {
            x = rx + rw;
            y = ry + d;
          } else if ((d -= rh) < rw) {
            x = rx + rw - d;
            y = ry + rh;
          } else {
            d -= rw;
            x = rx;
            y = ry + rh - d;
          }
          ctx.fillRect(x - 2, y - 2, 4, 4);
        }
        ctx.restore();
        ctx.save();
        ctx.shadowColor = G;
        ctx.shadowBlur = 12 * on;
        ctx.strokeStyle = `rgba(57, 255, 122, ${on})`;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(dx - 1, dy - 1, ds + 2, ds + 2);
        ctx.restore();
      }

      // Caption.
      ctx.font = "10px 'JetBrains Mono', monospace";
      ctx.textAlign = "left";
      ctx.fillStyle = G;
      const status = printing
        ? `fabricating die ${String(Math.round(reveal * 100)).padStart(3, " ")}%`
        : fading
          ? "next wafer..."
          : `running  4 cores  ${(3 + 0.2 * Math.sin(t * 2)).toFixed(1)} GHz`;
      ctx.fillText(`VA-27  ${status}`, 8, h - 10);
    }

    size();
    if (reduceQuery.matches) {
      render(PRINT + 1);
      return () => {};
    }
    let raf = 0;
    let stopped = false;
    const start = performance.now();
    const frame = (now) => {
      if (stopped) return;
      raf = requestAnimationFrame(frame);
      if (document.hidden || !canvas.getClientRects().length) return;
      render((now - start) / 1000);
    };
    raf = requestAnimationFrame(frame);
    const ro = "ResizeObserver" in window ? new ResizeObserver(size) : null;
    if (ro) ro.observe(canvas);
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      if (ro) ro.disconnect();
    };
  }

  window.C1Fab = { mount };
})();
