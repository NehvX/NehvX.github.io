/*
 * Concept 1 (Hacker): a procedurally generated logic circuit on a silicon die.
 *
 * Draws columns of real logic gates (AND, OR, XOR, NAND, NOR, NOT, D flip-flops)
 * on standard-cell rows between VDD and GND rails, wired Manhattan-style like a
 * CPU datapath, inside a die with a seal ring, bond pads and a block of
 * transistor-level layout (diffusion, polysilicon, metal and contacts).
 * The circuit is evaluated for real: random input bits feed the first column,
 * and a wavefront sweeps across, lighting wires that carry a 1.
 *
 * C1Circuit.mount(canvas, options) returns a controller with stop().
 *   options.cell       [width, height] of one gate cell in px
 *   options.alpha      overall opacity of the drawing
 *   options.seed       layout seed
 *   options.period     seconds for one ambient sweep
 *   options.progress   function returning 0..1 to drive the wavefront, or null for ambient
 *   options.labels     show block labels (ALU, REG, CLK...)
 *   options.active     optional function; drawing pauses while it returns false
 */
(function () {
  "use strict";

  const G = "#39ff7a";
  const A = "#ffc44d";
  const C = "#5ef2ff";
  const DIM = "rgba(57, 255, 122, 0.16)";
  const GATE = "rgba(207, 247, 216, 0.38)";
  const TAU = Math.PI * 2;

  function rng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  const TYPES = ["AND", "OR", "XOR", "NAND", "NOR", "XOR", "AND", "NOT", "DFF"];
  const EVAL = {
    AND: (a, b) => a & b,
    OR: (a, b) => a | b,
    XOR: (a, b) => a ^ b,
    NAND: (a, b) => 1 - (a & b),
    NOR: (a, b) => 1 - (a | b),
    NOT: (a) => 1 - a,
    DFF: (a) => a
  };

  /* ---------- Layout ---------- */

  function build(w, h, o) {
    const r = rng(o.seed || 7);
    const [cw, ch] = o.cell;
    const margin = Math.max(10, Math.min(w, h) * 0.035);
    const padBand = 16;
    const left = margin + padBand + 26;
    const top = margin + padBand + 14;
    const right = w - margin - padBand - 10;
    const bottom = h - margin - padBand - 10;
    const cols = Math.max(2, Math.floor((right - left) / cw));
    const rows = Math.max(2, Math.floor((bottom - top) / ch));
    const gw = Math.min(26, cw * 0.42);
    const gh = Math.min(18, ch * 0.5);

    const pins = [];
    for (let i = 0; i < rows; i++) pins.push({ x: left - 18, y: top + i * ch + ch / 2, val: 0, isPin: true });

    // Leave room for the transistor layout block in the bottom-right corner.
    const blockCols = cols > 6 && rows > 4 ? 3 : 0;
    const blockRows = blockCols ? 2 : 0;

    const columns = [];
    const gates = [];
    for (let c = 0; c < cols; c++) {
      const col = [];
      for (let rr = 0; rr < rows; rr++) {
        const inBlock = c >= cols - blockCols && rr >= rows - blockRows;
        if (inBlock || r() > 0.84) {
          col.push(null);
          continue;
        }
        const g = {
          c,
          r: rr,
          type: TYPES[Math.floor(r() * TYPES.length)],
          x: left + c * cw + cw * 0.38,
          y: top + rr * ch + ch / 2,
          w: gw,
          h: gh,
          ins: [],
          val: 0
        };
        col.push(g);
        gates.push(g);
      }
      columns.push(col);
    }

    // Wires: each input comes from a nearby gate in an earlier column, or a pin.
    const wires = [];
    let wi = 0;
    gates.forEach((g) => {
      const n = g.type === "NOT" || g.type === "DFF" ? 1 : 2;
      for (let k = 0; k < n; k++) {
        let src = null;
        for (let tries = 0; tries < 6 && !src; tries++) {
          const back = g.c === 0 ? 0 : 1 + (r() < 0.25 && g.c > 1 ? 1 : 0);
          if (g.c - back < 0 || back === 0) break;
          const rr = Math.max(0, Math.min(rows - 1, g.r + Math.round((r() - 0.5) * 4)));
          src = columns[g.c - back][rr];
        }
        if (!src) src = pins[Math.max(0, Math.min(rows - 1, g.r + Math.round((r() - 0.5) * 2)))];
        const sx = src.isPin ? src.x + 4 : src.x + src.w + (src.type === "NAND" || src.type === "NOR" || src.type === "NOT" ? 6 : 0);
        const sy = src.y;
        const tx = g.x;
        const ty = n === 1 ? g.y : g.y + (k === 0 ? -g.h * 0.25 : g.h * 0.25);
        const mid = tx - cw * 0.2 - (wi % 6) * 2.5;
        const pts = [[sx, sy], [mid, sy], [mid, ty], [tx, ty]];
        let len = 0;
        for (let i = 1; i < pts.length; i++) len += Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]);
        const wire = { src, dst: g, pts, len, off: r(), tx };
        g.ins.push(wire);
        wires.push(wire);
        wi++;
      }
    });

    const block = blockCols
      ? { x: left + (cols - blockCols) * cw + 6, y: top + (rows - blockRows) * ch + 4, w: blockCols * cw - 12, h: blockRows * ch - 8 }
      : null;

    return { w, h, margin, padBand, left, top, right, bottom, cols, rows, cw, ch, pins, gates, wires, block, rnd: r };
  }

  function evaluate(L) {
    L.pins.forEach((p) => {
      p.val = L.rnd() < 0.5 ? 1 : 0;
    });
    for (let c = 0; c < L.cols; c++) {
      L.gates.forEach((g) => {
        if (g.c !== c) return;
        const v = g.ins.map((wire) => wire.src.val);
        g.val = EVAL[g.type](v[0] || 0, v[1] || 0);
      });
    }
  }

  /* ---------- Drawing ---------- */

  function gatePath(ctx, g) {
    const { x, y, w, h, type } = g;
    const t = y - h / 2;
    const b = y + h / 2;
    ctx.beginPath();
    if (type === "AND" || type === "NAND") {
      ctx.moveTo(x, t);
      ctx.lineTo(x + w * 0.5, t);
      ctx.arc(x + w * 0.5, y, h / 2, -Math.PI / 2, Math.PI / 2);
      ctx.lineTo(x, b);
      ctx.closePath();
    } else if (type === "OR" || type === "NOR" || type === "XOR") {
      ctx.moveTo(x, t);
      ctx.quadraticCurveTo(x + w * 0.65, t, x + w, y);
      ctx.quadraticCurveTo(x + w * 0.65, b, x, b);
      ctx.quadraticCurveTo(x + w * 0.3, y, x, t);
      if (type === "XOR") {
        ctx.moveTo(x - 4, t);
        ctx.quadraticCurveTo(x + w * 0.3 - 4, y, x - 4, b);
      }
    } else if (type === "NOT") {
      ctx.moveTo(x, t);
      ctx.lineTo(x + w * 0.8, y);
      ctx.lineTo(x, b);
      ctx.closePath();
    } else {
      ctx.rect(x, t - 2, w, h + 4);
      ctx.moveTo(x, b - 5);
      ctx.lineTo(x + 5, b - 1);
      ctx.lineTo(x, b + 3);
    }
    if (type === "NAND" || type === "NOR" || type === "NOT") {
      const bx = type === "NOT" ? x + w * 0.8 + 3 : x + w + 3;
      ctx.moveTo(bx + 3, y);
      ctx.arc(bx, y, 3, 0, TAU);
    }
  }

  function polyline(ctx, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  }

  // Everything that does not move is drawn once onto an offscreen canvas.
  function drawStatic(L, o, dpr) {
    const off = document.createElement("canvas");
    off.width = Math.round(L.w * dpr);
    off.height = Math.round(L.h * dpr);
    const ctx = off.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const fs = Math.max(7, Math.min(9, L.cw / 8));
    ctx.font = `${fs}px 'JetBrains Mono', monospace`;
    const m = L.margin;

    // Die: seal ring and scribe line.
    ctx.strokeStyle = "rgba(255, 196, 77, 0.35)";
    ctx.lineWidth = 1;
    ctx.strokeRect(m, m, L.w - 2 * m, L.h - 2 * m);
    ctx.strokeStyle = "rgba(255, 196, 77, 0.18)";
    ctx.strokeRect(m + 4, m + 4, L.w - 2 * m - 8, L.h - 2 * m - 8);

    // Bond pads around the edge, with fan-out traces.
    const pad = 7;
    const step = Math.max(18, L.cw / 2.2);
    ctx.lineWidth = 1;
    const padAt = (x, y) => {
      ctx.fillStyle = "rgba(255, 196, 77, 0.22)";
      ctx.strokeStyle = "rgba(255, 196, 77, 0.5)";
      ctx.fillRect(x - pad / 2, y - pad / 2, pad, pad);
      ctx.strokeRect(x - pad / 2, y - pad / 2, pad, pad);
    };
    for (let x = m + 18; x < L.w - m - 12; x += step) {
      padAt(x, m + 12);
      padAt(x, L.h - m - 12);
    }
    for (let y = m + 18 + step; y < L.h - m - 12 - step / 2; y += step) {
      padAt(m + 12, y);
      padAt(L.w - m - 12, y);
    }

    // Standard-cell rows: alternating VDD and GND rails.
    for (let rr = 0; rr <= L.rows; rr++) {
      const y = L.top + rr * L.ch;
      ctx.strokeStyle = rr % 2 ? "rgba(94, 242, 255, 0.16)" : "rgba(255, 118, 118, 0.14)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(L.left - 6, y);
      ctx.lineTo(L.right, y);
      ctx.stroke();
      if (o.labels && rr < L.rows) {
        ctx.fillStyle = rr % 2 ? "rgba(94, 242, 255, 0.35)" : "rgba(255, 118, 118, 0.35)";
        ctx.fillText(rr % 2 ? "VDD" : "GND", L.right - 22, y - 2);
      }
    }

    // Clock spine along the top.
    ctx.strokeStyle = "rgba(255, 196, 77, 0.3)";
    ctx.setLineDash([2, 3]);
    ctx.beginPath();
    ctx.moveTo(L.left, L.top - 6);
    ctx.lineTo(L.right, L.top - 6);
    ctx.stroke();
    ctx.setLineDash([]);

    // Input pins.
    L.pins.forEach((p, i) => {
      ctx.strokeStyle = GATE;
      ctx.strokeRect(p.x - 4, p.y - 4, 8, 8);
      if (o.labels) {
        ctx.fillStyle = "rgba(207, 247, 216, 0.4)";
        ctx.fillText(`A${i}`, p.x - 16, p.y + 3);
      }
    });

    // Wires (dim) and gates.
    ctx.strokeStyle = DIM;
    ctx.lineWidth = 1;
    L.wires.forEach((wire) => {
      polyline(ctx, wire.pts);
      ctx.stroke();
      ctx.fillStyle = DIM;
      ctx.fillRect(wire.pts[1][0] - 1.5, wire.pts[1][1] - 1.5, 3, 3);
    });
    ctx.lineWidth = 1.2;
    L.gates.forEach((g) => {
      ctx.fillStyle = "rgba(3, 10, 5, 0.85)";
      ctx.strokeStyle = GATE;
      gatePath(ctx, g);
      ctx.fill();
      ctx.stroke();
    });

    // Transistor-level layout block: diffusion, polysilicon gates, metal and contacts.
    if (L.block) {
      const b = L.block;
      ctx.strokeStyle = "rgba(207, 247, 216, 0.3)";
      ctx.strokeRect(b.x, b.y, b.w, b.h);
      const fingers = Math.max(4, Math.floor(b.w / 14));
      const nY = b.y + b.h * 0.18;
      const pY = b.y + b.h * 0.58;
      ctx.fillStyle = "rgba(57, 255, 122, 0.16)";
      ctx.fillRect(b.x + 8, nY, b.w - 16, b.h * 0.22);
      ctx.fillStyle = "rgba(255, 196, 77, 0.14)";
      ctx.fillRect(b.x + 8, pY, b.w - 16, b.h * 0.22);
      for (let i = 0; i < fingers; i++) {
        const x = b.x + 12 + (i * (b.w - 24)) / (fingers - 1);
        ctx.strokeStyle = "rgba(255, 118, 118, 0.6)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, b.y + 4);
        ctx.lineTo(x, b.y + b.h - 4);
        ctx.stroke();
        if (i < fingers - 1) {
          const cx = x + (b.w - 24) / (fingers - 1) / 2;
          ctx.fillStyle = "rgba(94, 242, 255, 0.6)";
          ctx.fillRect(cx - 1.5, nY + b.h * 0.08, 3, 3);
          ctx.fillRect(cx - 1.5, pY + b.h * 0.08, 3, 3);
        }
      }
      ctx.strokeStyle = "rgba(94, 242, 255, 0.35)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(b.x + 6, b.y + b.h * 0.5);
      ctx.lineTo(b.x + b.w - 6, b.y + b.h * 0.5);
      ctx.stroke();
      if (o.labels) {
        ctx.fillStyle = "rgba(207, 247, 216, 0.45)";
        ctx.fillText("NMOS", b.x + 10, nY - 3);
        ctx.fillText("PMOS", b.x + 10, pY + b.h * 0.22 + 9);
      }
    }

    // Block labels like a CPU floorplan.
    if (o.labels) {
      const names = ["ALU", "REG FILE", "DECODE", "CARRY CHAIN", "MUX", "CLK TREE", "LSU", "FETCH"];
      ctx.fillStyle = "rgba(255, 196, 77, 0.45)";
      const span = Math.max(2, Math.floor(L.cols / 4));
      for (let k = 0; k * span < L.cols; k++) {
        ctx.fillText(names[k % names.length], L.left + k * span * L.cw + 2, L.top - 10);
      }
    }
    return off;
  }

  /* ---------- Mounting ---------- */

  const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  function mount(canvas, options) {
    const o = Object.assign({ cell: [64, 46], alpha: 1, seed: 7, period: 3.2, progress: null, labels: true }, options);
    const ctx = canvas.getContext("2d");
    let L = null;
    let staticLayer = null;
    let dpr = 1;
    let cycleStart = 0;
    let lastCycle = -1;

    const layout = () => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      L = build(rect.width, rect.height, o);
      evaluate(L);
      staticLayer = drawStatic(L, o, dpr);
    };

    const render = (t) => {
      if (!L) return;
      // Ambient mode: a new set of input bits and a fresh sweep every period.
      let front;
      const p = o.progress ? o.progress() : null;
      if (p === null || p === undefined) {
        const cycle = Math.floor(t / o.period);
        if (cycle !== lastCycle) {
          lastCycle = cycle;
          cycleStart = cycle * o.period;
          evaluate(L);
        }
        front = L.left - 20 + ((t - cycleStart) / (o.period * 0.8)) * (L.right - L.left + 40);
      } else {
        front = L.left - 20 + p * (L.right - L.left + 40);
      }

      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = o.alpha;
      ctx.drawImage(staticLayer, 0, 0);
      ctx.restore();
      ctx.globalAlpha = o.alpha;

      // Wires carrying a 1, revealed up to the wavefront.
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, Math.max(0, front), L.h);
      ctx.clip();
      ctx.strokeStyle = G;
      ctx.lineWidth = 1.3;
      ctx.shadowColor = G;
      ctx.shadowBlur = 4;
      L.wires.forEach((wire) => {
        if (!wire.src.val) return;
        polyline(ctx, wire.pts);
        ctx.stroke();
      });
      ctx.restore();

      // Gates whose output is 1 glow once the wave reaches them.
      ctx.lineWidth = 1.4;
      L.gates.forEach((g) => {
        if (!g.val || front < g.x + g.w) return;
        ctx.strokeStyle = g.type === "DFF" ? A : G;
        ctx.fillStyle = "rgba(57, 255, 122, 0.12)";
        gatePath(ctx, g);
        ctx.fill();
        ctx.stroke();
      });

      // Pins.
      L.pins.forEach((pin) => {
        if (!pin.val) return;
        ctx.fillStyle = A;
        ctx.fillRect(pin.x - 3, pin.y - 3, 6, 6);
      });

      // Data packets running along live wires.
      if (!reduceQuery.matches) {
        ctx.fillStyle = C;
        L.wires.forEach((wire, i) => {
          if (!wire.src.val || front < wire.tx || i % 3) return;
          let d = ((t * 60 + wire.off * wire.len) % wire.len);
          for (let k = 1; k < wire.pts.length; k++) {
            const [x0, y0] = wire.pts[k - 1];
            const [x1, y1] = wire.pts[k];
            const seg = Math.abs(x1 - x0) + Math.abs(y1 - y0);
            if (d <= seg) {
              const f = seg ? d / seg : 0;
              ctx.fillRect(x0 + (x1 - x0) * f - 1.5, y0 + (y1 - y0) * f - 1.5, 3, 3);
              break;
            }
            d -= seg;
          }
        });
      }

      // The wavefront itself: a faint scan line.
      if (front > L.left - 20 && front < L.right + 20) {
        ctx.strokeStyle = "rgba(94, 242, 255, 0.25)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(front, L.top - 8);
        ctx.lineTo(front, L.bottom);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    layout();
    let stopped = false;
    let raf = 0;
    const start = performance.now();

    if (reduceQuery.matches) {
      if (L) {
        evaluate(L);
        render(o.period * 0.79);
      }
    } else {
      const frame = (now) => {
        if (stopped) return;
        raf = requestAnimationFrame(frame);
        if (document.hidden || !canvas.getClientRects().length || (o.active && !o.active())) return;
        if (!L) layout();
        render((now - start) / 1000);
      };
      raf = requestAnimationFrame(frame);
    }

    const ro = "ResizeObserver" in window ? new ResizeObserver(() => {
      layout();
      if (reduceQuery.matches) render(o.period * 0.79);
    }) : null;
    if (ro) ro.observe(canvas);

    return {
      stop() {
        stopped = true;
        cancelAnimationFrame(raf);
        if (ro) ro.disconnect();
      }
    };
  }

  window.C1Circuit = { mount };
})();
