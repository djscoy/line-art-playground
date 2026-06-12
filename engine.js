/* ============================================================
   Line-Art Engine — interactive geometric line art on canvas.
   Vanilla JS. One engine, four styles, switchable interactions.
   Styles:    constellation | grid | mosaic | squares | oceanWaves
   Interact:  repel | attract | warp | trail
   ============================================================ */
(function () {
  "use strict";

  // ---- palette resolver -------------------------------------------------
  // Returns colors as {r,g,b} or hex; callers build rgba() strings.
  const PALETTES = {
    cyan: {
      light: { bg: "#fbfdff", line: [10, 132, 180], bright: [12, 199, 222], node: [4, 86, 140], fill: [34, 211, 238], glow: [56, 230, 245] },
      dark:  { bg: "#04141f", line: [56, 196, 222], bright: [120, 240, 255], node: [180, 246, 255], fill: [22, 200, 230], glow: [120, 240, 255] }
    },
    scoy: {
      light: { bg: "#fbf6ee", line: [139, 109, 72], bright: [176, 138, 92], node: [60, 44, 26], fill: [139, 109, 72], glow: [200, 160, 110] },
      dark:  { bg: "#0b111e", line: [139, 109, 72], bright: [206, 170, 116], node: [254, 236, 218], fill: [139, 109, 72], glow: [222, 184, 130] }
    },
    mono: {
      light: { bg: "#ffffff", line: [24, 24, 27], bright: [0, 0, 0], node: [9, 9, 11], fill: [39, 39, 42], glow: [82, 82, 91] },
      dark:  { bg: "#000000", line: [205, 210, 220], bright: [255, 255, 255], node: [240, 240, 245], fill: [160, 160, 170], glow: [255, 255, 255] }
    }
  };

  // Build a {bg,line,bright,node,fill,glow} palette from a single picked color.
  function customPalette(hex, theme) {
    const B = hexToRgb(hex) || [56, 197, 245];
    if (theme === "light") {
      return { bg: "#ffffff", line: shade(B, 0.15), bright: shade(B, 0.32), node: shade(B, 0.45), fill: B, glow: shade(B, 0.08) };
    }
    return { bg: "#000000", line: B, bright: tint(B, 0.45), node: tint(B, 0.6), fill: B, glow: tint(B, 0.5) };
  }

  function rgba(c, a) { return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")"; }

  // ---- small helpers ----------------------------------------------------
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  // any-color support: derive a full palette from one picked hex
  function hexToRgb(h) {
    h = String(h || "").replace("#", "");
    if (h.length === 3) h = h.replace(/./g, (c) => c + c);
    const n = parseInt(h.slice(0, 6), 16);
    if (Number.isNaN(n)) return null;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const tint = (c, t) => [Math.round(lerp(c[0], 255, t)), Math.round(lerp(c[1], 255, t)), Math.round(lerp(c[2], 255, t))];
  const shade = (c, t) => [Math.round(c[0] * (1 - t)), Math.round(c[1] * (1 - t)), Math.round(c[2] * (1 - t))];

  class LineArtEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = 0; this.h = 0;
      this.t = 0;
      this.raf = null;

      // pointer
      this.px = -9999; this.py = -9999;       // current
      this.tpx = -9999; this.tpy = -9999;     // target (eased)
      this.active = false;
      this.pressed = false;
      this.trail = [];                         // cursor path for trail mode

      // ripples (click)
      this.ripples = [];

      // params (sane defaults; overwritten by setParams)
      this.p = {
        style: "constellation",
        interaction: "repel",
        palette: "cyan",
        theme: "dark",
        density: 0.5,     // 0..1
        radius: 180,      // px influence
        strength: 1,      // 0..2
        lineWeight: 1.2,
        ambient: true,
        showDots: true,
        speed: 0.5        // ambient drift speed 0..1
      };

      this._needsBuild = true;
      this._bind();
    }

    _bind() {
      const c = this.canvas;
      const onMove = (x, y) => { this.tpx = x; this.tpy = y; this.active = true; };
      c.addEventListener("pointermove", (e) => {
        const r = c.getBoundingClientRect();
        onMove(e.clientX - r.left, e.clientY - r.top);
        if (this.p.interaction === "trail" && this.active) {
          this.trail.push({ x: this.tpx, y: this.tpy, life: 1 });
          if (this.trail.length > 240) this.trail.shift();
        }
      });
      c.addEventListener("pointerdown", (e) => {
        const r = c.getBoundingClientRect();
        this.tpx = e.clientX - r.left; this.tpy = e.clientY - r.top;
        this.px = this.tpx; this.py = this.tpy;
        this.active = true; this.pressed = true;
        this.ripples.push({ x: this.tpx, y: this.tpy, r: 0, life: 1 });
      });
      window.addEventListener("pointerup", () => { this.pressed = false; });
      c.addEventListener("pointerleave", () => { this.active = false; });
      c.addEventListener("pointercancel", () => { this.active = false; });
    }

    setParams(next) {
      const prev = this.p;
      this.p = Object.assign({}, prev, next);
      // rebuild geometry when structural params change
      if (next.style !== undefined && next.style !== prev.style) this._needsBuild = true;
      if (next.density !== undefined && next.density !== prev.density) this._needsBuild = true;
      if (this._sizedOnce && this._needsBuild) this._build();
    }

    colors() {
      const base = this.p.palette === "custom"
        ? customPalette(this.p.customColor, this.p.theme)
        : PALETTES[this.p.palette][this.p.theme];
      // optional background override — picked color wins over the palette bg
      if (this.p.bgColor) return Object.assign({}, base, { bg: this.p.bgColor });
      return base;
    }

    observe() {
      if (this._ro) return;
      this._ro = new ResizeObserver(() => this.resize());
      this._ro.observe(this.canvas);
      // Guarantee the first sizing+paint without depending on RO/rAF, which are
      // suspended when the tab isn't actively rendering. setTimeout still fires
      // when throttled, so retry until the canvas reports a real size.
      const tryResize = () => { this.resize(); if (!this._sizedOnce) setTimeout(tryResize, 60); };
      tryResize();
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      // layout not ready yet — wait for the observer to fire again.
      if (rect.width < 2 || rect.height < 2) return;
      this.w = rect.width;
      this.h = rect.height;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.w * this.dpr);
      this.canvas.height = Math.round(this.h * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this._sizedOnce = true;
      this._build();
      this._frame(); // paint immediately so content exists even before rAF ticks
    }

    // ---- geometry construction -----------------------------------------
    _build() {
      this._needsBuild = false;
      const s = this.p.style;
      if (s === "constellation") this._buildConstellation();
      else if (s === "grid") this._buildGrid();
      else if (s === "mosaic") this._buildMosaic();
      else if (s === "squares") this._buildSquares();
      else if (s === "oceanWaves") this._buildOceanWaves();
    }

    _buildConstellation() {
      const area = this.w * this.h;
      const n = Math.round(lerp(36, 220, this.p.density) * clamp(area / (1280 * 720), 0.5, 1.8));
      const pts = [];
      for (let i = 0; i < n; i++) {
        pts.push({
          x: Math.random() * this.w, y: Math.random() * this.h,
          vx: (Math.random() - 0.5), vy: (Math.random() - 0.5),
          hx: 0, hy: 0
        });
      }
      this.points = pts;
      this.connectDist = lerp(170, 110, this.p.density);
    }

    _buildGrid() {
      const spacing = lerp(78, 34, this.p.density);
      const margin = spacing * 1.5;
      const cols = Math.ceil((this.w + margin * 2) / spacing) + 1;
      const rows = Math.ceil((this.h + margin * 2) / spacing) + 1;
      const pts = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const hx = -margin + c * spacing;
          const hy = -margin + r * spacing;
          pts.push({ hx, hy, x: hx, y: hy, ph: (c + r) * 0.6 });
        }
      }
      this.grid = { pts, cols, rows, spacing };
    }

    _buildMosaic() {
      const spacing = lerp(96, 46, this.p.density);
      const dy = spacing * Math.sqrt(3) / 2;
      const margin = spacing;
      const cols = Math.ceil((this.w + margin * 2) / spacing) + 2;
      const rows = Math.ceil((this.h + margin * 2) / dy) + 2;
      const pts = [];
      const idx = (r, c) => r * cols + c;
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * spacing / 2;
        for (let c = 0; c < cols; c++) {
          const hx = -margin + c * spacing + off;
          const hy = -margin + r * dy;
          pts.push({ hx, hy, x: hx, y: hy, ph: (c * 0.7 + r * 1.3) });
        }
      }
      // triangles as vertex-index triples
      const tris = [];
      for (let r = 0; r < rows - 1; r++) {
        for (let c = 0; c < cols - 1; c++) {
          if (r % 2 === 0) {
            tris.push([idx(r, c), idx(r, c + 1), idx(r + 1, c)]);
            tris.push([idx(r, c + 1), idx(r + 1, c + 1), idx(r + 1, c)]);
          } else {
            tris.push([idx(r, c), idx(r, c + 1), idx(r + 1, c + 1)]);
            tris.push([idx(r, c), idx(r + 1, c + 1), idx(r + 1, c)]);
          }
        }
      }
      this.mosaic = { pts, tris, cols, rows };
    }

    _buildSquares() {
      const n = Math.round(lerp(14, 60, this.p.density));
      const sq = [];
      for (let i = 0; i < n; i++) {
        const size = lerp(28, 120, Math.random());
        sq.push({
          x: Math.random() * this.w, y: Math.random() * this.h,
          hx: 0, hy: 0, size,
          rot: (Math.random() - 0.5) * 0.5,
          vr: (Math.random() - 0.5) * 0.002,
          vx: 0.18 + Math.random() * 0.22, vy: 0.18 + Math.random() * 0.22,
          fill: Math.random() < 0.4,
          depth: 0.4 + Math.random() * 0.6
        });
      }
      this.squares = sq;
    }

    _buildOceanWaves() {
      // Stacked horizontal swell lines, far→near top→bottom (parallax depth).
      const rows = Math.round(lerp(16, 52, this.p.density));
      const samples = clamp(Math.round(this.w / 12), 48, 260);
      const lines = [];
      for (let i = 0; i < rows; i++) {
        const f = rows > 1 ? i / (rows - 1) : 0;   // 0 = horizon (far), 1 = foreground (near)
        lines.push({
          f,
          phase: Math.random() * Math.PI * 2,
          phase2: Math.random() * Math.PI * 2,
          // foreground swells are taller, longer, and travel faster
          amp: lerp(4, 30, f) * (0.8 + Math.random() * 0.4),
          wavelength: lerp(260, 520, Math.random()) * lerp(0.7, 1.25, f),
          speed: lerp(0.25, 1.05, f) * (Math.random() < 0.5 ? 1 : -1)
        });
      }
      this.ocean = { rows, samples, lines };
    }

    // ---- force field ----------------------------------------------------
    // applies cursor influence to a point with home (hx,hy) OR free point.
    // returns {dx, dy} displacement to add to position this frame.
    _force(x, y) {
      if (!this.active && !this.pressed) return null;
      const dx = x - this.px, dy = y - this.py;
      const d2 = dx * dx + dy * dy;
      const R = this.p.radius;
      if (d2 > R * R) return null;
      const d = Math.sqrt(d2) || 0.0001;
      const falloff = 1 - d / R;            // 0..1
      const f = falloff * falloff;          // ease
      const nx = dx / d, ny = dy / d;
      return { nx, ny, f, d };
    }

    // ---- main loop ------------------------------------------------------
    start() {
      if (this.raf) return;
      const loop = () => { this._frame(); this.raf = requestAnimationFrame(loop); };
      this.raf = requestAnimationFrame(loop);
    }
    stop() { if (this.raf) cancelAnimationFrame(this.raf); this.raf = null; if (this._ro) { this._ro.disconnect(); this._ro = null; } }

    _frame() {
      this.t += 0.016;
      // ease pointer
      this.px = lerp(this.px < -9000 ? this.tpx : this.px, this.tpx, 0.22);
      this.py = lerp(this.py < -9000 ? this.tpy : this.py, this.tpy, 0.22);
      // age ripples
      for (const rp of this.ripples) { rp.r += 9; rp.life -= 0.018; }
      this.ripples = this.ripples.filter((r) => r.life > 0);
      // age trail
      for (const tr of this.trail) tr.life -= 0.012;
      this.trail = this.trail.filter((t) => t.life > 0);

      const c = this.colors();
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.w, this.h);
      ctx.fillStyle = c.bg;
      ctx.fillRect(0, 0, this.w, this.h);

      const s = this.p.style;
      if (s === "constellation") this._drawConstellation(ctx, c);
      else if (s === "grid") this._drawGrid(ctx, c);
      else if (s === "mosaic") this._drawMosaic(ctx, c);
      else if (s === "squares") this._drawSquares(ctx, c);
      else if (s === "oceanWaves") this._drawOceanWaves(ctx, c);
    }

    // ============ CONSTELLATION ============
    _drawConstellation(ctx, c) {
      const P = this.points; if (!P) return;
      const sp = lerp(0.15, 0.7, this.p.speed) * (this.p.ambient ? 1 : 0.12);
      const strength = this.p.strength;
      const mode = this.p.interaction;

      for (const p of P) {
        if (this.p.ambient) { p.x += p.vx * sp; p.y += p.vy * sp; }
        // wrap
        if (p.x < -20) p.x = this.w + 20; if (p.x > this.w + 20) p.x = -20;
        if (p.y < -20) p.y = this.h + 20; if (p.y > this.h + 20) p.y = -20;

        const F = this._force(p.x, p.y);
        if (F && mode !== "trail") {
          const push = F.f * 6 * strength;
          if (mode === "repel") { p.x += F.nx * push; p.y += F.ny * push; }
          else if (mode === "attract") { p.x -= F.nx * push * 0.8; p.y -= F.ny * push * 0.8; }
          else if (mode === "warp") { p.x += -F.ny * push * 1.2; p.y += F.nx * push * 1.2; }
        }
        // ripple shove
        for (const rp of this.ripples) {
          const ddx = p.x - rp.x, ddy = p.y - rp.y, dd = Math.hypot(ddx, ddy) || 1;
          const ring = Math.abs(dd - rp.r);
          if (ring < 40) { const k = (1 - ring / 40) * rp.life * 6; p.x += (ddx / dd) * k; p.y += (ddy / dd) * k; }
        }
      }

      // lines
      const CD = this.connectDist;
      ctx.lineWidth = this.p.lineWeight;
      for (let i = 0; i < P.length; i++) {
        for (let j = i + 1; j < P.length; j++) {
          const a = P[i], b = P[j];
          const dx = a.x - b.x, dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > CD * CD) continue;
          const d = Math.sqrt(d2);
          let alpha = (1 - d / CD) * 0.55;
          // brighten lines near cursor
          let col = c.line;
          if (this.active) {
            const mx = (a.x + b.x) / 2 - this.px, my = (a.y + b.y) / 2 - this.py;
            const md = Math.hypot(mx, my);
            if (md < this.p.radius) { const k = 1 - md / this.p.radius; alpha += k * 0.4; col = c.bright; }
          }
          ctx.strokeStyle = rgba(col, clamp(alpha, 0, 0.95));
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }

      // trail mode: lines from cursor to near nodes + path
      if (mode === "trail" && this.active) {
        ctx.lineWidth = this.p.lineWeight;
        for (const p of P) {
          const d = Math.hypot(p.x - this.px, p.y - this.py);
          if (d < this.p.radius) {
            ctx.strokeStyle = rgba(c.bright, (1 - d / this.p.radius) * 0.8);
            ctx.beginPath(); ctx.moveTo(this.px, this.py); ctx.lineTo(p.x, p.y); ctx.stroke();
          }
        }
        this._drawTrailPath(ctx, c);
      }

      // nodes
      if (this.p.showDots) {
        for (const p of P) {
          let r = 1.7, col = c.node, a = 0.85;
          if (this.active) {
            const d = Math.hypot(p.x - this.px, p.y - this.py);
            if (d < this.p.radius) { const k = 1 - d / this.p.radius; r += k * 2.6; col = c.glow; }
          }
          ctx.fillStyle = rgba(col, a);
          ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
        }
      }
      this._drawCursorGlow(ctx, c);
    }

    // ============ GRID WARP ============
    _drawGrid(ctx, c) {
      const G = this.grid; if (!G) return;
      const { pts, cols, rows } = G;
      const strength = this.p.strength;
      const mode = this.p.interaction;
      const amb = this.p.ambient ? lerp(2, 9, this.p.speed) : 0;

      for (const p of pts) {
        let x = p.hx, y = p.hy;
        if (amb) {
          x += Math.sin(this.t * 0.6 + p.ph) * amb;
          y += Math.cos(this.t * 0.5 + p.ph * 1.3) * amb;
        }
        const F = this._force(x, y);
        if (F) {
          const pull = F.f * this.p.radius * 0.55 * strength;
          if (mode === "attract" || mode === "warp") {
            // wormhole: pull toward cursor + swirl
            x -= F.nx * pull; y -= F.ny * pull;
            if (mode === "warp") { x += -F.ny * pull * 0.6; y += F.nx * pull * 0.6; }
          } else { // repel = bulge/lens
            x += F.nx * pull; y += F.ny * pull;
          }
        }
        for (const rp of this.ripples) {
          const ddx = x - rp.x, ddy = y - rp.y, dd = Math.hypot(ddx, ddy) || 1;
          const ring = Math.abs(dd - rp.r);
          if (ring < 60) { const k = (1 - ring / 60) * rp.life * 28; x += (ddx / dd) * k; y += (ddy / dd) * k; }
        }
        p.x = x; p.y = y;
      }

      ctx.lineWidth = this.p.lineWeight;
      const idx = (r, cc) => r * cols + cc;
      // horizontals
      for (let r = 0; r < rows; r++) {
        ctx.beginPath();
        for (let cc = 0; cc < cols; cc++) {
          const p = pts[idx(r, cc)];
          if (cc === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
        }
        ctx.strokeStyle = this._gridStroke(ctx, c, r, rows);
        ctx.stroke();
      }
      // verticals
      for (let cc = 0; cc < cols; cc++) {
        ctx.beginPath();
        for (let r = 0; r < rows; r++) {
          const p = pts[idx(r, cc)];
          if (r === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
        }
        ctx.strokeStyle = this._gridStroke(ctx, c, cc, cols);
        ctx.stroke();
      }
      this._drawCursorGlow(ctx, c);
    }

    _gridStroke(ctx, c, i, n) {
      // subtle alpha variation; brighten near cursor handled globally via overlay
      return rgba(c.line, 0.5);
    }

    // ============ MOSAIC ============
    _drawMosaic(ctx, c) {
      const M = this.mosaic; if (!M) return;
      const { pts, tris } = M;
      const strength = this.p.strength;
      const mode = this.p.interaction;
      const amb = this.p.ambient ? lerp(1.5, 6, this.p.speed) : 0;

      for (const p of pts) {
        let x = p.hx, y = p.hy;
        if (amb) { x += Math.sin(this.t * 0.5 + p.ph) * amb; y += Math.cos(this.t * 0.45 + p.ph) * amb; }
        const F = this._force(x, y);
        if (F) {
          const push = F.f * this.p.radius * 0.32 * strength;
          if (mode === "repel") { x += F.nx * push; y += F.ny * push; }
          else if (mode === "attract") { x -= F.nx * push; y -= F.ny * push; }
          else { x += -F.ny * push; y += F.nx * push; }
        }
        p.x = x; p.y = y;
      }

      // fills near cursor
      ctx.lineWidth = this.p.lineWeight;
      for (const tri of tris) {
        const a = pts[tri[0]], b = pts[tri[1]], d = pts[tri[2]];
        if (!a || !b || !d) continue;
        const cx = (a.x + b.x + d.x) / 3, cy = (a.y + b.y + d.y) / 3;
        let fillA = 0;
        if (this.active) {
          const md = Math.hypot(cx - this.px, cy - this.py);
          if (md < this.p.radius * 1.15) fillA = (1 - md / (this.p.radius * 1.15)) * 0.5;
        }
        // gentle ambient tint banding
        if (fillA > 0.002) {
          ctx.fillStyle = rgba(c.fill, fillA);
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill();
        }
        ctx.strokeStyle = rgba(c.line, 0.38 + fillA * 0.6);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.stroke();
      }
      this._drawCursorGlow(ctx, c);
    }

    // ============ SQUARES ============
    _drawSquares(ctx, c) {
      const SQ = this.squares; if (!SQ) return;
      const strength = this.p.strength;
      const mode = this.p.interaction;
      const sp = this.p.ambient ? lerp(0.2, 1.0, this.p.speed) : 0;

      for (const q of SQ) {
        if (this.p.ambient) {
          q.x += q.vx * sp * q.depth; q.y += q.vy * sp * q.depth; q.rot += q.vr;
          const m = q.size;
          if (q.x - m > this.w) q.x = -m; if (q.y - m > this.h) q.y = -m;
          if (q.x + m < 0) q.x = this.w + m; if (q.y + m < 0) q.y = this.h + m;
        }
        const F = this._force(q.x, q.y);
        if (F) {
          const push = F.f * 10 * strength * q.depth;
          if (mode === "repel") { q.x += F.nx * push; q.y += F.ny * push; }
          else if (mode === "attract") { q.x -= F.nx * push * 0.8; q.y -= F.ny * push * 0.8; }
          else if (mode === "warp") { q.rot += F.f * 0.08 * strength; q.x += -F.ny * push; q.y += F.nx * push; }
          q.rot += F.f * 0.02 * strength;
        }
      }

      // sort by depth so big bright ones feel front
      const list = SQ.slice().sort((a, b) => a.depth - b.depth);
      for (const q of list) {
        ctx.save();
        ctx.translate(q.x, q.y); ctx.rotate(q.rot);
        const s = q.size, r = Math.min(14, s * 0.22);
        const near = this.active ? clamp(1 - Math.hypot(q.x - this.px, q.y - this.py) / (this.p.radius * 1.4), 0, 1) : 0;
        if (q.fill) {
          ctx.fillStyle = rgba(c.fill, (0.08 + 0.12 * q.depth) + near * 0.18);
          this._roundRect(ctx, -s / 2, -s / 2, s, s, r); ctx.fill();
        }
        ctx.lineWidth = this.p.lineWeight + near * 1.2;
        ctx.strokeStyle = rgba(near > 0.05 ? c.bright : c.line, 0.35 + q.depth * 0.4 + near * 0.4);
        this._roundRect(ctx, -s / 2, -s / 2, s, s, r); ctx.stroke();
        // inner frame
        ctx.lineWidth = this.p.lineWeight * 0.8;
        ctx.strokeStyle = rgba(c.line, 0.18 + near * 0.3);
        const inset = s * 0.16;
        this._roundRect(ctx, -s / 2 + inset, -s / 2 + inset, s - inset * 2, s - inset * 2, Math.max(2, r - inset)); ctx.stroke();
        ctx.restore();
      }
      this._drawCursorGlow(ctx, c);
    }

    // ============ OCEAN WAVES ============
    _drawOceanWaves(ctx, c) {
      const O = this.ocean; if (!O) return;
      const { samples, lines } = O;
      const mode = this.p.interaction;
      const strength = this.p.strength;
      const ambient = this.p.ambient ? lerp(0.35, 1.5, this.p.speed) : 0;
      const R = this.p.radius;
      const dx = this.w / (samples - 1);
      const topY = this.h * 0.12, botY = this.h * 0.97;

      ctx.lineCap = "round"; ctx.lineJoin = "round";

      for (const L of lines) {
        const depth = L.f;                       // 0 far .. 1 near
        const baseY = lerp(topY, botY, depth);

        // brighten whole line when the cursor band is near its baseline
        let near = 0;
        if (this.active) near = clamp(1 - Math.abs(baseY - this.py) / (R * 1.1), 0, 1);

        const pts = [];
        for (let s = 0; s < samples; s++) {
          const x = s * dx;
          // multi-harmonic swell — two octaves for an organic crest
          let y = baseY
            + Math.sin((x / L.wavelength) * Math.PI * 2 + L.phase + this.t * L.speed * ambient) * L.amp
            + Math.sin((x / (L.wavelength * 0.47)) * Math.PI * 2 + L.phase2 + this.t * L.speed * 0.65 * ambient) * L.amp * 0.42;

          // cursor influence — a localized swell/trough following the pointer
          if (this.active || this.pressed) {
            const ddx = x - this.px, ddy = baseY - this.py;
            const d = Math.hypot(ddx, ddy);
            if (d < R) {
              const fall = 1 - d / R, f2 = fall * fall;
              const push = f2 * 52 * strength * (0.45 + depth);
              const sign = ddy >= 0 ? 1 : -1;        // shove away from the cursor vertically
              if (mode === "repel") y += sign * push;
              else if (mode === "attract") y -= sign * push;
              else if (mode === "warp") y += Math.sin(this.t * 4 + d * 0.045) * push * 0.7;
              else /* trail */ y -= push;            // lift the surface toward the cursor
            }
          }
          // click ripples ring outward across the surface
          for (const rp of this.ripples) {
            const dd = Math.hypot(x - rp.x, baseY - rp.y);
            const ring = Math.abs(dd - rp.r);
            if (ring < 52) y -= (1 - ring / 52) * rp.life * 28;
          }
          pts.push(x, y);
        }

        // subtle depth fill below the line for layered translucency
        if (this.p.showDots) {
          ctx.beginPath();
          ctx.moveTo(0, pts[1]);
          for (let s = 1; s < samples; s++) {
            const px = pts[s * 2 - 2], py = pts[s * 2 - 1];
            const cx = pts[s * 2], cy = pts[s * 2 + 1];
            ctx.quadraticCurveTo(px, py, (px + cx) / 2, (py + cy) / 2);
          }
          ctx.lineTo(this.w, this.h); ctx.lineTo(0, this.h); ctx.closePath();
          ctx.fillStyle = rgba(c.fill, (0.015 + depth * 0.05) + near * 0.04);
          ctx.fill();
        }

        // the contour line itself
        ctx.lineWidth = this.p.lineWeight * lerp(0.65, 1.7, depth);
        ctx.strokeStyle = rgba(near > 0.04 ? c.bright : c.line, lerp(0.2, 0.78, depth) + near * 0.35);
        ctx.beginPath();
        ctx.moveTo(0, pts[1]);
        for (let s = 1; s < samples - 1; s++) {
          const px = pts[s * 2], py = pts[s * 2 + 1];
          const cx = pts[s * 2 + 2], cy = pts[s * 2 + 3];
          ctx.quadraticCurveTo(px, py, (px + cx) / 2, (py + cy) / 2);
        }
        ctx.lineTo(this.w, pts[(samples - 1) * 2 + 1]);
        ctx.stroke();
      }
      this._drawCursorGlow(ctx, c);
    }

    _roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }

    _drawTrailPath(ctx, c) {
      if (this.trail.length < 2) return;
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      for (let i = 1; i < this.trail.length; i++) {
        const a = this.trail[i - 1], b = this.trail[i];
        ctx.lineWidth = this.p.lineWeight + b.life * 2.5;
        ctx.strokeStyle = rgba(c.glow, b.life * 0.8);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
    }

    _drawCursorGlow(ctx, c) {
      if (!this.active) return;
      // soft halo + ripple rings
      for (const rp of this.ripples) {
        ctx.lineWidth = this.p.lineWeight + rp.life * 1.5;
        ctx.strokeStyle = rgba(c.glow, rp.life * 0.5);
        ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2); ctx.stroke();
      }
    }
  }

  window.LineArtEngine = LineArtEngine;
})();
