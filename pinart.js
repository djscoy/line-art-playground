/* ============================================================
   ScoyPinArt — a "pin impression" board tiled with small Scoy logos.

   The board is a dense grid of tiny pins lying flush in the navy surface.
   The hidden height-field is the Scoy "S" TILED across the whole board as
   many small logos. At rest they're a faint wallpaper; as the cursor moves,
   the logo(s) under it push FORWARD in gold relief — almost fully revealed —
   then slowly settle back. Press (click) to push harder / wider.

   Vanilla JS, no deps. Exposes window.ScoyPinArt.

   Perf: the faint idle board is pre-rendered to an offscreen layer (drawn
   once per build), and only pins near the cursor (+ their settling trail)
   are touched each frame via an active-pin list — so tens of thousands of
   small pins stay smooth.
   ============================================================ */
(function () {
  "use strict";

  const PATH_TOP =
    "M 101.1 22.406 C 98.8 23.379 96.804 24.222 94.809 25.067 C 89.375 27.37 83.949 29.689 78.499 31.952 C 78.016 32.152 77.294 32.184 76.835 31.969 C 71.891 29.659 67.014 27.203 62.046 24.947 C 56.455 22.408 50.81 19.983 45.147 17.608 C 42.741 16.6 40.276 15.654 37.751 15.03 C 35.551 14.486 33.32 15.074 31.293 16.091 C 29.488 16.997 27.743 18.024 25.983 19.018 C 23.954 20.164 23.049 22.008 23.021 24.247 C 22.949 30.074 22.827 35.905 22.967 41.729 C 23.068 45.96 25.574 48.742 29.278 50.482 C 39.995 55.517 50.69 60.601 61.486 65.461 C 63.568 66.398 64.167 67.466 64.034 69.589 C 63.851 72.489 63.988 75.409 63.988 78.653 C 50.261 72.437 36.718 66.305 23.011 60.098 C 22.979 60.593 22.93 61.011 22.929 61.428 C 22.922 65.111 22.907 68.793 22.935 72.476 C 22.941 73.266 22.699 73.667 21.921 73.992 C 15.397 76.714 8.9 79.5 2.39 82.256 C 1.69 82.553 0.963 82.785 0.091 83.104 C 0.064 82.568 0.024 82.147 0.024 81.726 C 0.021 62.301 0.031 42.876 0 23.451 C -0.002 22.473 0.345 22.013 1.197 21.643 C 13.171 16.444 25.136 11.227 37.097 5.998 C 41.541 4.055 45.962 2.057 50.413 0.13 C 50.823 -0.047 51.449 -0.043 51.857 0.14 C 61.375 4.397 70.877 8.69 80.382 12.976 C 86.827 15.883 93.273 18.788 99.717 21.697 C 100.081 21.861 100.429 22.06 101.1 22.406 Z";
  const PATH_BOTTOM =
    "M 36.48 3.452 C 50.309 9.828 63.913 16.101 77.744 22.478 C 77.797 21.799 77.857 21.383 77.858 20.966 C 77.864 17.647 77.885 14.329 77.839 11.011 C 77.827 10.132 78.058 9.621 78.918 9.259 C 84.504 6.905 90.07 4.504 95.639 2.11 C 97.181 1.447 98.711 0.754 100.417 0 C 100.452 0.637 100.496 1.064 100.496 1.49 C 100.498 20.632 100.49 39.774 100.512 58.915 C 100.512 59.77 100.235 60.189 99.45 60.541 C 87.501 65.899 75.565 71.285 63.633 76.68 C 59.251 78.661 54.898 80.706 50.503 82.655 C 49.992 82.882 49.203 82.878 48.692 82.65 C 41.09 79.252 33.52 75.785 25.93 72.36 C 17.605 68.604 9.268 64.875 0.937 61.131 C 0.696 61.022 0.474 60.868 0 60.595 C 1.468 60.007 2.728 59.52 3.973 59.001 C 10.276 56.372 16.569 53.72 22.888 51.13 C 23.418 50.913 24.204 50.905 24.721 51.136 C 33.132 54.89 41.518 58.699 49.911 62.495 C 53.188 63.977 56.436 65.529 59.752 66.919 C 63.733 68.586 67.573 68.099 71.228 65.845 C 72.19 65.252 73.189 64.71 74.203 64.209 C 76.476 63.086 77.58 61.182 77.621 58.75 C 77.724 52.722 77.826 46.69 77.704 40.663 C 77.621 36.499 75.486 33.496 71.649 31.761 C 60.527 26.733 49.416 21.678 38.272 16.7 C 36.895 16.085 36.371 15.362 36.436 13.816 C 36.577 10.433 36.48 7.04 36.48 3.816 Z";
  const BOTTOM_OFFSET = { x: 22.876, y: 41.177 };

  const PALETTES = {
    gold:     { gold: [180, 142, 96],  cream: [255, 238, 219], shadow: [3, 6, 12],  idle: [139, 109, 72] },
    steel:    { gold: [168, 178, 192], cream: [250, 253, 255], shadow: [5, 9, 18],  idle: [120, 132, 152] },
    platinum: { gold: [150, 168, 200], cream: [226, 236, 255], shadow: [3, 7, 16],  idle: [120, 134, 161] }
  };

  const rgba = (c, a) => "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")";
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const scale = (c, f) => [c[0] * f, c[1] * f, c[2] * f];
  function hexToRgb(h) {
    h = String(h || "").replace("#", "");
    if (h.length === 3) h = h.replace(/./g, (c) => c + c);
    const n = parseInt(h.slice(0, 6), 16);
    if (Number.isNaN(n)) return null;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const tint = (c, t) => [Math.round(lerp(c[0], 255, t)), Math.round(lerp(c[1], 255, t)), Math.round(lerp(c[2], 255, t))];
  const shade = (c, t) => [Math.round(c[0] * (1 - t)), Math.round(c[1] * (1 - t)), Math.round(c[2] * (1 - t))];

  function unionBBox() {
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.style.cssText = "position:absolute;left:-9999px;width:0;height:0;overflow:hidden";
    const p1 = document.createElementNS(NS, "path"); p1.setAttribute("d", PATH_TOP);
    const p2 = document.createElementNS(NS, "path"); p2.setAttribute("d", PATH_BOTTOM);
    svg.appendChild(p1); svg.appendChild(p2); document.body.appendChild(svg);
    const a = p1.getBBox(), b = p2.getBBox();
    const out = {
      x: Math.min(a.x, b.x + BOTTOM_OFFSET.x),
      y: Math.min(a.y, b.y + BOTTOM_OFFSET.y),
      w: Math.max(a.x + a.width, b.x + b.width + BOTTOM_OFFSET.x) - Math.min(a.x, b.x + BOTTOM_OFFSET.x),
      h: Math.max(a.y + a.height, b.y + b.height + BOTTOM_OFFSET.y) - Math.min(a.y, b.y + BOTTOM_OFFSET.y)
    };
    document.body.removeChild(svg);
    return out;
  }

  class ScoyPinArt {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.w = 0; this.h = 0; this.dpr = 1; this.sized = false;
      this.raf = null; this.t = 0;
      // multi-pointer: every active mouse/finger is its own touch point, so a
      // whole hand reveals the board in several places at once.
      this.pointers = new Map();
      this.pins = []; this.activeList = []; this.bbox = null;
      this.grid = { cols: 0, rows: 0, offx: 0, offy: 0, gap: 8 };
      this.idleLayer = null;
      this.p = {
        palette: "gold", gap: 8, logoSize: 84, gutter: 20,
        radius: 100, depth: 7, trail: 0.55, rest: 0.13, board: true, breathe: false,
        interactive: true, glow: 0, customColor: "#c8a06e", bgColor: ""
      };
      this._bind();
    }

    _bind() {
      const c = this.canvas;
      const rel = (e) => { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
      const inb = (x, y) => x >= -40 && x <= this.w + 40 && y >= -40 && y <= this.h + 40;
      const upsert = (e, press) => {
        const { x, y } = rel(e);
        if (!inb(x, y)) { this.pointers.delete(e.pointerId); return; }
        let pt = this.pointers.get(e.pointerId);
        if (!pt) { pt = { x, y, tx: x, ty: y, pressed: false, touch: e.pointerType === "touch" }; this.pointers.set(e.pointerId, pt); }
        pt.tx = x; pt.ty = y;
        if (press) pt.pressed = true;
      };
      const drop = (e) => this.pointers.delete(e.pointerId);
      // pointermove follows the mouse with no button, and follows each finger
      // while it's down — so several fingers each reveal their own patch.
      window.addEventListener("pointermove", (e) => upsert(e, false), { passive: true });
      c.addEventListener("pointerdown", (e) => upsert(e, true), { passive: true });
      // a lifted finger lets its spot settle back; a mouse keeps hovering.
      window.addEventListener("pointerup", (e) => {
        const pt = this.pointers.get(e.pointerId);
        if (!pt) return;
        if (pt.touch) drop(e); else pt.pressed = false;
      }, { passive: true });
      window.addEventListener("pointercancel", drop, { passive: true });
      c.addEventListener("pointerleave", (e) => { const pt = this.pointers.get(e.pointerId); if (pt && !pt.touch) drop(e); });
    }

    setParams(next) {
      const prev = this.p;
      this.p = Object.assign({}, prev, next);
      if (!this.sized) return;
      const rebuilt = ["gap", "logoSize", "gutter"].some((k) => next[k] !== undefined && next[k] !== prev[k]);
      if (rebuilt) { this._build(); this._buildBg(); this._buildIdle(); return; }
      const recolor = (next.palette !== undefined && next.palette !== prev.palette) ||
        (next.customColor !== undefined && next.customColor !== prev.customColor && this.p.palette === "custom");
      const glowChanged = next.glow !== undefined && next.glow !== prev.glow;
      const bgChanged = next.bgColor !== undefined && next.bgColor !== prev.bgColor;
      if (recolor) this._buildSprite();
      if (glowChanged || bgChanged) this._buildBg();
      if (recolor || glowChanged || ["rest", "board"].some((k) => next[k] !== undefined && next[k] !== prev[k])) this._buildIdle();
    }

    pal() {
      if (this.p.palette === "custom") {
        const B = hexToRgb(this.p.customColor) || PALETTES.gold.gold;
        return { gold: B, cream: tint(B, 0.55), shadow: [3, 6, 12], idle: shade(B, 0.42) };
      }
      return PALETTES[this.p.palette] || PALETTES.gold;
    }

    observe() {
      if (this._ro) return;
      this._ro = new ResizeObserver(() => this.resize());
      this._ro.observe(this.canvas.parentElement || this.canvas);
      const tryResize = () => { this.resize(); if (!this.sized) setTimeout(tryResize, 60); };
      tryResize();
    }

    resize() {
      const host = this.canvas.parentElement || this.canvas;
      const rect = host.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      this.w = rect.width; this.h = rect.height;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.w * this.dpr);
      this.canvas.height = Math.round(this.h * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.sized = true;
      this._buildBg();
      this._buildSprite();
      this._build();
      this._buildIdle();
      this._draw();
    }

    _buildSprite() {
      // a single softly-shaded bead (sphere + tight contact shadow), rendered
      // once and scaled per pin — far finer than flat stacked circles
      const pal = this.pal(), dpr = this.dpr;
      const S = 80;
      const beadR = S * 0.25;       // bead radius inside the sprite (room for shadow)
      const cx = S / 2, cy = S * 0.46;
      const cv = document.createElement("canvas");
      cv.width = Math.round(S * dpr); cv.height = Math.round(S * dpr);
      const g = cv.getContext("2d");
      g.setTransform(dpr, 0, 0, dpr, 0, 0);

      // soft contact shadow, just beneath the bead
      const sh = g.createRadialGradient(cx, cy + beadR * 0.62, beadR * 0.2, cx, cy + beadR * 0.7, beadR * 1.7);
      sh.addColorStop(0, rgba(pal.shadow, 0.42));
      sh.addColorStop(1, rgba(pal.shadow, 0));
      g.fillStyle = sh;
      g.beginPath(); g.ellipse(cx, cy + beadR * 0.72, beadR * 1.5, beadR * 1.0, 0, 0, Math.PI * 2); g.fill();

      // shaded bead body: specular near top-left → gold → darker rim
      const light = mix(pal.gold, pal.cream, 0.5);
      const dark = scale(pal.gold, 0.52);
      const grd = g.createRadialGradient(cx - beadR * 0.36, cy - beadR * 0.42, beadR * 0.08, cx, cy, beadR * 1.08);
      grd.addColorStop(0, rgba(pal.cream, 1));
      grd.addColorStop(0.22, rgba(light, 1));
      grd.addColorStop(0.62, rgba(pal.gold, 1));
      grd.addColorStop(1, rgba(dark, 1));
      g.fillStyle = grd;
      g.beginPath(); g.arc(cx, cy, beadR, 0, Math.PI * 2); g.fill();

      // crisp pin-point specular
      g.fillStyle = rgba(pal.cream, 0.92);
      g.beginPath(); g.arc(cx - beadR * 0.34, cy - beadR * 0.38, beadR * 0.16, 0, Math.PI * 2); g.fill();

      this.sprite = cv;
      this.spriteUnit = S / beadR;  // dest size = pinRadius * spriteUnit
      this.spriteCY = (cy - S / 2) / beadR; // vertical offset of bead centre within sprite (in beadR units)
    }

    _buildBg() {
      // explicit background override wins over the glow gradient
      if (this.p.bgColor) { this._bg = this.p.bgColor; return; }
      // Backdrop fades from brand-navy down to pure black as "glow" → 0, so the
      // board can sit in total darkness (revealed only where a finger pushes).
      const gl = clamp(this.p.glow == null ? 0 : this.p.glow, 0, 1);
      const css = (c) => "rgb(" + Math.round(c[0]) + "," + Math.round(c[1]) + "," + Math.round(c[2]) + ")";
      const blk = [0, 0, 0];
      const g = this.ctx.createRadialGradient(
        this.w * 0.5, this.h * 0.42, 0,
        this.w * 0.5, this.h * 0.42, Math.max(this.w, this.h) * 0.78
      );
      g.addColorStop(0, css(mix(blk, [16, 25, 43], gl)));
      g.addColorStop(0.58, css(mix(blk, [11, 17, 30], gl)));
      g.addColorStop(1, css(mix(blk, [7, 11, 20], gl)));
      this._bg = g;
    }

    _build() {
      if (!this.bbox) this.bbox = unionBBox();
      const W = Math.max(1, Math.floor(this.w)), H = Math.max(1, Math.floor(this.h)), b = this.bbox;
      const p = this.p;

      // --- rasterise the TILED logo height-field (integer stride) ---
      const m = document.createElement("canvas");
      m.width = W; m.height = H;
      const g = m.getContext("2d");
      const logoPx = p.logoSize;
      const s = logoPx / Math.max(b.w, b.h);
      const period = logoPx + p.gutter;
      const both = new Path2D();
      both.addPath(new Path2D(PATH_TOP));
      both.addPath(new Path2D(PATH_BOTTOM), new DOMMatrix().translateSelf(BOTTOM_OFFSET.x, BOTTOM_OFFSET.y));
      const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
      const cols = Math.ceil(W / period) + 3, rows = Math.ceil(H / period) + 3;
      const startX = W / 2 - ((cols - 1) / 2) * period;
      const startY = H / 2 - ((rows - 1) / 2) * period;
      g.fillStyle = "#fff";
      try { g.filter = "blur(" + Math.max(0.6, s * 0.7) + "px)"; } catch (_) {}
      for (let r = 0; r < rows; r++) {
        // half-drop "brick" stagger: every other row is shifted half a period so
        // a logo nests in the gap between the two directly above it
        const rowOffset = (r % 2) * (period * 0.5);
        for (let c = 0; c < cols; c++) {
          const tx = startX + c * period + rowOffset, ty = startY + r * period;
          g.save();
          g.translate(tx, ty);
          g.scale(s, s);
          g.translate(-cx, -cy);
          g.fill(both);
          g.restore();
        }
      }
      let mask = null;
      try { mask = g.getImageData(0, 0, W, H).data; } catch (_) {}

      // --- pin grid ---
      const gap = p.gap;
      const gcols = Math.ceil(W / gap), grows = Math.ceil(H / gap);
      const offx = (W - (gcols - 1) * gap) / 2, offy = (H - (grows - 1) * gap) / 2;
      const pins = new Array(gcols * grows);
      for (let r = 0; r < grows; r++) {
        for (let c = 0; c < gcols; c++) {
          const x = offx + c * gap, y = offy + r * gap;
          let hgt = 0;
          if (mask) {
            const ix = clamp(Math.round(x), 0, W - 1), iy = clamp(Math.round(y), 0, H - 1);
            hgt = mask[(iy * W + ix) * 4 + 3] / 255;
          }
          pins[r * gcols + c] = { x, y, h: hgt, e: 0, act: false };
        }
      }
      this.pins = pins;
      this.activeList = [];
      this.grid = { cols: gcols, rows: grows, offx, offy, gap };
    }

    _buildIdle() {
      const W = Math.max(1, Math.floor(this.w)), H = Math.max(1, Math.floor(this.h));
      const dpr = this.dpr;
      const lay = document.createElement("canvas");
      lay.width = Math.round(W * dpr); lay.height = Math.round(H * dpr);
      const g = lay.getContext("2d");
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      // The resting board is a FULL, uniform field of flush metal pins — like a
      // real pin-impression toy with nothing pushed into it. No image shows at
      // rest; the logo only emerges where the cursor pushes pins forward.
      const gl = clamp(this.p.glow == null ? 0 : this.p.glow, 0, 1);
      const idleA = 0.52 * gl;   // at glow 0 the resting board is invisible (pure dark)
      if (this.p.board && this.sprite && idleA > 0.004) {
        const rFlush = this.p.gap * 0.42;
        const dw = rFlush * this.spriteUnit;
        const off = this.spriteCY * rFlush;
        g.globalAlpha = idleA;
        for (let i = 0; i < this.pins.length; i++) {
          const pin = this.pins[i];
          g.drawImage(this.sprite, pin.x - dw / 2, pin.y - dw / 2 - off, dw, dw);
        }
        g.globalAlpha = 1;
      }
      this.idleLayer = lay;
    }

    start() { if (!this.raf) { const loop = () => { this._tick(); this.raf = requestAnimationFrame(loop); }; this.raf = requestAnimationFrame(loop); } }
    stop() { if (this.raf) cancelAnimationFrame(this.raf); this.raf = null; if (this._ro) { this._ro.disconnect(); this._ro = null; } }

    _tick() {
      if (!this.sized) return;
      this.t += 0.016;
      for (const pt of this.pointers.values()) { pt.x = lerp(pt.x, pt.tx, 0.33); pt.y = lerp(pt.y, pt.ty, 0.33); }
      this._draw();
    }

    _markNeighborhood(px, py, R) {
      const gr = this.grid;
      const cmin = clamp(Math.floor((px - R - gr.offx) / gr.gap), 0, gr.cols - 1);
      const cmax = clamp(Math.ceil((px + R - gr.offx) / gr.gap), 0, gr.cols - 1);
      const rmin = clamp(Math.floor((py - R - gr.offy) / gr.gap), 0, gr.rows - 1);
      const rmax = clamp(Math.ceil((py + R - gr.offy) / gr.gap), 0, gr.rows - 1);
      for (let r = rmin; r <= rmax; r++) {
        for (let c = cmin; c <= cmax; c++) {
          const pin = this.pins[r * gr.cols + c];
          if (pin && pin.h > 0.01 && !pin.act) { pin.act = true; this.activeList.push(pin); }
        }
      }
    }

    _draw() {
      if (!this.sized) return;
      const ctx = this.ctx, p = this.p;
      const W = this.w, H = this.h;
      const pts = this.pointers;
      const baseR = p.radius;
      const decay = lerp(0.80, 0.985, p.trail);
      const rise = 0.17;   // eased upward travel — finer, more mechanical than a snap
      const lift = p.depth;
      const gap = p.gap;
      const rFlush = gap * 0.42, rTop = gap * 0.82;
      const interactive = p.interactive !== false;
      const breatheAmt = p.breathe ? (0.5 + 0.5 * Math.sin(this.t * 0.5)) * 0.7 : 0;

      ctx.clearRect(0, 0, W, H);
      if (this._bg) { ctx.fillStyle = this._bg; ctx.fillRect(0, 0, W, H); }
      if (this.idleLayer) ctx.drawImage(this.idleLayer, 0, 0, W, H);

      // breathe (optional) pushes every logo pin — needs the full set active
      if (breatheAmt > 0) {
        for (let i = 0; i < this.pins.length; i++) {
          const pin = this.pins[i];
          if (pin.h > 0.01 && !pin.act) { pin.act = true; this.activeList.push(pin); }
        }
      }
      // mark pins under every pointer (mouse and/or each finger of a hand)
      if (interactive && pts.size) {
        for (const pt of pts.values()) this._markNeighborhood(pt.x, pt.y, baseR * (pt.pressed ? 1.6 : 1));
      }

      // advance + draw only active (rising / settling) pins
      const next = [];
      for (let i = 0; i < this.activeList.length; i++) {
        const pin = this.activeList[i];
        let target = 0;
        if (interactive && pts.size) {
          // strongest pointer wins for this pin, so overlapping fingers blend
          for (const pt of pts.values()) {
            const R = baseR * (pt.pressed ? 1.6 : 1);
            const dx = pin.x - pt.x, dy = pin.y - pt.y, d2 = dx * dx + dy * dy;
            if (d2 < R * R) {
              let near = 1 - Math.sqrt(d2) / R;
              near = near * near * (3 - 2 * near);
              const tg = pin.h * near * (pt.pressed ? 1.15 : 1);
              if (tg > target) target = tg;
            }
          }
        }
        if (breatheAmt > 0) target = Math.max(target, pin.h * breatheAmt);
        // ease UP smoothly and settle DOWN with the trail decay (no instant snap)
        let e = pin.e;
        if (target > e) e = e + (target - e) * rise;
        else e = Math.max(target, e * decay);
        e = clamp(e, 0, 1);
        pin.e = e;
        if (e < 0.025) { pin.act = false; continue; }
        next.push(pin);

        const r = lerp(rFlush, rTop, e);
        const hx = pin.x - e * lift * 0.5;
        const hy = pin.y - e * lift;
        // blit the shaded bead sprite, scaled to this pin and brightened as it rises
        const dw = r * this.spriteUnit;
        ctx.globalAlpha = lerp(0.52, 1, e);
        ctx.drawImage(this.sprite, hx - dw / 2, hy - dw / 2 - this.spriteCY * r, dw, dw);
      }
      ctx.globalAlpha = 1;
      this.activeList = next;
    }
  }

  window.ScoyPinArt = ScoyPinArt;
})();
