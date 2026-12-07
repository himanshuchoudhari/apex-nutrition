/*
 * Hanging charm — string physics + canvas rendering.
 *
 * Shared by the content script (charm hanging on every page) and the popup
 * (live preview and thumbnails). The charm is a Verlet rope pinned at the
 * top. Thread segments behave like string (they resist stretching but go slack
 * when pushed, or stretch like a bungee in elastic mode) while the pieces
 * threaded on it (chillies, beads, bells…) are rigid sticks. What hangs on the
 * string comes from the catalogue in charms.js.
 *
 * Extra physics, each only a few lines: gravity presets, wind levels with
 * gusts, a twisting string that spins flat pieces round, bouncing off the
 * window edges, per-piece air drag, and inertia when the browser window moves.
 */
(function (root) {
  'use strict';

  if (root.HangingCharm) return;

  const T = root.CharmTypes;

  const DEFAULTS = Object.freeze({
    enabled: true,
    charm: 'nimbu-mirchi',
    side: 'right', // 'left' | 'center' | 'right'
    size: 'medium', // 'small' | 'medium' | 'large'
    threadLength: 40, // px of bare thread between the pin and the charm (at medium)
    count: 7, // pieces on charms that repeat (chillies, beads, flowers…)
    wind: 'gentle', // 'off' | 'gentle' | 'windy'
    gravity: 'earth', // 'moon' | 'earth' | 'jupiter'
    elastic: false, // bungee string
    spin: true, // string twists and turns flat pieces round
    nazarBead: false,
    disabledHosts: [],
  });

  const SIZE_SCALE = { small: 0.75, medium: 1, large: 1.3 };
  const GRAVITY_SCALE = { moon: 0.3, earth: 1, jupiter: 2.2 };
  const WIND_SCALE = { off: 0, gentle: 1, windy: 2.4 };
  const STRUCTURAL_KEYS = ['charm', 'size', 'threadLength', 'count', 'nazarBead', 'side', 'elastic'];

  const GRAVITY = 1500; // px/s²
  const STEP = 1 / 120; // physics sub-step (s)
  const MAX_STEPS_PER_FRAME = 8;
  const ITERATIONS = 12;
  const DAMPING = 0.997;
  const MAX_STEP_MOVE = 40; // px per sub-step, keeps things sane after big jumps
  const ELASTIC_K = 0.06; // stiffness of thread in elastic mode (1 = plain string)
  const ELASTIC_REACH = 1.8; // how far an elastic string can stretch
  const BOUNCE = 0.45; // energy kept when hitting a window edge
  const TWIST_PUSH = 0.00012; // sideways swing → twist
  const TWIST_SPRING = 0.0004; // string untwisting back
  const ROPE_KINDS = { thread: true, gap: true, tassel: true };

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

  /** Recipe builder handed to each charm's build(). Lengths are in px at scale 1. */
  function builder(s) {
    const specs = [];
    const b = {
      specs,
      thread(len, o) {
        specs.push(Object.assign({ kind: 'thread', mass: 0.15, wind: 0.3 }, o, { len: len * s }));
        return b;
      },
      gap(len = 2.5, o) {
        specs.push(Object.assign({ kind: 'gap', mass: 0.5, wind: 0.2 }, o, { len: len * s }));
        return b;
      },
      item(draw, len, o = {}) {
        specs.push(Object.assign({ kind: 'item', draw, mass: 1, wind: 1 }, o, { len: len * s, r: (o.r || len / 2) * s }));
        return b;
      },
      tassel() {
        specs.push({ kind: 'tassel', len: 6 * s, mass: 0.15, wind: 0.5 });
        specs.push({ kind: 'tassel', len: 6 * s, mass: 0.08, wind: 0.5 });
        return b;
      },
    };
    return b;
  }

  function drawPin(ctx, x, y, s) {
    const r = 4.5 * s;
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, '#fff3c0');
    g.addColorStop(0.45, '#d9a933');
    g.addColorStop(1, '#7c5410');
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = g;
    T.shadowOn(ctx, s);
    ctx.fill();
    T.shadowOff(ctx);
  }

  function drawKnot(ctx, x, y, s, color) {
    ctx.beginPath();
    ctx.arc(x, y, Math.max(1, 1.9 * s), 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  class HangingCharm {
    /**
     * @param {HTMLCanvasElement} canvas  positioned (fixed/absolute) by the charm itself
     * @param {object} options            settings (see DEFAULTS) plus:
     *   viewWidth/viewHeight  size of the area the charm lives in
     *   forceSide             override `side` (popup preview hangs it in the middle)
     *   scaleMultiplier       extra scale factor
     *   maxHeight             shrink the charm so it fits this height
     *   initialSwing          starting tilt in radians (default 0.3)
     *   reducedMotion         calmer wind, no random gusts
     *   trackWindow           swing when the browser window is dragged around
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
      this.twist = 0;
      this.twistV = 0;
      this.maxSpeed = 0;
      this.sleepFrames = 0;
      this.active = false;
      this.running = false;
      this.raf = 0;
      this.grabbed = null;
      this.pointer = { x: -1e4, y: -1e4 };
      this._tick = this._tick.bind(this);
      this.build(options.initialSwing == null ? 0.3 : options.initialSwing);
    }

    /* ---------- construction ---------- */

    get type() {
      return T.types[this.opts.charm] || T.types[T.order[0]];
    }

    _specs(s) {
      const type = this.type;
      const b = builder(s);
      const tl = Math.max(4, this.opts.threadLength);
      const n = Math.max(2, Math.round(tl / 9));
      for (let i = 0; i < n; i++) b.thread(tl / n);
      if (this.opts.nazarBead && !type.hasNazar) {
        b.item('nazar', 15, { mass: 0.6, wind: 0.6 });
        b.thread(5, { mass: 0.2 });
      }
      b.thread(3, { mass: 0.5, knot: true });
      type.build(b, clamp(Math.round(this.opts.count) || 7, 1, 12), T.rng(1947));
      return b.specs;
    }

    _fitScale() {
      let s = (SIZE_SCALE[this.opts.size] || 1) * (this.opts.scaleMultiplier || 1);
      if (this.opts.maxHeight) {
        const len = this._specs(1).reduce((t, x) => t + x.len, 0) + 34; // + pin and tassel margin
        s = Math.min(s, this.opts.maxHeight / len);
      }
      return s;
    }

    anchor() {
      const s = this.s;
      const side = this.opts.forceSide || this.opts.side;
      const inset = clamp(this.opts.anchorInset || 90, 30 * s, Math.max(30 * s, this.viewW / 2));
      let x = this.viewW / 2;
      if (side === 'left') x = inset;
      else if (side === 'right') x = this.viewW - inset;
      return { x, y: 12 * s };
    }

    /** (Re)build the rope hanging straight down, tilted by `swingAngle` radians. */
    build(swingAngle = 0) {
      this.s = this._fitScale();
      const specs = this._specs(this.s);
      const a = this.anchor();
      const sin = Math.sin(swingAngle);
      const cos = Math.cos(swingAngle);
      const pts = [{ x: a.x, y: a.y, px: a.x, py: a.y, w: 0, wind: 0, drag: 0, r: 0 }];
      let depth = 0;
      this.depths = [0];
      for (const spec of specs) {
        depth += spec.len;
        this.depths.push(depth);
        const x = a.x + sin * depth;
        const y = a.y + cos * depth;
        pts.push({ x, y, px: x, py: y, w: 1 / spec.mass, wind: spec.wind, drag: spec.drag || 0, r: 0 });
      }
      this.points = pts;
      this.totalLength = depth;
      this.segs = specs.map((spec, i) =>
        Object.assign({ a: i, b: i + 1, rope: !!ROPE_KINDS[spec.kind], depth: (this.depths[i] + this.depths[i + 1]) / 2 / depth }, spec)
      );

      // Collision radius for the walls, and the piece that drives the twist.
      this.maxR = 0;
      this.lastItem = pts.length - 1;
      for (const seg of this.segs) {
        if (seg.kind !== 'item') continue;
        pts[seg.a].r = Math.max(pts[seg.a].r, seg.r * 0.7);
        pts[seg.b].r = Math.max(pts[seg.b].r, seg.r * 0.7);
        this.maxR = Math.max(this.maxR, seg.r);
        this.lastItem = seg.b;
      }

      // Bending resistance so threaded pieces don't fold onto each other.
      this.bends = [];
      for (let i = 0; i < this.segs.length - 1; i++) {
        const s1 = this.segs[i];
        const s2 = this.segs[i + 1];
        const stiff1 = s1.kind === 'item' || s1.kind === 'gap';
        const stiff2 = s2.kind === 'item' || s2.kind === 'gap';
        if (!stiff1 && !stiff2) continue;
        const both = stiff1 && stiff2;
        this.bends.push({ a: s1.a, c: s2.b, min: (s1.len + s2.len) * (both ? 0.93 : 0.8), k: both ? 0.35 : 0.12 });
      }

      this.twist = this.twistV = 0;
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
      const a = this.anchor();
      const reach = this.totalLength * (this.opts.elastic ? ELASTIC_REACH : 1) + this.maxR + 30 * this.s;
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
      if (this.opts.trackWindow) this._followWindow();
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

      // Fall asleep when nothing is moving and no wind will move it.
      const calm =
        !WIND_SCALE[this.opts.wind] && !this.grabbed && this.gust === 0 && this.maxSpeed < 0.01 && Math.abs(this.twistV) < 1e-4;
      if (calm && ++this.sleepFrames > 60) {
        this.running = false;
        return;
      }
      if (!calm) this.sleepFrames = 0;
      this.raf = requestAnimationFrame(this._tick);
    }

    /** Dragging the browser window around leaves the charm behind for a moment. */
    _followWindow() {
      const sx = root.screenX;
      const sy = root.screenY;
      if (this._sx !== undefined && (sx !== this._sx || sy !== this._sy)) {
        this.shift(clamp(this._sx - sx, -80, 80), clamp(this._sy - sy, -80, 80));
      }
      this._sx = sx;
      this._sy = sy;
    }

    /* ---------- physics ---------- */

    windAt(t) {
      const k = WIND_SCALE[this.opts.wind] ?? 1;
      const amp = (this.opts.reducedMotion ? 35 : 90) * k;
      return (Math.sin(t * 0.53) * 0.9 + Math.sin(t * 1.37 + 1.1) * 0.45 + Math.sin(t * 2.9 + 0.4) * 0.2) * amp + this.gust;
    }

    step(dt) {
      this.time += dt;
      const windK = WIND_SCALE[this.opts.wind] ?? 1;
      if (windK && !this.opts.reducedMotion && this.time > this.nextGust) {
        this.gust += (Math.random() < 0.5 ? -1 : 1) * (150 + Math.random() * 250) * windK;
        this.nextGust = this.time + (6 + Math.random() * 10) / windK;
      }
      this.gust *= 0.992;
      if (Math.abs(this.gust) < 1) this.gust = 0;

      const pts = this.points;
      const anchor = this.anchor();
      const pin = pts[0];
      pin.x = pin.px = anchor.x;
      pin.y = pin.py = anchor.y;

      const g = GRAVITY * (GRAVITY_SCALE[this.opts.gravity] || 1);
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
          const reach = this.depths[i] * (this.opts.elastic ? ELASTIC_REACH : 1);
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
        const damp = DAMPING - p.drag; // feathers and leaves feel more air
        let vx = (p.x - p.px) * damp;
        let vy = (p.y - p.py) * damp;
        const speed = Math.hypot(vx, vy);
        if (speed > MAX_STEP_MOVE) {
          vx *= MAX_STEP_MOVE / speed;
          vy *= MAX_STEP_MOVE / speed;
        }
        if (speed > maxSpeed) maxSpeed = speed;
        p.px = p.x;
        p.py = p.y;
        p.x += vx + wind * p.wind * dt2;
        p.y += vy + g * dt2;
      }
      this.maxSpeed = maxSpeed;

      const threadK = this.opts.elastic ? ELASTIC_K : 1;
      for (let it = 0; it < ITERATIONS; it++) {
        for (const seg of this.segs) {
          this._solve(seg.a, seg.b, seg.len, seg.rope ? 1 : 0, seg.kind === 'thread' ? threadK : 1);
        }
        for (const bend of this.bends) this._solve(bend.a, bend.c, bend.min, -1, bend.k);
      }

      // Bounce off the window edges (pieces stay fully on screen).
      const W = this.viewW;
      const H = this.viewH;
      for (let i = 1; i < pts.length; i++) {
        if (grabbed && grabbed.i === i) continue;
        const p = pts[i];
        const lo = p.r + 1;
        const hi = W - p.r - 1;
        if (lo < hi) {
          if (p.x < lo) {
            const vx = p.x - p.px;
            p.x = lo;
            p.px = lo + vx * BOUNCE;
          } else if (p.x > hi) {
            const vx = p.x - p.px;
            p.x = hi;
            p.px = hi + vx * BOUNCE;
          }
        }
        const floor = H - p.r - 1;
        if (p.y > floor) {
          const vy = p.y - p.py;
          p.y = floor;
          p.py = floor + vy * BOUNCE;
          p.px = p.x - (p.x - p.px) * 0.7; // floor friction
        } else if (p.y < 2) p.y = 2;
      }

      // Twist: swinging sideways winds the string up, and it unwinds again.
      if (this.opts.spin) {
        const p = pts[this.lastItem];
        this.twistV = (this.twistV + (p.x - p.px) * TWIST_PUSH - this.twist * TWIST_SPRING) * 0.993;
        this.twist += this.twistV;
      } else {
        this.twist = this.twistV = 0;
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
      let best = -1;
      let bestD = Infinity;
      for (let i = 0; i < this.segs.length; i++) {
        const seg = this.segs[i];
        const d = distToSegment(x, y, this.points[seg.a], this.points[seg.b]);
        const limit = seg.kind === 'item' ? seg.r + 3 * this.s : 6 * Math.max(this.s, 0.6);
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
      const r = 24 * this.s;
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

    /** Move everything (but not its velocity) — the pin stays put, so the string swings. */
    shift(dx, dy) {
      for (let i = 1; i < this.points.length; i++) {
        const p = this.points[i];
        p.x += dx;
        p.px += dx;
        p.y += dy;
        p.py += dy;
      }
      this.wake();
    }

    /** A good shove (and a spin), for the popup's "swing it" button. */
    swing() {
      const dir = Math.random() < 0.5 ? -1 : 1;
      this.gust += dir * 900;
      if (this.opts.spin) this.twistV += dir * 0.06;
      this.wake();
    }

    /* ---------- rendering ---------- */

    render() {
      const ctx = this.ctx;
      const r = this.region;
      const s = this.s;
      const pts = this.points;
      const color = this.type.thread;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, r.w, r.h);
      ctx.translate(-r.x, -r.y);

      // Thread: one smooth curve through every point (it runs through the pieces).
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i].x + pts[i + 1].x) / 2;
        const my = (pts[i].y + pts[i + 1].y) / 2;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
      }
      const end = pts[pts.length - 1];
      ctx.lineTo(end.x, end.y);
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(0.8, 1.3 * s);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Frayed tassel end.
      if (this.segs[this.segs.length - 1].kind === 'tassel') {
        const prev = pts[pts.length - 2];
        const ang = Math.atan2(end.y - prev.y, end.x - prev.x);
        ctx.lineWidth = Math.max(0.5, 0.8 * s);
        for (const off of [-0.45, 0, 0.45]) {
          ctx.beginPath();
          ctx.moveTo(end.x, end.y);
          ctx.lineTo(end.x + Math.cos(ang + off) * 5 * s, end.y + Math.sin(ang + off) * 5 * s);
          ctx.stroke();
        }
      }

      const env = { time: this.time, twist: 0, back: false, down: 0 };
      for (const seg of this.segs) {
        const a = pts[seg.a];
        const b = pts[seg.b];
        if (seg.knot) drawKnot(ctx, a.x, a.y, s, color);
        if (seg.kind !== 'item') continue;
        const angle = Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2 + (seg.tilt || 0);
        const twist = this.twist * (0.5 + 0.5 * seg.depth) + (seg.phase || 0);
        const minWidth = T.flat[seg.draw];
        ctx.save();
        ctx.translate((a.x + b.x) / 2, (a.y + b.y) / 2);
        ctx.rotate(angle);
        env.twist = twist;
        env.down = -angle;
        env.back = false;
        if (minWidth !== undefined && this.opts.spin) {
          let sx = Math.cos(twist);
          env.back = sx < 0;
          if (Math.abs(sx) < minWidth) sx = env.back ? -minWidth : minWidth;
          ctx.scale(sx, 1);
        }
        T.draw[seg.draw](ctx, seg, s, env);
        ctx.restore();
        if (seg.knotAfter) drawKnot(ctx, b.x, b.y, s, color);
      }

      drawPin(ctx, pts[0].x, pts[0].y, s);
    }
  }

  HangingCharm.DEFAULTS = DEFAULTS;
  HangingCharm.types = T;
  root.HangingCharm = HangingCharm;
})(typeof globalThis !== 'undefined' ? globalThis : this);
