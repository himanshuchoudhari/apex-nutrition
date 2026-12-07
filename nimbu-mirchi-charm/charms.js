/*
 * Charm catalogue: what hangs on each string and how every piece is drawn.
 *
 * A charm type is a tiny recipe — `build(b, count, rnd)` strings pieces onto
 * the thread with the builder `b` (see charm.js) — plus canvas drawings.
 * Every draw function gets the context centred on its piece with +y running
 * down the thread, the piece's spec (`seg.len` is already scaled), the scale
 * `s`, and `env` = { time, twist, back, down }.
 */
(function (root) {
  'use strict';

  if (root.CharmTypes) return;

  const TAU = Math.PI * 2;

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shadowOn(ctx, s) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
    ctx.shadowBlur = 5 * s;
    ctx.shadowOffsetX = 2 * s;
    ctx.shadowOffsetY = 3 * s;
  }

  function shadowOff(ctx) {
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
  }

  /** Shiny ball with a soft highlight. */
  function ball(ctx, r, color, s, shadow) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fillStyle = color;
    if (shadow) shadowOn(ctx, s);
    ctx.fill();
    shadowOff(ctx);
    const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.05, 0, 0, r);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
    g.addColorStop(0.35, 'rgba(255, 255, 255, 0.12)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0.28)');
    ctx.fillStyle = g;
    ctx.fill();
  }

  /** Feather hanging from (0,0), tip at (0,len). */
  function featherShape(ctx, len, w, tip, s, shadow) {
    ctx.beginPath();
    ctx.moveTo(0, len * 0.1);
    ctx.bezierCurveTo(w * 1.1, len * 0.25, w * 0.9, len * 0.75, 0, len);
    ctx.bezierCurveTo(-w * 0.9, len * 0.75, -w * 1.1, len * 0.25, 0, len * 0.1);
    const g = ctx.createLinearGradient(0, 0, 0, len);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.55, '#f3f0fb');
    g.addColorStop(1, tip);
    ctx.fillStyle = g;
    if (shadow) shadowOn(ctx, s);
    ctx.fill();
    shadowOff(ctx);
    ctx.beginPath();
    for (let i = 1; i <= 4; i++) {
      const y = len * (0.2 + 0.16 * i);
      ctx.moveTo(0, y);
      ctx.lineTo(w * 0.75, y - len * 0.08);
      ctx.moveTo(0, y);
      ctx.lineTo(-w * 0.75, y - len * 0.08);
    }
    ctx.moveTo(0, 0);
    ctx.lineTo(0, len * 0.95);
    ctx.strokeStyle = 'rgba(90, 80, 110, 0.25)';
    ctx.lineWidth = Math.max(0.5, 0.7 * s);
    ctx.stroke();
  }

  const PIPS = {
    1: [[0, 0]],
    2: [[-1, -1], [1, 1]],
    3: [[-1, -1], [0, 0], [1, 1]],
    4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
    5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
    6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
  };

  /* ------------------------------------------------------------------ */
  /* Pieces                                                             */
  /* ------------------------------------------------------------------ */

  const draw = {
    chili(ctx, seg, s) {
      const L = seg.len * 0.97;
      const hw = (seg.width * s) / 2;
      const curve = seg.curve;
      ctx.translate(0, -seg.len / 2);
      const N = 20;
      const left = [];
      const right = [];
      for (let k = 0; k <= N; k++) {
        const t = k / N;
        const half = hw * (t < 0.12 ? Math.sqrt(t / 0.12) : 1) * Math.pow(1 - t, 0.7);
        const cx = curve * hw * 1.7 * t * t;
        left.push(cx - half, t * L);
        right.push(cx + half, t * L);
      }
      ctx.beginPath();
      ctx.moveTo(left[0], left[1]);
      for (let k = 2; k < left.length; k += 2) ctx.lineTo(left[k], left[k + 1]);
      for (let k = right.length - 2; k >= 0; k -= 2) ctx.lineTo(right[k], right[k + 1]);
      ctx.closePath();
      const hue = 92 + seg.tint * 18;
      const g = ctx.createLinearGradient(-hw, 0, hw, 0);
      g.addColorStop(0, `hsl(${hue}, 62%, 24%)`);
      g.addColorStop(0.35, `hsl(${hue}, 64%, 40%)`);
      g.addColorStop(0.6, `hsl(${hue}, 60%, 34%)`);
      g.addColorStop(1, `hsl(${hue}, 66%, 20%)`);
      ctx.fillStyle = g;
      shadowOn(ctx, s);
      ctx.fill();
      shadowOff(ctx);

      ctx.beginPath();
      for (let k = 3; k <= 14; k++) {
        const t = k / N;
        const x = curve * hw * 1.7 * t * t - hw * Math.pow(1 - t, 0.7) * 0.4;
        if (k === 3) ctx.moveTo(x, t * L);
        else ctx.lineTo(x, t * L);
      }
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.lineWidth = Math.max(0.6, 0.9 * s);
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(0, 1.6 * s, hw * 1.08, 2.5 * s, 0, 0, TAU);
      ctx.fillStyle = `hsl(${hue - 12}, 45%, 24%)`;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, 0.5 * s);
      ctx.quadraticCurveTo(-curve * 2.5 * s, -2.5 * s, -curve * 4 * s, -4.5 * s);
      ctx.strokeStyle = `hsl(${hue - 25}, 40%, 38%)`;
      ctx.lineWidth = Math.max(0.8, 1.5 * s);
      ctx.stroke();
    },

    lemon(ctx, seg, s) {
      const h = seg.len / 2;
      const w = seg.len * 0.41;
      const bh = h * 0.88;
      const g = ctx.createRadialGradient(-w * 0.35, -h * 0.3, h * 0.05, 0, 0, h * 1.15);
      g.addColorStop(0, '#fffbc4');
      g.addColorStop(0.3, '#ffe74d');
      g.addColorStop(0.72, '#f3c512');
      g.addColorStop(1, '#c48d00');
      ctx.beginPath();
      ctx.moveTo(0, -bh);
      ctx.bezierCurveTo(w * 0.62, -bh, w, -bh * 0.55, w, 0);
      ctx.bezierCurveTo(w, bh * 0.55, w * 0.62, bh, 0, bh);
      ctx.bezierCurveTo(-w * 0.62, bh, -w, bh * 0.55, -w, 0);
      ctx.bezierCurveTo(-w, -bh * 0.55, -w * 0.62, -bh, 0, -bh);
      ctx.closePath();
      ctx.fillStyle = g;
      shadowOn(ctx, s);
      ctx.fill();
      shadowOff(ctx);
      ctx.strokeStyle = 'rgba(150, 100, 0, 0.35)';
      ctx.lineWidth = Math.max(0.5, 0.8 * s);
      ctx.stroke();
      ctx.fillStyle = '#e9b80c';
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(0, dir * h * 0.9, w * 0.2, h * 0.13, 0, 0, TAU);
        ctx.fill();
      }
      const rnd = rng(seg.seed || 42);
      ctx.fillStyle = 'rgba(165, 115, 0, 0.3)';
      for (let i = 0; i < 28; i++) {
        const a = rnd() * TAU;
        const r = Math.sqrt(rnd()) * 0.85;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * w * r, Math.sin(a) * bh * r, Math.max(0.35, 0.55 * s), 0, TAU);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.ellipse(-w * 0.4, -h * 0.28, w * 0.17, h * 0.26, 0.25, 0, TAU);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.fill();
    },

    nazar(ctx, seg, s) {
      const r = seg.len / 2;
      [[1, '#0d3f9e'], [0.7, '#ffffff'], [0.5, '#4fb3f2'], [0.26, '#0b0b14']].forEach(([k, color], i) => {
        ctx.beginPath();
        ctx.arc(0, 0, r * k, 0, TAU);
        ctx.fillStyle = color;
        if (i === 0) shadowOn(ctx, s);
        ctx.fill();
        shadowOff(ctx);
      });
      ctx.beginPath();
      ctx.arc(-r * 0.32, -r * 0.36, r * 0.17, 0, TAU);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.fill();
    },

    bead(ctx, seg, s) {
      ball(ctx, seg.len / 2, seg.color, s, true);
    },

    marigold(ctx, seg, s) {
      const r = seg.len / 2;
      const tones = seg.tone ? ['#d98a00', '#ffb000', '#ffd23f'] : ['#c24400', '#f2740b', '#ff9a2e'];
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.92, 0, TAU);
      ctx.fillStyle = tones[0];
      shadowOn(ctx, s);
      ctx.fill();
      shadowOff(ctx);
      const rnd = rng(seg.seed);
      ctx.strokeStyle = 'rgba(120, 40, 0, 0.25)';
      ctx.lineWidth = Math.max(0.4, 0.5 * s);
      for (const [k, n, c] of [[1, 12, 0], [0.7, 9, 1], [0.42, 6, 2]]) {
        ctx.fillStyle = tones[c];
        const off = rnd() * TAU;
        const size = 0.6 + 0.4 * k;
        for (let i = 0; i < n; i++) {
          const a = off + (i / n) * TAU;
          ctx.beginPath();
          ctx.ellipse(Math.cos(a) * r * k * 0.62, Math.sin(a) * r * k * 0.62, r * 0.3 * size, r * 0.2 * size, a, 0, TAU);
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.16, 0, TAU);
      ctx.fillStyle = '#8a3b00';
      ctx.fill();
    },

    leaf(ctx, seg, s) {
      const h = seg.len / 2;
      const w = seg.len * 0.17;
      ctx.beginPath();
      ctx.moveTo(0, -h);
      ctx.quadraticCurveTo(w * 1.6, -h * 0.2, 0, h);
      ctx.quadraticCurveTo(-w * 1.6, -h * 0.2, 0, -h);
      const g = ctx.createLinearGradient(-w, 0, w, 0);
      g.addColorStop(0, '#2f6e1f');
      g.addColorStop(0.5, '#5aa83a');
      g.addColorStop(1, '#2a5f1a');
      ctx.fillStyle = g;
      shadowOn(ctx, s);
      ctx.fill();
      shadowOff(ctx);
      ctx.beginPath();
      ctx.moveTo(0, -h);
      ctx.lineTo(0, h * 0.9);
      ctx.strokeStyle = 'rgba(220, 255, 200, 0.5)';
      ctx.lineWidth = Math.max(0.5, 0.8 * s);
      ctx.stroke();
    },

    ghungroo(ctx, seg, s) {
      const r = seg.len / 2;
      ball(ctx, r, '#c9961a', s, true);
      ctx.beginPath();
      ctx.ellipse(0, r * 0.3, r * 0.6, r * 0.13, 0, 0, TAU);
      ctx.fillStyle = '#3d2800';
      ctx.fill();
    },

    bell(ctx, seg, s) {
      const h = seg.len / 2;
      const w = seg.len * 0.42;
      ctx.beginPath();
      ctx.arc(0, -h * 0.8, w * 0.16, 0, TAU);
      ctx.strokeStyle = '#8a6410';
      ctx.lineWidth = Math.max(1, 2 * s);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-w * 0.35, -h * 0.55);
      ctx.bezierCurveTo(-w * 0.4, -h * 0.95, w * 0.4, -h * 0.95, w * 0.35, -h * 0.55);
      ctx.bezierCurveTo(w * 0.55, -h * 0.1, w * 0.6, h * 0.45, w, h * 0.75);
      ctx.quadraticCurveTo(0, h * 0.95, -w, h * 0.75);
      ctx.bezierCurveTo(-w * 0.6, h * 0.45, -w * 0.55, -h * 0.1, -w * 0.35, -h * 0.55);
      const g = ctx.createLinearGradient(-w, 0, w, 0);
      g.addColorStop(0, '#7a5408');
      g.addColorStop(0.35, '#f0cc66');
      g.addColorStop(0.6, '#b8860b');
      g.addColorStop(1, '#5e3f05');
      ctx.fillStyle = g;
      shadowOn(ctx, s);
      ctx.fill();
      shadowOff(ctx);
      ctx.beginPath();
      ctx.moveTo(-w * 0.5, h * 0.12);
      ctx.quadraticCurveTo(0, h * 0.24, w * 0.5, h * 0.12);
      ctx.strokeStyle = 'rgba(90, 60, 5, 0.6)';
      ctx.lineWidth = Math.max(0.6, 1.2 * s);
      ctx.stroke();
    },

    clapper(ctx, seg, s) {
      ball(ctx, seg.len / 2, '#6b4a0a', s, false);
    },

    chappal(ctx, seg, s, env) {
      const h = seg.len / 2;
      const w1 = seg.len * 0.2;
      const w2 = seg.len * 0.16;
      ctx.beginPath();
      ctx.moveTo(0, -h);
      ctx.bezierCurveTo(w1, -h, w1 * 1.05, -h * 0.45, w1 * 0.85, -h * 0.1);
      ctx.bezierCurveTo(w1 * 0.7, h * 0.25, w2, h * 0.45, w2, h * 0.7);
      ctx.bezierCurveTo(w2, h * 1.0, -w2, h * 1.0, -w2, h * 0.7);
      ctx.bezierCurveTo(-w2, h * 0.45, -w1 * 0.75, h * 0.2, -w1 * 0.9, -h * 0.15);
      ctx.bezierCurveTo(-w1 * 1.05, -h * 0.5, -w1 * 0.6, -h, 0, -h);
      ctx.fillStyle = env.back ? '#1f5fbf' : '#f3efe6';
      shadowOn(ctx, s);
      ctx.fill();
      shadowOff(ctx);
      ctx.strokeStyle = '#1f5fbf';
      ctx.lineWidth = 2.5 * s;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.beginPath();
      if (env.back) {
        // Underside: tread grooves.
        for (let y = -h * 0.7; y < h * 0.75; y += h * 0.18) {
          ctx.moveTo(-w2 * 0.6, y);
          ctx.lineTo(w2 * 0.6, y);
        }
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
        ctx.lineWidth = 1.2 * s;
      } else {
        ctx.moveTo(-w1 * 0.95, h * 0.02);
        ctx.lineTo(0, -h * 0.62);
        ctx.lineTo(w1 * 0.95, h * 0.02);
        ctx.lineWidth = 4 * s;
      }
      ctx.stroke();
    },

    die(ctx, seg, s, env) {
      const a = seg.len * 0.86;
      const hf = a / 2;
      ctx.beginPath();
      ctx.roundRect(-hf, -hf, a, a, a * 0.22);
      ctx.fillStyle = seg.color;
      shadowOn(ctx, s);
      ctx.fill();
      shadowOff(ctx);
      // Fuzz: a dashed stroke in the same colour roughens the edge.
      ctx.setLineDash([1.2 * s, 1.8 * s]);
      ctx.strokeStyle = seg.color;
      ctx.lineWidth = 3.5 * s;
      ctx.stroke();
      ctx.setLineDash([]);
      const g = ctx.createRadialGradient(-hf * 0.4, -hf * 0.4, 0, 0, 0, a * 0.75);
      g.addColorStop(0, 'rgba(255, 255, 255, 0.3)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0.25)');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      for (const [x, y] of PIPS[env.back ? 7 - seg.face : seg.face]) {
        ctx.beginPath();
        ctx.arc(x * hf * 0.5, y * hf * 0.5, a * 0.09, 0, TAU);
        ctx.fill();
      }
    },

    disco(ctx, seg, s, env) {
      const r = seg.len / 2;
      ctx.fillStyle = '#b8b8b8';
      ctx.fillRect(-r * 0.18, -r * 1.08, r * 0.36, r * 0.16);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.fillStyle = '#4a4a55';
      shadowOn(ctx, s);
      ctx.fill();
      shadowOff(ctx);
      ctx.save();
      ctx.clip();
      const rows = 9;
      const cols = 16;
      const spin = env.twist + env.time * 0.6; // disco balls always turn
      for (let j = 0; j < rows; j++) {
        const p0 = -Math.PI / 2 + (j / rows) * Math.PI;
        const p1 = p0 + Math.PI / rows;
        const y0 = r * Math.sin(p0);
        const y1 = r * Math.sin(p1);
        const rr = r * Math.cos((p0 + p1) / 2);
        for (let k = 0; k < cols; k++) {
          const l0 = spin + (k / cols) * TAU;
          const l1 = l0 + TAU / cols;
          if (Math.cos((l0 + l1) / 2) <= 0) continue; // far side
          const x0 = rr * Math.sin(l0);
          const w = rr * Math.sin(l1) - x0 - 0.8;
          if (w <= 0) continue;
          const twinkle = Math.sin(env.time * 2.5 + k * 1.9 + j * 2.7) > 0.85 ? 100 : 0;
          const v = Math.min(255, 120 + ((k * 37 + j * 61) % 90) + twinkle);
          ctx.fillStyle = `rgb(${v}, ${v}, ${Math.min(255, v + 15)})`;
          ctx.fillRect(x0 + 0.4, y0 + 0.4, w, y1 - y0 - 0.8);
        }
      }
      const g = ctx.createRadialGradient(-r * 0.35, -r * 0.35, 0, 0, 0, r);
      g.addColorStop(0, 'rgba(255, 255, 255, 0.35)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0.45)');
      ctx.fillStyle = g;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.restore();
      // Glint.
      const gs = r * 0.28 * (0.5 + 0.5 * Math.sin(env.time * 4));
      const gx = Math.sin(env.time * 1.3) * r * 0.4;
      ctx.beginPath();
      ctx.moveTo(gx - gs, -r * 0.35);
      ctx.lineTo(gx + gs, -r * 0.35);
      ctx.moveTo(gx, -r * 0.35 - gs);
      ctx.lineTo(gx, -r * 0.35 + gs);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = Math.max(0.6, 1 * s);
      ctx.stroke();
    },

    duck(ctx, seg, s) {
      const L = seg.len;
      const h = L / 2;
      ctx.beginPath();
      ctx.arc(0, -h + 2 * s, 2.2 * s, 0, TAU);
      ctx.strokeStyle = '#888';
      ctx.lineWidth = Math.max(0.6, 1 * s);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-L * 0.04, h * 0.38, L * 0.44, L * 0.27, 0, 0, TAU);
      ctx.moveTo(-L * 0.36, h * 0.15);
      ctx.lineTo(-L * 0.56, -h * 0.12);
      ctx.lineTo(-L * 0.3, h * 0.05);
      ctx.fillStyle = '#ffd21f';
      shadowOn(ctx, s);
      ctx.fill();
      shadowOff(ctx);
      ctx.beginPath();
      ctx.arc(L * 0.1, -h * 0.32, L * 0.21, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(L * 0.33, -h * 0.24, L * 0.12, L * 0.055, 0.1, 0, TAU);
      ctx.fillStyle = '#ff8a1c';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(L * 0.15, -h * 0.4, L * 0.035, 0, TAU);
      ctx.fillStyle = '#1a1a1a';
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-L * 0.08, h * 0.36, L * 0.2, L * 0.11, -0.25, 0, Math.PI);
      ctx.strokeStyle = '#e0a400';
      ctx.lineWidth = Math.max(0.8, 1.6 * s);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-L * 0.2, h * 0.18, L * 0.12, L * 0.05, -0.4, 0, TAU);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.fill();
    },

    heart(ctx, seg, s) {
      const r = seg.len / 2;
      ctx.beginPath();
      ctx.moveTo(0, r * 0.9);
      ctx.bezierCurveTo(-r * 1.3, -r * 0.1, -r * 0.6, -r * 1.1, 0, -r * 0.4);
      ctx.bezierCurveTo(r * 0.6, -r * 1.1, r * 1.3, -r * 0.1, 0, r * 0.9);
      ctx.fillStyle = seg.color;
      shadowOn(ctx, s);
      ctx.fill();
      shadowOff(ctx);
      ctx.beginPath();
      ctx.ellipse(-r * 0.42, -r * 0.4, r * 0.15, r * 0.1, -0.6, 0, TAU);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.fill();
    },

    star(ctx, seg, s) {
      const r = seg.len / 2;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const k = i % 2 ? r * 0.45 : r;
        ctx.lineTo(Math.cos(a) * k, Math.sin(a) * k);
      }
      ctx.closePath();
      ctx.fillStyle = '#ffd84d';
      shadowOn(ctx, s);
      ctx.fill();
      shadowOff(ctx);
      ctx.strokeStyle = '#e0a800';
      ctx.lineWidth = Math.max(0.5, 0.8 * s);
      ctx.stroke();
    },

    cherries(ctx, seg, s) {
      const L = seg.len;
      const h = L / 2;
      const cr = L * 0.19;
      ctx.beginPath();
      ctx.moveTo(0, -h);
      ctx.quadraticCurveTo(-L * 0.12, -h * 0.1, -L * 0.2, h - cr * 1.8);
      ctx.moveTo(0, -h);
      ctx.quadraticCurveTo(L * 0.14, -h * 0.1, L * 0.2, h - cr * 1.8);
      ctx.strokeStyle = '#4a7a2a';
      ctx.lineWidth = Math.max(0.8, 1.4 * s);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(L * 0.12, -h * 0.82, L * 0.14, L * 0.06, -0.5, 0, TAU);
      ctx.fillStyle = '#5aa83a';
      ctx.fill();
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * L * 0.2, h - cr);
        ball(ctx, cr, '#d10f3a', s, true);
        ctx.restore();
      }
    },

    hoop(ctx, seg, s, env) {
      const r = seg.len / 2 - 2 * s;
      // Side feathers always hang towards the ground, whatever the hoop does.
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * r * 0.72, r * 0.68);
        ctx.rotate(env.down + Math.sin(env.time * 1.7 + side) * 0.15);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, 8 * s);
        ctx.strokeStyle = '#7a5230';
        ctx.lineWidth = Math.max(0.6, 1 * s);
        ctx.stroke();
        ctx.translate(0, 8 * s);
        featherShape(ctx, 24 * s, 5 * s, side < 0 ? '#c79bff' : '#ff9ec7', s, false);
        ctx.restore();
      }
      ctx.beginPath();
      const order = [0, 3, 6, 1, 4, 7, 2, 5, 0];
      order.forEach((i, n) => {
        const a = (i / 8) * TAU - Math.PI / 2;
        const x = Math.cos(a) * r * 0.94;
        const y = Math.sin(a) * r * 0.94;
        if (n === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.moveTo(r * 0.3, 0);
      ctx.arc(0, 0, r * 0.3, 0, TAU);
      ctx.strokeStyle = 'rgba(240, 228, 196, 0.95)';
      ctx.lineWidth = Math.max(0.5, 0.8 * s);
      ctx.stroke();
      ball(ctx, 2.6 * s, '#3fb6c8', s, false);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.strokeStyle = '#7a4e25';
      ctx.lineWidth = 3.4 * s;
      shadowOn(ctx, s);
      ctx.stroke();
      shadowOff(ctx);
      ctx.setLineDash([1.5 * s, 2.5 * s]);
      ctx.strokeStyle = '#c08a52';
      ctx.stroke();
      ctx.setLineDash([]);
    },

    feather(ctx, seg, s) {
      ctx.translate(0, -seg.len / 2);
      featherShape(ctx, seg.len, seg.len * 0.2, seg.tip, s, true);
    },
  };

  /**
   * How pieces look when the string twists. Flat pieces get squashed
   * (cos of the twist, never thinner than the given fraction) and show their
   * back; anything not listed is round and looks the same from every side.
   */
  const flat = {
    nazar: 0.1,
    chappal: 0.1,
    heart: 0.15,
    star: 0.15,
    die: 0.3,
    duck: 0.15,
    hoop: 0.06,
    feather: 0.1,
    leaf: 0.1,
    cherries: 0.2,
  };

  /* ------------------------------------------------------------------ */
  /* Charms                                                             */
  /* ------------------------------------------------------------------ */

  const PASTELS = ['#ffb3d1', '#fdf6ec', '#c9b6ff', '#ffd6a5', '#b9fbc0'];

  const types = {
    'nimbu-mirchi': {
      label: 'Nimbu Mirchi',
      short: 'Nimbu',
      thread: '#161616',
      repeat: true,
      build(b, n, rnd) {
        for (let i = 0; i < n; i++) {
          if (i) b.gap(2.5);
          b.item('chili', 38 + rnd() * 8, {
            mass: 0.8,
            r: 6,
            curve: (rnd() < 0.5 ? -1 : 1) * (0.35 + rnd() * 0.8),
            tint: rnd(),
            width: 9.5 + rnd() * 2.5,
            tilt: (i % 2 ? 1 : -1) * (0.08 + rnd() * 0.12),
          });
        }
        b.thread(3, { mass: 0.8 });
        b.item('lemon', 46, { mass: 3.5, wind: 1.6, r: 19, seed: 42, knotAfter: true });
        b.tassel();
      },
    },

    'nazar-beads': {
      label: 'Nazar Beads',
      short: 'Nazar',
      thread: '#13265c',
      repeat: true,
      hasNazar: true,
      build(b, n) {
        for (let i = 0; i < n; i++) {
          if (i) {
            b.gap(2);
            b.item('bead', 5, { mass: 0.2, wind: 0.3, color: '#d4a017' });
            b.gap(2);
          }
          b.item('nazar', 13, { mass: 0.5, wind: 0.6 });
        }
        b.gap(3);
        b.item('bead', 6, { mass: 0.2, color: '#d4a017' });
        b.gap(2);
        b.item('nazar', 26, { mass: 1.8, wind: 1.3, knotAfter: true });
        b.tassel();
      },
    },

    'genda-phool': {
      label: 'Genda Phool',
      short: 'Genda',
      thread: '#c0262d',
      repeat: true,
      build(b, n, rnd) {
        for (let i = 0; i < n; i++) {
          if (i) b.gap(1.5);
          b.item('marigold', 19 + rnd() * 4, { mass: 0.35, wind: 1.1, tone: i % 2, seed: i * 7 + 3 });
        }
        b.gap(2);
        b.item('leaf', 32, { mass: 0.25, wind: 1.6, drag: 0.01, r: 6 });
      },
    },

    ghungroo: {
      label: 'Ghungroo Bells',
      short: 'Ghungroo',
      thread: '#b3261e',
      repeat: true,
      build(b, n) {
        for (let i = 0; i < n; i++) {
          if (i) b.gap(3);
          b.item('ghungroo', 11, { mass: 0.45, wind: 0.5 });
        }
        b.gap(4);
        b.item('bell', 36, { mass: 2.6, wind: 0.9, r: 15 });
        b.thread(3, { mass: 0.3 });
        b.item('clapper', 7, { mass: 0.7, wind: 0.2 });
      },
    },

    'hawai-chappal': {
      label: 'Hawai Chappal',
      short: 'Chappal',
      thread: '#161616',
      build(b) {
        b.item('chappal', 76, { mass: 3, wind: 1.5, r: 15 });
        b.thread(3, { mass: 0.3 });
        b.item('bead', 7, { mass: 0.3, color: '#1f5fbf' });
        b.tassel();
      },
    },

    'fuzzy-dice': {
      label: 'Fuzzy Dice',
      short: 'Dice',
      thread: '#3a3a3a',
      build(b) {
        b.item('die', 36, { mass: 1.4, wind: 1.3, r: 17, face: 5, color: '#e8265e' });
        b.thread(12, { mass: 0.3 });
        b.thread(12, { mass: 0.3 });
        b.item('die', 36, { mass: 1.4, wind: 1.3, r: 17, face: 3, color: '#e8265e', phase: 0.9 });
      },
    },

    'disco-ball': {
      label: 'Disco Ball',
      short: 'Disco',
      thread: '#9a9a9a',
      build(b) {
        b.thread(4, { mass: 0.3 });
        b.item('disco', 58, { mass: 2.4, wind: 1, r: 29 });
      },
    },

    'rubber-duck': {
      label: 'Rubber Duck',
      short: 'Duck',
      thread: '#2a2a2a',
      build(b) {
        b.item('duck', 56, { mass: 1.3, wind: 1.3, r: 24 });
      },
    },

    'cherry-charm': {
      label: 'Y2K Cherry Charm',
      short: 'Cherry',
      thread: '#f27fb0',
      repeat: true,
      build(b, n) {
        for (let i = 0; i < n; i++) {
          if (i) b.gap(1);
          if (i % 4 === 1) b.item('heart', 11, { mass: 0.25, color: '#ff4f93' });
          else if (i % 4 === 3) b.item('star', 11, { mass: 0.25 });
          else b.item('bead', 8, { mass: 0.2, color: PASTELS[i % PASTELS.length] });
        }
        b.gap(2);
        b.item('cherries', 36, { mass: 0.9, wind: 1, r: 12 });
      },
    },

    dreamcatcher: {
      label: 'Dreamcatcher',
      short: 'Dream',
      thread: '#7a5230',
      build(b) {
        b.item('hoop', 70, { mass: 1.2, wind: 1.8, r: 35, drag: 0.004 });
        b.thread(10, { mass: 0.1 });
        b.item('bead', 7, { mass: 0.2, color: '#3fb6c8' });
        b.item('feather', 42, { mass: 0.15, wind: 2.6, r: 6, drag: 0.02, tip: '#6ec6ff' });
      },
    },
  };

  root.CharmTypes = { types, order: Object.keys(types), draw, flat, rng, shadowOn, shadowOff };
})(typeof globalThis !== 'undefined' ? globalThis : this);
