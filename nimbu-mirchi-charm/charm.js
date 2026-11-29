/*
 * Nimbu Mirchi Nazar Charm — string physics + canvas rendering.
 *
 * Shared by the content script (charm hanging on every page) and the popup
 * (live preview). The charm is a Verlet rope pinned at the top: bare black
 * thread, seven green chillies threaded one below the other, a lemon at the
 * bottom and a little frayed tassel. Thread segments behave like string (they
 * resist stretching but go slack when pushed), while chillies and the lemon
 * are rigid sticks.
 */
(function (root) {
  'use strict';

  if (root.NimbuMirchiCharm) return;

  const DEFAULTS = Object.freeze({
    enabled: true,
    side: 'right', // 'left' | 'center' | 'right'
    size: 'medium', // 'small' | 'medium' | 'large'
    threadLength: 40, // px of bare thread between the pin and the charm (at medium)
    chilies: 7,
    breeze: true,
    nazarBead: false,
    disabledHosts: [],
  });

  const SIZE_SCALE = { small: 0.75, medium: 1, large: 1.3 };
  const STRUCTURAL_KEYS = ['size', 'threadLength', 'chilies', 'nazarBead', 'side'];

  const GRAVITY = 1500; // px/s²
  const STEP = 1 / 120; // physics sub-step (s)
  const MAX_STEPS_PER_FRAME = 8;
  const ITERATIONS = 12;
  const DAMPING = 0.997;
  const MAX_STEP_MOVE = 40; // px per sub-step, keeps things sane after big jumps
  const ROPE_KINDS = { thread: true, gap: true, tassel: true };

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function distToSegment(px, py, a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy || 1e-6;
    const t = clamp(((px - a.x) * dx + (py - a.y) * dy) / len2, 0, 1);
    return Math.hypot(px - (a.x + dx * t), py - (a.y + dy * t));
  }

  /* ------------------------------------------------------------------ */
  /* Drawing helpers (local coordinates, +y runs down the thread)        */
  /* ------------------------------------------------------------------ */

  function setShadow(ctx, s) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
    ctx.shadowBlur = 5 * s;
    ctx.shadowOffsetX = 2 * s;
    ctx.shadowOffsetY = 3 * s;
  }

  function clearShadow(ctx) {
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
  }

  /** Green chilli hanging from (0,0), stem up, tip pointing down to (≈0, len). */
  function drawChili(ctx, len, width, curve, tint, s, shadow) {
    const L = len * 0.97;
    const hw = width / 2;
    const N = 20;
    const left = [];
    const right = [];
    for (let k = 0; k <= N; k++) {
      const t = k / N;
      const shoulder = t < 0.12 ? Math.sqrt(t / 0.12) : 1;
      const half = hw * shoulder * Math.pow(1 - t, 0.7);
      const cx = curve * hw * 1.7 * t * t;
      left.push(cx - half, t * L);
      right.push(cx + half, t * L);
    }

    ctx.beginPath();
    ctx.moveTo(left[0], left[1]);
    for (let k = 2; k < left.length; k += 2) ctx.lineTo(left[k], left[k + 1]);
    for (let k = right.length - 2; k >= 0; k -= 2) ctx.lineTo(right[k], right[k + 1]);
    ctx.closePath();

    const hue = 92 + tint * 18;
    const g = ctx.createLinearGradient(-hw, 0, hw, 0);
    g.addColorStop(0, `hsl(${hue}, 62%, 24%)`);
    g.addColorStop(0.35, `hsl(${hue}, 64%, 40%)`);
    g.addColorStop(0.6, `hsl(${hue}, 60%, 34%)`);
    g.addColorStop(1, `hsl(${hue}, 66%, 20%)`);
    ctx.fillStyle = g;
    if (shadow) setShadow(ctx, s);
    ctx.fill();
    clearShadow(ctx);

    // Glossy highlight along the body.
    ctx.beginPath();
    for (let k = 3; k <= 14; k++) {
      const t = k / N;
      const half = hw * Math.pow(1 - t, 0.7);
      const x = curve * hw * 1.7 * t * t - half * 0.4;
      if (k === 3) ctx.moveTo(x, t * L);
      else ctx.lineTo(x, t * L);
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = Math.max(0.6, 0.9 * s);
    ctx.lineCap = 'round';
    ctx.stroke();

    // Calyx cap.
    ctx.beginPath();
    ctx.ellipse(0, 1.6 * s, hw * 1.08, 2.5 * s, 0, 0, Math.PI * 2);
    ctx.fillStyle = `hsl(${hue - 12}, 45%, 24%)`;
    ctx.fill();

    // Little stalk curling up beside the thread.
    ctx.beginPath();
    ctx.moveTo(0, 0.5 * s);
    ctx.quadraticCurveTo(-curve * 2.5 * s, -2.5 * s, -curve * 4 * s, -4.5 * s);
    ctx.strokeStyle = `hsl(${hue - 25}, 40%, 38%)`;
    ctx.lineWidth = Math.max(0.8, 1.5 * s);
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  /** Lemon centred on (0,0), long axis along y (the thread pierces it lengthwise). */
  function drawLemon(ctx, len, seed, s, shadow) {
    const h = len / 2;
    const w = len * 0.41;
    const bh = h * 0.88;

    const g = ctx.createRadialGradient(-w * 0.35, -h * 0.3, h * 0.05, 0, 0, h * 1.15);
    g.addColorStop(0, '#fffbc4');
    g.addColorStop(0.3, '#ffe74d');
    g.addColorStop(0.72, '#f3c512');
    g.addColorStop(1, '#c48d00');

    // Body.
    ctx.beginPath();
    ctx.moveTo(0, -bh);
    ctx.bezierCurveTo(w * 0.62, -bh, w, -bh * 0.55, w, 0);
    ctx.bezierCurveTo(w, bh * 0.55, w * 0.62, bh, 0, bh);
    ctx.bezierCurveTo(-w * 0.62, bh, -w, bh * 0.55, -w, 0);
    ctx.bezierCurveTo(-w, -bh * 0.55, -w * 0.62, -bh, 0, -bh);
    ctx.closePath();
    ctx.fillStyle = g;
    if (shadow) setShadow(ctx, s);
    ctx.fill();
    clearShadow(ctx);
    ctx.strokeStyle = 'rgba(150, 100, 0, 0.35)';
    ctx.lineWidth = Math.max(0.5, 0.8 * s);
    ctx.stroke();

    // Pointy nubs at both ends.
    ctx.fillStyle = '#e9b80c';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(0, dir * h * 0.9, w * 0.2, h * 0.13, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Peel pores.
    const rnd = mulberry32(seed);
    ctx.fillStyle = 'rgba(165, 115, 0, 0.3)';
    for (let i = 0; i < 28; i++) {
      const a = rnd() * Math.PI * 2;
      const r = Math.sqrt(rnd()) * 0.85;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * w * r, Math.sin(a) * bh * r, Math.max(0.35, 0.55 * s), 0, Math.PI * 2);
      ctx.fill();
    }

    // Shine.
    ctx.beginPath();
    ctx.ellipse(-w * 0.4, -h * 0.28, w * 0.17, h * 0.26, 0.25, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.fill();
  }

  /** Blue evil-eye (nazar) bead centred on (0,0). */
  function drawNazar(ctx, r, s, shadow) {
    const rings = [
      [1, '#0d3f9e'],
      [0.7, '#ffffff'],
      [0.5, '#4fb3f2'],
      [0.26, '#0b0b14'],
    ];
    rings.forEach(([k, color], i) => {
      ctx.beginPath();
      ctx.arc(0, 0, r * k, 0, Math.PI * 2);
      ctx.fillStyle = color;
      if (i === 0 && shadow) setShadow(ctx, s);
      ctx.fill();
      clearShadow(ctx);
    });
    ctx.beginPath();
    ctx.arc(-r * 0.32, -r * 0.36, r * 0.17, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.fill();
  }

  /** Brass pin the string hangs from. */
  function drawPin(ctx, x, y, s) {
    const r = 4.5 * s;
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, '#fff3c0');
    g.addColorStop(0.45, '#d9a933');
    g.addColorStop(1, '#7c5410');
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = g;
    setShadow(ctx, s);
    ctx.fill();
    clearShadow(ctx);
  }

  function drawKnot(ctx, x, y, s) {
    ctx.beginPath();
    ctx.arc(x, y, Math.max(1, 1.9 * s), 0, Math.PI * 2);
    ctx.fillStyle = '#121212';
    ctx.fill();
  }

  /* ------------------------------------------------------------------ */
  /* The charm                                                          */
  /* ------------------------------------------------------------------ */

  class NimbuMirchiCharm {
    /**
     * @param {HTMLCanvasElement} canvas  positioned (fixed/absolute) by the charm itself
     * @param {object} options            settings (see DEFAULTS) plus:
     *   viewWidth/viewHeight  size of the area the charm lives in
     *   forceSide             override `side` (popup preview hangs it in the middle)
     *   scaleMultiplier       extra scale factor (popup preview is smaller)
     *   maxHeight             shrink the charm so it fits this height
     *   reducedMotion         calmer breeze, no random gusts
     */
    constructor(canvas, options = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.opts = Object.assign({}, DEFAULTS, options);
      this.viewW = options.viewWidth || 300;
      this.viewH = options.viewHeight || 300;
      this.points = [];
      this.segs = [];
      this.bends = [];
      this.depths = [];
      this.region = { x: 0, y: 0, w: 1, h: 1 };
      this.dpr = 1;
      this.time = 0;
      this.acc = 0;
      this.last = 0;
      this.gust = 0;
      this.nextGust = 4 + Math.random() * 6;
      this.maxSpeed = 0;
      this.sleepFrames = 0;
      this.active = false;
      this.running = false;
      this.raf = 0;
      this.grabbed = null;
      this.pointer = { x: -1e4, y: -1e4, t: 0 };
      this._tick = this._tick.bind(this);
      this.build(0.3);
    }

    /* ---------- construction ---------- */

    get scale() {
      let s = (SIZE_SCALE[this.opts.size] || 1) * (this.opts.scaleMultiplier || 1);
      if (this.opts.maxHeight) {
        const unit = this._lengthAtScale(1) + 34; // + pin and tassel margin
        s = Math.min(s, this.opts.maxHeight / unit);
      }
      return s;
    }

    _lengthAtScale(s) {
      const n = clamp(Math.round(this.opts.chilies) || 7, 1, 12);
      return (
        this.opts.threadLength * s +
        (this.opts.nazarBead ? 20 * s : 0) +
        3 * s +
        n * 42 * s +
        (n - 1) * 2.5 * s +
        3 * s +
        46 * s +
        12 * s
      );
    }

    anchor() {
      const s = this.scale;
      const side = this.opts.forceSide || this.opts.side;
      const inset = clamp(this.opts.anchorInset || 90, 30 * s, Math.max(30 * s, this.viewW / 2));
      let x = this.viewW / 2;
      if (side === 'left') x = inset;
      else if (side === 'right') x = this.viewW - inset;
      return { x, y: 12 * s };
    }

    /** (Re)build the rope hanging straight down, tilted by `swingAngle` radians. */
    build(swingAngle = 0) {
      const s = this.scale;
      const rnd = mulberry32(1947);
      const specs = [];
      const threadLen = Math.max(4, this.opts.threadLength * s);
      const nThread = Math.max(2, Math.round(threadLen / (9 * s)));
      for (let i = 0; i < nThread; i++) {
        specs.push({ kind: 'thread', len: threadLen / nThread, mass: 0.15, wind: 0.3 });
      }
      if (this.opts.nazarBead) {
        specs.push({ kind: 'bead', len: 15 * s, mass: 0.6, wind: 0.6 });
        specs.push({ kind: 'thread', len: 5 * s, mass: 0.2, wind: 0.3 });
      }
      specs.push({ kind: 'thread', len: 3 * s, mass: 0.5, wind: 0.3, knot: true });
      const n = clamp(Math.round(this.opts.chilies) || 7, 1, 12);
      for (let i = 0; i < n; i++) {
        if (i > 0) specs.push({ kind: 'gap', len: 2.5 * s, mass: 0.5, wind: 0.2 });
        specs.push({
          kind: 'chili',
          len: (38 + rnd() * 8) * s,
          mass: 0.8,
          wind: 1,
          curve: (rnd() < 0.5 ? -1 : 1) * (0.35 + rnd() * 0.8),
          tint: rnd(),
          width: (9.5 + rnd() * 2.5) * s,
          tilt: (i % 2 ? 1 : -1) * (0.08 + rnd() * 0.12),
        });
      }
      specs.push({ kind: 'thread', len: 3 * s, mass: 0.8, wind: 0.3 });
      specs.push({ kind: 'lemon', len: 46 * s, mass: 3.5, wind: 1.6, seed: 42 });
      specs.push({ kind: 'tassel', len: 6 * s, mass: 0.15, wind: 0.5 });
      specs.push({ kind: 'tassel', len: 6 * s, mass: 0.08, wind: 0.5 });

      const a = this.anchor();
      const sin = Math.sin(swingAngle);
      const cos = Math.cos(swingAngle);
      const pts = [{ x: a.x, y: a.y, px: a.x, py: a.y, w: 0, wind: 0 }];
      let depth = 0;
      this.depths = [0];
      for (const spec of specs) {
        depth += spec.len;
        this.depths.push(depth);
        const x = a.x + sin * depth;
        const y = a.y + cos * depth;
        pts.push({ x, y, px: x, py: y, w: 1 / spec.mass, wind: spec.wind });
      }
      this.points = pts;
      this.segs = specs.map((spec, i) => Object.assign({ a: i, b: i + 1, rope: !!ROPE_KINDS[spec.kind] }, spec));

      // Bending resistance so the threaded chillies don't fold onto each other.
      this.bends = [];
      for (let i = 0; i < this.segs.length - 1; i++) {
        const s1 = this.segs[i];
        const s2 = this.segs[i + 1];
        const stiff1 = !ROPE_KINDS[s1.kind] || s1.kind === 'gap';
        const stiff2 = !ROPE_KINDS[s2.kind] || s2.kind === 'gap';
        if (!stiff1 && !stiff2) continue;
        const both = stiff1 && stiff2;
        this.bends.push({
          a: s1.a,
          c: s2.b,
          min: (s1.len + s2.len) * (both ? 0.93 : 0.8),
          k: both ? 0.35 : 0.12,
        });
      }

      this.totalLength = depth;
      this.grabbed = null;
      this._layoutRegion();
    }

    /* ---------- layout ---------- */

    setViewport(w, h) {
      this.viewW = w;
      this.viewH = h;
      this._layoutRegion();
      this.wake();
    }

    _layoutRegion() {
      const s = this.scale;
      const a = this.anchor();
      const reach = this.totalLength + 30 * s;
      const x0 = Math.floor(clamp(a.x - reach, 0, this.viewW));
      const x1 = Math.ceil(clamp(a.x + reach, 0, this.viewW));
      const y1 = Math.ceil(clamp(a.y + reach, 0, this.viewH));
      this.region = { x: x0, y: 0, w: Math.max(1, x1 - x0), h: Math.max(1, y1) };

      this.dpr = Math.min(2, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1);
      const st = this.canvas.style;
      st.left = this.region.x + 'px';
      st.top = this.region.y + 'px';
      st.width = this.region.w + 'px';
      st.height = this.region.h + 'px';
      this.canvas.width = Math.round(this.region.w * this.dpr);
      this.canvas.height = Math.round(this.region.h * this.dpr);
    }

    setOptions(next) {
      let structural = false;
      for (const key of Object.keys(next)) {
        if (STRUCTURAL_KEYS.includes(key) && next[key] !== this.opts[key]) structural = true;
      }
      Object.assign(this.opts, next);
      if (structural) this.build(0.35 * (Math.random() < 0.5 ? -1 : 1));
      this.wake();
    }

    /* ---------- animation loop ---------- */

    start() {
      this.active = true;
      this.wake();
    }

    stop() {
      this.active = false;
      this.running = false;
      cancelAnimationFrame(this.raf);
    }

    wake() {
      this.sleepFrames = 0;
      if (!this.active || this.running) return;
      this.running = true;
      this.last = performance.now();
      this.raf = requestAnimationFrame(this._tick);
    }

    _tick(now) {
      if (!this.running) return;
      const dt = Math.min((now - this.last) / 1000, 0.05);
      this.last = now;
      this.acc += dt;
      let steps = 0;
      while (this.acc >= STEP && steps < MAX_STEPS_PER_FRAME) {
        this.step(STEP);
        this.acc -= STEP;
        steps++;
      }
      if (steps === MAX_STEPS_PER_FRAME) this.acc = 0;
      this.render();

      // Fall asleep when nothing is moving and no breeze will move it.
      const calm = !this.opts.breeze && !this.grabbed && this.gust === 0 && this.maxSpeed < 0.01;
      if (calm && ++this.sleepFrames > 60) {
        this.running = false;
        return;
      }
      if (!calm) this.sleepFrames = 0;
      this.raf = requestAnimationFrame(this._tick);
    }

    /* ---------- physics ---------- */

    windAt(t) {
      let w = 0;
      if (this.opts.breeze) {
        const amp = this.opts.reducedMotion ? 35 : 90;
        w += (Math.sin(t * 0.53) * 0.9 + Math.sin(t * 1.37 + 1.1) * 0.45 + Math.sin(t * 2.9 + 0.4) * 0.2) * amp;
      }
      return w + this.gust;
    }

    step(dt) {
      this.time += dt;
      if (this.opts.breeze && !this.opts.reducedMotion && this.time > this.nextGust) {
        this.gust += (Math.random() < 0.5 ? -1 : 1) * (150 + Math.random() * 250);
        this.nextGust = this.time + 6 + Math.random() * 10;
      }
      this.gust *= 0.992;
      if (Math.abs(this.gust) < 1) this.gust = 0;

      const pts = this.points;
      const anchor = this.anchor();
      const pin = pts[0];
      pin.x = pin.px = anchor.x;
      pin.y = pin.py = anchor.y;

      const wind = this.windAt(this.time);
      const dt2 = dt * dt;
      const grabbed = this.grabbed;
      let maxSpeed = 0;

      for (let i = 1; i < pts.length; i++) {
        const p = pts[i];
        if (grabbed && grabbed.i === i) {
          // Follow the pointer, but the string can only reach so far from the pin.
          let tx = this.pointer.x + grabbed.ox;
          let ty = this.pointer.y + grabbed.oy;
          const reach = this.depths[i];
          const d = Math.hypot(tx - anchor.x, ty - anchor.y);
          if (d > reach) {
            tx = anchor.x + ((tx - anchor.x) * reach) / d;
            ty = anchor.y + ((ty - anchor.y) * reach) / d;
          }
          p.px = p.x;
          p.py = p.y;
          p.x = tx;
          p.y = ty;
          continue;
        }
        let vx = (p.x - p.px) * DAMPING;
        let vy = (p.y - p.py) * DAMPING;
        const speed = Math.hypot(vx, vy);
        if (speed > MAX_STEP_MOVE) {
          vx *= MAX_STEP_MOVE / speed;
          vy *= MAX_STEP_MOVE / speed;
        }
        if (speed > maxSpeed) maxSpeed = speed;
        p.px = p.x;
        p.py = p.y;
        p.x += vx + wind * p.wind * dt2;
        p.y += vy + GRAVITY * dt2;
      }
      this.maxSpeed = maxSpeed;

      const W = this.viewW;
      const H = this.viewH;
      for (let it = 0; it < ITERATIONS; it++) {
        for (const seg of this.segs) this._solve(seg.a, seg.b, seg.len, seg.rope ? 1 : 0, 1);
        for (const bend of this.bends) this._solve(bend.a, bend.c, bend.min, -1, bend.k);
        for (let i = 1; i < pts.length; i++) {
          const p = pts[i];
          if (p.x < 2) p.x = 2;
          else if (p.x > W - 2) p.x = W - 2;
          if (p.y > H - 2) {
            p.y = H - 2;
            p.px = p.x - (p.x - p.px) * 0.6; // floor friction
          } else if (p.y < 2) p.y = 2;
        }
      }
    }

    /** mode 0: stick, 1: rope (max length only), -1: strut (min length only). */
    _solve(ia, ib, len, mode, k) {
      const a = this.points[ia];
      const b = this.points[ib];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1e-6;
      if (mode === 1 && d <= len) return;
      if (mode === -1 && d >= len) return;
      const g = this.grabbed ? this.grabbed.i : -1;
      const wa = ia === g ? 0 : a.w;
      const wb = ib === g ? 0 : b.w;
      const sum = wa + wb;
      if (!sum) return;
      const f = ((d - len) / (d * sum)) * k;
      a.x += dx * f * wa;
      a.y += dy * f * wa;
      b.x -= dx * f * wb;
      b.y -= dy * f * wb;
    }

    /* ---------- interaction ---------- */

    /** Index of the segment under (x, y) in view coordinates, or -1. */
    hitTest(x, y) {
      const s = this.scale;
      const pad = { thread: 6, gap: 9, tassel: 7, chili: 10, bead: 10, lemon: 20 };
      let best = -1;
      let bestD = Infinity;
      for (let i = 0; i < this.segs.length; i++) {
        const seg = this.segs[i];
        const d = distToSegment(x, y, this.points[seg.a], this.points[seg.b]);
        const limit = (pad[seg.kind] || 6) * Math.max(s, 0.6);
        if (d <= limit && d < bestD) {
          bestD = d;
          best = i;
        }
      }
      return best;
    }

    isGrabbing() {
      return !!this.grabbed;
    }

    grab(x, y) {
      const hit = this.hitTest(x, y);
      if (hit < 0) return false;
      const seg = this.segs[hit];
      const a = this.points[seg.a];
      const b = this.points[seg.b];
      let i = Math.hypot(x - a.x, y - a.y) < Math.hypot(x - b.x, y - b.y) ? seg.a : seg.b;
      if (i === 0) i = seg.b;
      const p = this.points[i];
      this.pointer.x = x;
      this.pointer.y = y;
      this.grabbed = { i, ox: p.x - x, oy: p.y - y };
      this.wake();
      return true;
    }

    release() {
      this.grabbed = null;
      this.wake();
    }

    /** Track the pointer; brushing past the charm nudges it. */
    pointerMove(x, y) {
      const dx = clamp(x - this.pointer.x, -60, 60);
      const dy = clamp(y - this.pointer.y, -60, 60);
      this.pointer.x = x;
      this.pointer.y = y;
      if (this.grabbed) {
        this.wake();
        return;
      }
      const r = 24 * this.scale;
      let touched = false;
      for (let i = 1; i < this.points.length; i++) {
        const p = this.points[i];
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < r) {
          const f = 0.12 * (1 - d / r);
          p.px -= dx * f;
          p.py -= dy * f;
          touched = true;
        }
      }
      if (touched) this.wake();
    }

    /** Scrolling the page makes the charm jiggle. */
    scrollImpulse(delta) {
      const k = clamp(delta, -80, 80);
      if (Math.abs(k) < 0.5) return;
      if (!this._scrollSide || Math.random() < 0.05) this._scrollSide = Math.random() < 0.5 ? -1 : 1;
      const n = this.points.length - 1;
      for (let i = 1; i <= n; i++) {
        const depth = i / n;
        const p = this.points[i];
        p.py += k * 0.04 * depth;
        p.px -= this._scrollSide * Math.abs(k) * 0.05 * depth;
      }
      this.wake();
    }

    /** A good shove, for the popup's "swing it" button. */
    swing() {
      this.gust += (Math.random() < 0.5 ? -1 : 1) * 900;
      this.wake();
    }

    /* ---------- rendering ---------- */

    render() {
      const ctx = this.ctx;
      const r = this.region;
      const s = this.scale;
      const pts = this.points;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, r.w, r.h);
      ctx.translate(-r.x, -r.y);

      // Thread: one smooth curve through every point (it runs through the items).
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i].x + pts[i + 1].x) / 2;
        const my = (pts[i].y + pts[i + 1].y) / 2;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
      }
      const end = pts[pts.length - 1];
      ctx.lineTo(end.x, end.y);
      ctx.strokeStyle = '#161616';
      ctx.lineWidth = Math.max(0.8, 1.3 * s);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Frayed tassel end.
      const prev = pts[pts.length - 2];
      const ang = Math.atan2(end.y - prev.y, end.x - prev.x);
      ctx.lineWidth = Math.max(0.5, 0.8 * s);
      for (const off of [-0.45, 0, 0.45]) {
        ctx.beginPath();
        ctx.moveTo(end.x, end.y);
        ctx.lineTo(end.x + Math.cos(ang + off) * 5 * s, end.y + Math.sin(ang + off) * 5 * s);
        ctx.stroke();
      }

      for (const seg of this.segs) {
        const a = pts[seg.a];
        const b = pts[seg.b];
        if (seg.knot) drawKnot(ctx, a.x, a.y, s);
        if (seg.kind !== 'chili' && seg.kind !== 'lemon' && seg.kind !== 'bead') continue;
        const angle = Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2;
        ctx.save();
        if (seg.kind === 'chili') {
          ctx.translate(a.x, a.y);
          ctx.rotate(angle + seg.tilt);
          drawChili(ctx, seg.len, seg.width, seg.curve, seg.tint, s, true);
        } else {
          ctx.translate((a.x + b.x) / 2, (a.y + b.y) / 2);
          ctx.rotate(angle);
          if (seg.kind === 'lemon') drawLemon(ctx, seg.len, seg.seed, s, true);
          else drawNazar(ctx, seg.len / 2, s, true);
        }
        ctx.restore();
        if (seg.kind === 'lemon') drawKnot(ctx, b.x, b.y, s);
      }

      drawPin(ctx, pts[0].x, pts[0].y, s);
    }
  }

  NimbuMirchiCharm.DEFAULTS = DEFAULTS;
  NimbuMirchiCharm.draw = { chili: drawChili, lemon: drawLemon, nazar: drawNazar, pin: drawPin, knot: drawKnot };
  root.NimbuMirchiCharm = NimbuMirchiCharm;
})(typeof globalThis !== 'undefined' ? globalThis : this);
