/*
 * Concept 1 (Hacker): small looping canvas animations, one per project.
 * Each entry is a factory that returns draw(ctx, width, height, seconds).
 * mount() handles sizing, pausing off-screen, and reduced motion.
 */
(function () {
  "use strict";

  const G = "#39ff7a";
  const A = "#ffc44d";
  const C = "#5ef2ff";
  const F = "#cff7d8";
  const DIM = "rgba(57, 255, 122, 0.22)";
  const FONT = "10px 'JetBrains Mono', monospace";

  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const lerp = (a, b, t) => a + (b - a) * t;

  // Small seeded random generator, so layouts are the same on every visit.
  function rng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function glow(ctx, color, blur) {
    ctx.shadowColor = color;
    ctx.shadowBlur = blur;
  }

  function dot(ctx, x, y, r, color, blur) {
    ctx.save();
    glow(ctx, color, blur || 0);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function label(ctx, text, x, y, color, align) {
    ctx.save();
    ctx.font = FONT;
    ctx.fillStyle = color || "rgba(207, 247, 216, 0.75)";
    ctx.textAlign = align || "left";
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  const anims = {};
  const labels = {};

  /* ---------- Three-body: the stable figure-eight orbit ---------- */

  labels["three-body"] = "Animation: three bodies chasing each other around a figure-eight orbit";
  anims["three-body"] = () => {
    // Chenciner-Montgomery figure-eight solution (G = 1, equal masses).
    const P0 = [[0.97000436, -0.24308753], [-0.97000436, 0.24308753], [0, 0]];
    const v3 = [-0.93240737, -0.86473146];
    const V0 = [[-v3[0] / 2, -v3[1] / 2], [-v3[0] / 2, -v3[1] / 2], [v3[0], v3[1]]];
    const colors = [G, A, C];
    let p;
    let v;
    let a;
    let simTime;
    const trails = [[], [], []];

    const accel = () => {
      const out = [[0, 0], [0, 0], [0, 0]];
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
          if (i === j) continue;
          const dx = p[j][0] - p[i][0];
          const dy = p[j][1] - p[i][1];
          const r2 = dx * dx + dy * dy + 1e-4;
          const inv = 1 / (r2 * Math.sqrt(r2));
          out[i][0] += dx * inv;
          out[i][1] += dy * inv;
        }
      }
      return out;
    };
    const reset = () => {
      p = P0.map((q) => q.slice());
      v = V0.map((q) => q.slice());
      a = accel();
      simTime = 0;
    };
    reset();

    // Velocity Verlet keeps the orbit stable for a long time.
    const step = (dt) => {
      for (let i = 0; i < 3; i++) {
        v[i][0] += (a[i][0] * dt) / 2;
        v[i][1] += (a[i][1] * dt) / 2;
        p[i][0] += v[i][0] * dt;
        p[i][1] += v[i][1] * dt;
      }
      a = accel();
      for (let i = 0; i < 3; i++) {
        v[i][0] += (a[i][0] * dt) / 2;
        v[i][1] += (a[i][1] * dt) / 2;
      }
      simTime += dt;
    };

    return (ctx, w, h) => {
      for (let k = 0; k < 6; k++) step(0.004);
      if (simTime > 6.3259 * 4) reset();
      const s = w / 2.7;
      const cx = w / 2;
      const cy = h / 2;
      p.forEach((q, i) => {
        trails[i].push([cx + q[0] * s, cy + q[1] * s]);
        if (trails[i].length > 150) trails[i].shift();
      });
      trails.forEach((tr, i) => {
        for (let j = 1; j < tr.length; j++) {
          ctx.strokeStyle = colors[i];
          ctx.globalAlpha = (j / tr.length) * 0.8;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(tr[j - 1][0], tr[j - 1][1]);
          ctx.lineTo(tr[j][0], tr[j][1]);
          ctx.stroke();
        }
      });
      ctx.globalAlpha = 1;
      p.forEach((q, i) => dot(ctx, cx + q[0] * s, cy + q[1] * s, 4.5, colors[i], 12));
      label(ctx, "m1 = m2 = m3", 8, h - 8);
    };
  };

  /* ---------- Simulated society: a neural network forming ---------- */

  labels["simulated-society"] = "Animation: a neural network forming, with signals pulsing through it";
  anims["simulated-society"] = () => {
    const layers = [3, 5, 5, 3];
    const r = rng(7);
    const LOOP = 7;
    let nodes = null;
    let edges = null;
    let builtFor = 0;

    const build = (w, h) => {
      nodes = [];
      layers.forEach((count, li) => {
        for (let ni = 0; ni < count; ni++) {
          nodes.push({
            li,
            x: w * (0.14 + (0.72 * li) / (layers.length - 1)),
            y: h * (0.5 + (ni - (count - 1) / 2) * (0.78 / Math.max(...layers))),
            appear: li * 0.35 + ni * 0.06
          });
        }
      });
      edges = [];
      nodes.forEach((a) =>
        nodes.forEach((b) => {
          if (b.li === a.li + 1) edges.push({ a, b, w: r(), start: 1.3 + r() * 1.7, off: r() * 1.2 });
        })
      );
      builtFor = w;
    };

    return (ctx, w, h, t) => {
      if (builtFor !== w) build(w, h);
      const T = t % LOOP;
      const fade = T > 6.3 ? 1 - (T - 6.3) / 0.7 : 1;
      ctx.globalAlpha = fade;

      edges.forEach((e) => {
        const prog = ease((T - e.start) / 0.5);
        if (prog <= 0) return;
        ctx.strokeStyle = e.w > 0.55 ? G : DIM;
        ctx.globalAlpha = fade * (0.25 + 0.5 * e.w);
        ctx.lineWidth = e.w > 0.55 ? 1.2 : 0.8;
        ctx.beginPath();
        ctx.moveTo(e.a.x, e.a.y);
        ctx.lineTo(lerp(e.a.x, e.b.x, prog), lerp(e.a.y, e.b.y, prog));
        ctx.stroke();
      });
      ctx.globalAlpha = fade;

      // Signals travel forward once the network is wired.
      if (T > 3.3) {
        edges.forEach((e) => {
          if (e.w < 0.55) return;
          const ph = ((T - 3.3) * 0.9 + e.off) % 1.4;
          if (ph > 1) return;
          dot(ctx, lerp(e.a.x, e.b.x, ph), lerp(e.a.y, e.b.y, ph), 2, A, 8);
        });
      }

      nodes.forEach((n) => {
        const s = ease((T - n.appear) / 0.3);
        if (s <= 0) return;
        const pulse = T > 3.3 ? 0.5 + 0.5 * Math.sin(T * 5 + n.y) : 0;
        ctx.save();
        glow(ctx, G, 6 + pulse * 8);
        ctx.fillStyle = "#041006";
        ctx.strokeStyle = G;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(n.x, n.y, 5 * s, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
      ctx.globalAlpha = 1;
      label(ctx, T < 3.3 ? "wiring agents..." : "society running", 8, h - 8);
    };
  };

  /* ---------- RAG: a query finding its nearest reviews in vector space ---------- */

  labels["rag-review-expert"] = "Animation: a question finding the most similar reviews in a cloud of points";
  anims["rag-review-expert"] = () => {
    const r = rng(11);
    const centers = [[0.28, 0.3], [0.72, 0.28], [0.3, 0.72], [0.7, 0.7]];
    const pts = [];
    centers.forEach((c) => {
      for (let i = 0; i < 11; i++) {
        pts.push([clamp(c[0] + (r() + r() - 1) * 0.16, 0.06, 0.94), clamp(c[1] + (r() + r() - 1) * 0.16, 0.08, 0.86)]);
      }
    });
    let cycle = -1;
    let from = [0.5, 0.5];
    let to = [0.5, 0.5];
    let near = [];

    return (ctx, w, h, t) => {
      const k = Math.floor(t / 3);
      if (k !== cycle) {
        cycle = k;
        from = to;
        const base = pts[Math.floor(r() * pts.length)];
        to = [clamp(base[0] + (r() - 0.5) * 0.1, 0.1, 0.9), clamp(base[1] + (r() - 0.5) * 0.1, 0.1, 0.85)];
        near = pts
          .map((q, i) => [i, Math.hypot(q[0] - to[0], q[1] - to[1])])
          .sort((x, y) => x[1] - y[1])
          .slice(0, 4)
          .map((x) => x[0]);
      }
      const ph = (t % 3) / 3;
      const q = [lerp(from[0], to[0], ease(ph * 2.2)), lerp(from[1], to[1], ease(ph * 2.2))];
      const qx = q[0] * w;
      const qy = q[1] * h;
      const linking = clamp((ph - 0.45) / 0.3, 0, 1);

      pts.forEach((p, i) => {
        const hit = near.includes(i) && linking > 0;
        dot(ctx, p[0] * w, p[1] * h, hit ? 3 : 2, hit ? G : "rgba(207, 247, 216, 0.35)", hit ? 8 : 0);
      });
      near.forEach((i) => {
        const p = pts[i];
        ctx.strokeStyle = G;
        ctx.globalAlpha = 0.7;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(qx, qy);
        ctx.lineTo(lerp(qx, p[0] * w, linking), lerp(qy, p[1] * h, linking));
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
      ctx.save();
      glow(ctx, A, 10);
      ctx.fillStyle = A;
      ctx.translate(qx, qy);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-4, -4, 8, 8);
      ctx.restore();
      ctx.strokeStyle = A;
      ctx.globalAlpha = 1 - ph;
      ctx.beginPath();
      ctx.arc(qx, qy, 6 + ph * 22, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 1;
      label(ctx, linking > 0.9 ? "top 4 reviews found" : "searching reviews...", 8, h - 8);
    };
  };

  /* ---------- Equistatix: a watch charged by static sparks ---------- */

  labels.equistatix = "Animation: a watch face whose charge ring fills as static sparks jump in";
  anims.equistatix = () => {
    const sparks = [];
    const r = rng(3);
    return (ctx, w, h, t) => {
      const cx = w / 2;
      const cy = h / 2 - 4;
      const R = w * 0.27;
      const charge = (t % 5) / 5;

      // Static sparks jumping toward the charge ring.
      if (r() < 0.22) {
        const ang = r() * TAU;
        sparks.push({ ang, born: t });
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        const age = t - s.born;
        if (age > 0.18) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = C;
        ctx.globalAlpha = 1 - age / 0.18;
        ctx.lineWidth = 1.2;
        ctx.save();
        glow(ctx, C, 8);
        ctx.beginPath();
        let rad = R + 34;
        ctx.moveTo(cx + Math.cos(s.ang) * rad, cy + Math.sin(s.ang) * rad);
        for (let k = 0; k < 4; k++) {
          rad -= 6;
          const jitter = (r() - 0.5) * 0.25;
          ctx.lineTo(cx + Math.cos(s.ang + jitter) * rad, cy + Math.sin(s.ang + jitter) * rad);
        }
        ctx.stroke();
        ctx.restore();
      }
      ctx.globalAlpha = 1;

      // Charge ring.
      ctx.strokeStyle = DIM;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, R + 8, 0, TAU);
      ctx.stroke();
      ctx.save();
      glow(ctx, G, 10);
      ctx.strokeStyle = G;
      ctx.beginPath();
      ctx.arc(cx, cy, R + 8, -Math.PI / 2, -Math.PI / 2 + charge * TAU);
      ctx.stroke();
      ctx.restore();

      // Watch face.
      ctx.strokeStyle = F;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        const inner = i % 3 === 0 ? R - 8 : R - 5;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
        ctx.lineTo(cx + Math.cos(a) * (R - 2), cy + Math.sin(a) * (R - 2));
        ctx.stroke();
      }
      const hand = (ang, len, color, width) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(ang - Math.PI / 2) * len, cy + Math.sin(ang - Math.PI / 2) * len);
        ctx.stroke();
      };
      hand(t * 0.08, R * 0.5, F, 2.5);
      hand(t * 0.6, R * 0.75, F, 1.8);
      hand(Math.floor(t * 2) * (TAU / 60), R * 0.85, A, 1);
      dot(ctx, cx, cy, 2.5, A);
      label(ctx, `charge ${String(Math.round(charge * 100)).padStart(3, " ")}%`, w / 2, h - 8, null, "center");
    };
  };

  /* ---------- Trading bot: a live chart with buy and sell signals ---------- */

  labels["paper-trading"] = "Animation: a scrolling price chart with buy and sell markers";
  anims["paper-trading"] = () => {
    const r = rng(21);
    const N = 70;
    const prices = [];
    let p = 100;
    for (let i = 0; i < N; i++) {
      p += (r() - 0.47) * 2.2;
      prices.push(p);
    }
    let lastPush = 0;
    let pnl = 0;
    const sma = (arr, i, n) => {
      let s = 0;
      for (let k = Math.max(0, i - n + 1); k <= i; k++) s += arr[k];
      return s / Math.min(n, i + 1);
    };

    return (ctx, w, h, t) => {
      if (t - lastPush > 0.12) {
        lastPush = t;
        const next = prices[prices.length - 1] + (r() - 0.47) * 2.2;
        pnl += Math.max(0, next - prices[prices.length - 1]) * 3;
        prices.push(next);
        prices.shift();
      }
      const lo = Math.min(...prices) - 2;
      const hi = Math.max(...prices) + 2;
      const top = 24;
      const bottom = h - 18;
      const X = (i) => 8 + (i / (N - 1)) * (w - 16);
      const Y = (v) => bottom - ((v - lo) / (hi - lo)) * (bottom - top);

      ctx.strokeStyle = "rgba(57, 255, 122, 0.08)";
      ctx.lineWidth = 1;
      for (let gy = 0; gy < 4; gy++) {
        const y = top + (gy / 3) * (bottom - top);
        ctx.beginPath();
        ctx.moveTo(8, y);
        ctx.lineTo(w - 8, y);
        ctx.stroke();
      }

      ctx.save();
      glow(ctx, G, 6);
      ctx.strokeStyle = G;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      prices.forEach((v, i) => (i ? ctx.lineTo(X(i), Y(v)) : ctx.moveTo(X(i), Y(v))));
      ctx.stroke();
      ctx.restore();

      // Moving-average crossovers become buy (up) and sell (down) markers.
      for (let i = 16; i < N; i++) {
        const a0 = sma(prices, i - 1, 5) - sma(prices, i - 1, 15);
        const a1 = sma(prices, i, 5) - sma(prices, i, 15);
        if (a0 <= 0 && a1 > 0) {
          ctx.fillStyle = G;
          ctx.beginPath();
          ctx.moveTo(X(i), Y(prices[i]) + 6);
          ctx.lineTo(X(i) - 5, Y(prices[i]) + 14);
          ctx.lineTo(X(i) + 5, Y(prices[i]) + 14);
          ctx.fill();
        } else if (a0 >= 0 && a1 < 0) {
          ctx.fillStyle = A;
          ctx.beginPath();
          ctx.moveTo(X(i), Y(prices[i]) - 6);
          ctx.lineTo(X(i) - 5, Y(prices[i]) - 14);
          ctx.lineTo(X(i) + 5, Y(prices[i]) - 14);
          ctx.fill();
        }
      }
      label(ctx, "PAPER P&L", 8, 14, "rgba(207, 247, 216, 0.6)");
      label(ctx, `+$${Math.round(pnl).toLocaleString("en-US")}`, w - 8, 14, G, "right");
      label(ctx, "buy", 8, h - 5, G);
      label(ctx, "sell", 36, h - 5, A);
    };
  };

  /* ---------- Private cloud: photos landing and faces being found ---------- */

  labels["private-cloud"] = "Animation: a grid of photos filling up while a scanner finds faces";
  anims["private-cloud"] = () => {
    const r = rng(5);
    const cells = Array.from({ length: 25 }, (_, i) => ({ i, tone: 0.15 + r() * 0.35, face: r() > 0.55, kind: Math.floor(r() * 3) }));
    const LOOP = 6.5;
    return (ctx, w, h, t) => {
      const T = t % LOOP;
      const fade = T > 5.9 ? 1 - (T - 5.9) / 0.6 : 1;
      const pad = 10;
      const gap = 4;
      const size = (Math.min(w, h - 18) - pad * 2 - gap * 4) / 5;
      const ox = (w - (size * 5 + gap * 4)) / 2;
      const scanY = 8 + clamp((T - 3.1) / 1.8, 0, 1) * (size * 5 + gap * 4);
      let indexed = 0;

      cells.forEach((c) => {
        const appear = ease((T - c.i * 0.1) / 0.3);
        if (appear <= 0) return;
        const col = c.i % 5;
        const row = Math.floor(c.i / 5);
        const x = ox + col * (size + gap);
        const y = 8 + row * (size + gap) - (1 - appear) * 12;
        ctx.globalAlpha = appear * fade;
        ctx.fillStyle = `rgba(57, 255, 122, ${c.tone})`;
        ctx.fillRect(x, y, size, size);
        ctx.fillStyle = "rgba(3, 6, 3, 0.55)";
        if (c.kind === 0) {
          ctx.beginPath();
          ctx.moveTo(x + 2, y + size - 2);
          ctx.lineTo(x + size * 0.4, y + size * 0.45);
          ctx.lineTo(x + size * 0.65, y + size * 0.7);
          ctx.lineTo(x + size - 2, y + size * 0.35);
          ctx.lineTo(x + size - 2, y + size - 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(x + size / 2, y + size * 0.42, size * 0.18, 0, TAU);
          ctx.fill();
          ctx.fillRect(x + size * 0.25, y + size * 0.66, size * 0.5, size * 0.34);
        }
        const scanned = y + size < scanY;
        if (scanned) indexed++;
        if (scanned && c.face && c.kind !== 0) {
          ctx.strokeStyle = A;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + size * 0.22, y + size * 0.16, size * 0.56, size * 0.56);
        }
      });
      ctx.globalAlpha = fade;
      if (T > 3.1 && T < 4.95) {
        ctx.save();
        glow(ctx, G, 10);
        ctx.strokeStyle = G;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ox - 4, scanY);
        ctx.lineTo(w - ox + 4, scanY);
        ctx.stroke();
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      label(ctx, `indexed ${(indexed * 20017).toLocaleString("en-US")}`, w / 2, h - 6, null, "center");
    };
  };

  /* ---------- CubeSat: orbiting Earth and beaming data down ---------- */

  labels.cubesat = "Animation: a small satellite orbiting Earth and sending signals to a ground station";
  anims.cubesat = () => {
    const waves = [];
    let lastWave = 0;
    return (ctx, w, h, t) => {
      const cx = w / 2;
      const cy = h / 2 + 6;
      const R = w * 0.2;
      const rx = w * 0.4;
      const ry = h * 0.24;
      const tilt = -0.35;

      // Earth with a few latitude lines.
      ctx.strokeStyle = C;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = "rgba(94, 242, 255, 0.3)";
      [-0.5, 0, 0.5].forEach((k) => {
        ctx.beginPath();
        ctx.ellipse(cx, cy + k * R, Math.sqrt(1 - k * k) * R, R * 0.18, 0, 0, TAU);
        ctx.stroke();
      });
      const gx = cx + Math.cos(-2.2) * R;
      const gy = cy + Math.sin(-2.2) * R;
      dot(ctx, gx, gy, 2.5, A, 6);

      // Orbit path.
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = DIM;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      const ang = t * 0.9;
      const lx = Math.cos(ang) * rx;
      const ly = Math.sin(ang) * ry;
      const sx = cx + lx * Math.cos(tilt) - ly * Math.sin(tilt);
      const sy = cy + lx * Math.sin(tilt) + ly * Math.cos(tilt);
      const behind = Math.sin(ang) < 0 && Math.hypot(sx - cx, sy - cy) < R + 2;

      if (t - lastWave > 1.2 && !behind) {
        lastWave = t;
        waves.push({ x: sx, y: sy, born: t });
      }
      for (let i = waves.length - 1; i >= 0; i--) {
        const wv = waves[i];
        const age = t - wv.born;
        if (age > 1) {
          waves.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = A;
        ctx.globalAlpha = 1 - age;
        ctx.beginPath();
        ctx.arc(wv.x, wv.y, 4 + age * 26, 0, TAU);
        ctx.stroke();
      }
      ctx.globalAlpha = behind ? 0.25 : 1;

      // Satellite body with two solar panels.
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(ang + Math.PI / 2 + tilt);
      ctx.fillStyle = F;
      ctx.fillRect(-3.5, -3.5, 7, 7);
      ctx.fillStyle = G;
      ctx.fillRect(-15, -2, 9, 4);
      ctx.fillRect(6, -2, 9, 4);
      ctx.restore();
      ctx.globalAlpha = 1;
      label(ctx, "LEO / downlink", 8, h - 8);
    };
  };

  /* ---------- Thermoelectric: heat in, light out ---------- */

  labels.thermoelectric = "Animation: heat rising through a thermoelectric module and lighting an LED";
  anims.thermoelectric = () => {
    const r = rng(9);
    const parts = [];
    return (ctx, w, h, t) => {
      const mx = w * 0.18;
      const mw = w * 0.46;
      const plateY = h * 0.76;
      const modY = h * 0.5;

      // Hot plate.
      const grad = ctx.createLinearGradient(0, plateY, 0, plateY + 12);
      grad.addColorStop(0, "#ff7676");
      grad.addColorStop(1, A);
      ctx.fillStyle = grad;
      ctx.fillRect(mx - 8, plateY, mw + 16, 12);
      label(ctx, "hot", mx - 8, plateY + 26, A);

      // Heat particles rising to the module.
      if (r() < 0.6) parts.push({ x: mx + r() * mw, y: plateY - 2, v: 18 + r() * 18 });
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.y -= p.v / 60;
        p.x += Math.sin(t * 6 + p.y * 0.2) * 0.3;
        if (p.y < modY + 14) {
          parts.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = clamp((p.y - modY - 14) / 30, 0, 1);
        dot(ctx, p.x, p.y, 1.6, A);
      }
      ctx.globalAlpha = 1;

      // Module with alternating legs.
      ctx.strokeStyle = F;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(mx, modY, mw, 14);
      for (let k = 0; k < 6; k++) {
        ctx.fillStyle = k % 2 ? "rgba(94, 242, 255, 0.5)" : "rgba(255, 196, 77, 0.5)";
        ctx.fillRect(mx + 4 + k * ((mw - 8) / 6), modY + 3, (mw - 8) / 6 - 3, 8);
      }
      // Heatsink fins above.
      ctx.strokeStyle = C;
      for (let k = 0; k < 7; k++) {
        const x = mx + 4 + k * ((mw - 8) / 6);
        ctx.beginPath();
        ctx.moveTo(x, modY - 2);
        ctx.lineTo(x, modY - 26);
        ctx.stroke();
      }
      label(ctx, "cool", mx - 8, modY - 32, C);

      // Wire to the LED with current flowing.
      const lx = w * 0.84;
      const ly = h * 0.36;
      const path = [[mx + mw, modY + 7], [lx, modY + 7], [lx, ly + 10]];
      ctx.strokeStyle = DIM;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(...path[0]);
      ctx.lineTo(...path[1]);
      ctx.lineTo(...path[2]);
      ctx.stroke();
      const len1 = path[1][0] - path[0][0];
      const len2 = path[1][1] - path[2][1];
      for (let k = 0; k < 4; k++) {
        const d = ((t * 40 + k * ((len1 + len2) / 4)) % (len1 + len2));
        const x = d < len1 ? path[0][0] + d : lx;
        const y = d < len1 ? path[0][1] : path[1][1] - (d - len1);
        dot(ctx, x, y, 1.8, G, 6);
      }
      const bright = 0.65 + 0.35 * Math.sin(t * 3);
      ctx.save();
      glow(ctx, G, 18 * bright);
      ctx.fillStyle = `rgba(57, 255, 122, ${bright})`;
      ctx.beginPath();
      ctx.arc(lx, ly, 8, Math.PI, 0);
      ctx.lineTo(lx + 8, ly + 10);
      ctx.lineTo(lx - 8, ly + 10);
      ctx.fill();
      ctx.restore();
      label(ctx, "LED", lx, ly - 14, G, "center");
    };
  };

  /* ---------- Password vault: plain text in, ciphertext out, lock shut ---------- */

  labels["credential-vault"] = "Animation: a password being encrypted and locked away";
  anims["credential-vault"] = () => {
    const r = rng(13);
    const secret = "p4ssw0rd!";
    const hexChars = "0123456789abcdef";
    const LOOP = 4;
    let hash = "";
    let cycle = -1;
    return (ctx, w, h, t) => {
      const k = Math.floor(t / LOOP);
      if (k !== cycle) {
        cycle = k;
        hash = Array.from({ length: 16 }, () => hexChars[Math.floor(r() * 16)]).join("");
      }
      const T = t % LOOP;
      const cx = w / 2;

      // Plain text typing in.
      const typed = secret.slice(0, Math.floor(clamp(T / 1, 0, 1) * secret.length));
      label(ctx, "input", 10, 22, "rgba(207, 247, 216, 0.5)");
      ctx.save();
      ctx.font = "13px 'JetBrains Mono', monospace";
      ctx.fillStyle = F;
      ctx.fillText(typed + (T < 1.2 && Math.floor(T * 4) % 2 ? "_" : ""), 10, 40);
      ctx.restore();

      // Ciphertext scrambling then settling.
      label(ctx, "stored", 10, h - 30, "rgba(207, 247, 216, 0.5)");
      if (T > 1.1) {
        const settle = clamp((T - 1.1) / 1, 0, 1);
        const shown = Math.floor(settle * hash.length);
        let text = hash.slice(0, shown);
        for (let i = shown; i < hash.length; i++) text += hexChars[Math.floor(Math.random() * 16)];
        ctx.save();
        ctx.font = "12px 'JetBrains Mono', monospace";
        glow(ctx, G, 6);
        ctx.fillStyle = G;
        ctx.fillText(text, 10, h - 12);
        ctx.restore();
      }

      // Lock: shackle drops shut once the text is encrypted.
      const shut = ease((T - 2.2) / 0.3);
      const by = h * 0.46;
      const bw = w * 0.26;
      const bh = w * 0.2;
      ctx.strokeStyle = shut > 0.99 ? G : F;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, by - 10 * (1 - shut), bw * 0.32, Math.PI, 0);
      ctx.lineTo(cx + bw * 0.32, by + 2);
      ctx.moveTo(cx - bw * 0.32, by - 10 * (1 - shut));
      ctx.lineTo(cx - bw * 0.32, by - 10 * (1 - shut) + 6);
      ctx.stroke();
      ctx.save();
      if (shut > 0.99) glow(ctx, G, 12);
      ctx.fillStyle = shut > 0.99 ? G : F;
      ctx.fillRect(cx - bw / 2, by, bw, bh);
      ctx.restore();
      ctx.fillStyle = "#030603";
      ctx.beginPath();
      ctx.arc(cx, by + bh * 0.42, 3.5, 0, TAU);
      ctx.fill();
      ctx.fillRect(cx - 1.5, by + bh * 0.42, 3, bh * 0.3);
    };
  };

  /* ---------- Web apps: three tiny apps in one browser window ---------- */

  labels["web-utilities"] = "Animation: a browser window cycling through a chat analyzer, a chart and a dice simulator";
  anims["web-utilities"] = () => {
    const scenes = ["chat-analyzer", "stats", "odds-sim"];
    return (ctx, w, h, t) => {
      const x = 8;
      const y = 10;
      const bw = w - 16;
      const bh = h - 24;
      ctx.strokeStyle = F;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x, y, bw, bh);
      ctx.beginPath();
      ctx.moveTo(x, y + 16);
      ctx.lineTo(x + bw, y + 16);
      ctx.stroke();
      [0, 1, 2].forEach((k) => dot(ctx, x + 8 + k * 8, y + 8, 2, k === 0 ? A : DIM));
      const si = Math.floor(t / 2.6) % 3;
      const T = t % 2.6;
      label(ctx, scenes[si], x + bw - 6, y + 12, "rgba(207, 247, 216, 0.6)", "right");
      const ix = x + 10;
      const iy = y + 26;
      const iw = bw - 20;
      const ih = bh - 34;

      if (si === 0) {
        for (let k = 0; k < 4; k++) {
          const a = ease((T - k * 0.4) / 0.25);
          if (a <= 0) continue;
          const left = k % 2 === 0;
          const mw = iw * (0.45 + ((k * 37) % 20) / 100);
          ctx.globalAlpha = a;
          ctx.fillStyle = left ? "rgba(207, 247, 216, 0.25)" : "rgba(57, 255, 122, 0.55)";
          ctx.fillRect(left ? ix : ix + iw - mw, iy + k * (ih / 4.2), mw, ih / 6);
        }
        ctx.globalAlpha = 1;
      } else if (si === 1) {
        const vals = [0.4, 0.75, 0.55, 0.95, 0.65];
        vals.forEach((v, k) => {
          const gH = ease((T - k * 0.12) / 0.6) * v * ih;
          const bwid = iw / 7;
          ctx.fillStyle = k === 3 ? A : G;
          ctx.fillRect(ix + k * (iw / 5) + bwid * 0.3, iy + ih - gH, bwid, gH);
        });
      } else {
        const settle = T > 1.6;
        const face = settle ? 6 : 1 + (Math.floor(T * 14) % 6);
        const s = Math.min(iw, ih) * 0.55;
        const dx = ix + iw / 2 - s / 2;
        const dy = iy + ih / 2 - s / 2 - 6;
        ctx.save();
        ctx.translate(dx + s / 2, dy + s / 2);
        if (!settle) ctx.rotate(Math.sin(T * 20) * 0.2);
        ctx.strokeStyle = settle ? G : F;
        ctx.lineWidth = 2;
        ctx.strokeRect(-s / 2, -s / 2, s, s);
        const pip = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[face];
        pip.forEach(([px, py]) => dot(ctx, px * s * 0.28, py * s * 0.28, 2.5, settle ? G : F));
        ctx.restore();
        if (settle) label(ctx, "P(6) = 1/6", ix + iw / 2, iy + ih - 2, G, "center");
      }
    };
  };

  /* ---------- Mounting ---------- */

  const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  /** Starts the named animation on a canvas. Returns a stop function. */
  function mount(canvas, id) {
    const make = anims[id];
    if (!make) return () => {};
    const draw = make();
    const ctx = canvas.getContext("2d");
    let w = 0;
    let h = 0;
    const size = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width || 200;
      h = rect.height || 200;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();

    const render = (t) => {
      ctx.clearRect(0, 0, w, h);
      draw(ctx, w, h, t);
    };

    if (reduceQuery.matches) {
      // Reduced motion: advance the scene quietly and show one still frame.
      for (let i = 0; i <= 200; i++) render(i / 60);
      return () => {};
    }

    let raf = 0;
    let stopped = false;
    let visible = true;
    const start = performance.now();
    const frame = (now) => {
      if (stopped) return;
      raf = requestAnimationFrame(frame);
      if (!visible || document.hidden) return;
      render((now - start) / 1000);
    };
    raf = requestAnimationFrame(frame);

    const io = "IntersectionObserver" in window ? new IntersectionObserver(([entry]) => (visible = entry.isIntersecting)) : null;
    if (io) io.observe(canvas);
    const ro = "ResizeObserver" in window ? new ResizeObserver(size) : null;
    if (ro) ro.observe(canvas);

    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      if (io) io.disconnect();
      if (ro) ro.disconnect();
    };
  }

  window.C1Anim = {
    mount,
    has: (id) => Boolean(anims[id]),
    label: (id) => labels[id] || "Project animation"
  };
})();
