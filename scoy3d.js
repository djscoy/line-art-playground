/* ============================================================
   Scoy3D — the two halves of the Scoy "S" mark, extruded into a
   rotating 3D wireframe you manipulate with the cursor.

   Vanilla JS. No deps. Samples the two logo paths into point loops,
   extrudes them along Z, rotates in 3D, projects with perspective.

   Modes:  assemble | orbit | explode
   ============================================================ */
(function () {
  "use strict";

  // --- the two Scoy logo paths (top hook + bottom hook of the S) ---
  const PATH_TOP =
    "M 101.1 22.406 C 98.8 23.379 96.804 24.222 94.809 25.067 C 89.375 27.37 83.949 29.689 78.499 31.952 C 78.016 32.152 77.294 32.184 76.835 31.969 C 71.891 29.659 67.014 27.203 62.046 24.947 C 56.455 22.408 50.81 19.983 45.147 17.608 C 42.741 16.6 40.276 15.654 37.751 15.03 C 35.551 14.486 33.32 15.074 31.293 16.091 C 29.488 16.997 27.743 18.024 25.983 19.018 C 23.954 20.164 23.049 22.008 23.021 24.247 C 22.949 30.074 22.827 35.905 22.967 41.729 C 23.068 45.96 25.574 48.742 29.278 50.482 C 39.995 55.517 50.69 60.601 61.486 65.461 C 63.568 66.398 64.167 67.466 64.034 69.589 C 63.851 72.489 63.988 75.409 63.988 78.653 C 50.261 72.437 36.718 66.305 23.011 60.098 C 22.979 60.593 22.93 61.011 22.929 61.428 C 22.922 65.111 22.907 68.793 22.935 72.476 C 22.941 73.266 22.699 73.667 21.921 73.992 C 15.397 76.714 8.9 79.5 2.39 82.256 C 1.69 82.553 0.963 82.785 0.091 83.104 C 0.064 82.568 0.024 82.147 0.024 81.726 C 0.021 62.301 0.031 42.876 0 23.451 C -0.002 22.473 0.345 22.013 1.197 21.643 C 13.171 16.444 25.136 11.227 37.097 5.998 C 41.541 4.055 45.962 2.057 50.413 0.13 C 50.823 -0.047 51.449 -0.043 51.857 0.14 C 61.375 4.397 70.877 8.69 80.382 12.976 C 86.827 15.883 93.273 18.788 99.717 21.697 C 100.081 21.861 100.429 22.06 101.1 22.406 Z";
  const PATH_BOTTOM =
    "M 36.48 3.452 C 50.309 9.828 63.913 16.101 77.744 22.478 C 77.797 21.799 77.857 21.383 77.858 20.966 C 77.864 17.647 77.885 14.329 77.839 11.011 C 77.827 10.132 78.058 9.621 78.918 9.259 C 84.504 6.905 90.07 4.504 95.639 2.11 C 97.181 1.447 98.711 0.754 100.417 0 C 100.452 0.637 100.496 1.064 100.496 1.49 C 100.498 20.632 100.49 39.774 100.512 58.915 C 100.512 59.77 100.235 60.189 99.45 60.541 C 87.501 65.899 75.565 71.285 63.633 76.68 C 59.251 78.661 54.898 80.706 50.503 82.655 C 49.992 82.882 49.203 82.878 48.692 82.65 C 41.09 79.252 33.52 75.785 25.93 72.36 C 17.605 68.604 9.268 64.875 0.937 61.131 C 0.696 61.022 0.474 60.868 0 60.595 C 1.468 60.007 2.728 59.52 3.973 59.001 C 10.276 56.372 16.569 53.72 22.888 51.13 C 23.418 50.913 24.204 50.905 24.721 51.136 C 33.132 54.89 41.518 58.699 49.911 62.495 C 53.188 63.977 56.436 65.529 59.752 66.919 C 63.733 68.586 67.573 68.099 71.228 65.845 C 72.19 65.252 73.189 64.71 74.203 64.209 C 76.476 63.086 77.58 61.182 77.621 58.75 C 77.724 52.722 77.826 46.69 77.704 40.663 C 77.621 36.499 75.486 33.496 71.649 31.761 C 60.527 26.733 49.416 21.678 38.272 16.7 C 36.895 16.085 36.371 15.362 36.436 13.816 C 36.577 10.433 36.48 7.04 36.48 3.816 Z";
  const BOTTOM_OFFSET = { x: 22.876, y: 41.177 };

  const PALETTES = {
    scoy: {
      light: { bg: "#fbf6ee", line: [139, 109, 72], hot: [176, 138, 92], node: [60, 44, 26] },
      dark:  { bg: "#0b111e", line: [160, 126, 84], hot: [222, 184, 130], node: [254, 236, 218] }
    },
    cyan: {
      light: { bg: "#fbfdff", line: [10, 132, 180], hot: [12, 199, 222], node: [4, 86, 140] },
      dark:  { bg: "#04141f", line: [56, 196, 222], hot: [120, 240, 255], node: [180, 246, 255] }
    },
    mono: {
      light: { bg: "#ffffff", line: [24, 24, 27], hot: [0, 0, 0], node: [9, 9, 11] },
      dark:  { bg: "#000000", line: [205, 210, 220], hot: [255, 255, 255], node: [245, 245, 250] }
    }
  };

  function rgba(c, a) { return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")"; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function hexToRgb(h) {
    h = String(h || "").replace("#", "");
    if (h.length === 3) h = h.replace(/./g, (c) => c + c);
    const n = parseInt(h.slice(0, 6), 16);
    if (Number.isNaN(n)) return null;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const tint = (c, t) => [Math.round(lerp(c[0], 255, t)), Math.round(lerp(c[1], 255, t)), Math.round(lerp(c[2], 255, t))];
  const shade = (c, t) => [Math.round(c[0] * (1 - t)), Math.round(c[1] * (1 - t)), Math.round(c[2] * (1 - t))];
  function customPalette(hex, theme) {
    const B = hexToRgb(hex) || [56, 197, 245];
    if (theme === "light") return { bg: "#ffffff", line: shade(B, 0.1), hot: shade(B, 0.28), node: shade(B, 0.45) };
    return { bg: "#000000", line: B, hot: tint(B, 0.4), node: tint(B, 0.6) };
  }

  function samplePath(d, ox, oy, n) {
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    const path = document.createElementNS(NS, "path");
    path.setAttribute("d", d);
    svg.appendChild(path);
    svg.setAttribute("width", "0"); svg.setAttribute("height", "0");
    svg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;left:-9999px";
    document.body.appendChild(svg);
    const len = path.getTotalLength();
    const pts = [];
    for (let i = 0; i < n; i++) {
      const p = path.getPointAtLength((len * i) / n);
      pts.push({ x: p.x + ox, y: p.y + oy });
    }
    document.body.removeChild(svg);
    return pts;
  }

  class Scoy3D {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.w = 0; this.h = 0; this.dpr = 1; this.sized = false;
      this.raf = null; this.t = 0;

      // pointer (normalized -0.5..0.5 across canvas)
      this.mx = 0; this.my = 0; this.active = false; this.pressed = false;

      // animation state
      this.rotY = 0; this.rotX = 0; this.auto = 0;
      this.sep = 0; this.form = 1;

      this.p = {
        mode: "assemble", palette: "scoy", theme: "dark",
        depth: 26, spin: 0.5, separation: 0.5, points: 0.6,
        lineWeight: 1.4, ambient: true, showNodes: true
      };
      this._bind();
    }

    _bind() {
      const c = this.canvas;
      c.addEventListener("pointermove", (e) => {
        const r = c.getBoundingClientRect();
        this.mx = (e.clientX - r.left) / r.width - 0.5;
        this.my = (e.clientY - r.top) / r.height - 0.5;
        this.active = true;
      });
      c.addEventListener("pointerdown", () => { this.pressed = true; this.active = true; });
      window.addEventListener("pointerup", () => { this.pressed = false; });
      c.addEventListener("pointerleave", () => { this.active = false; });
    }

    setParams(next) {
      const prev = this.p;
      this.p = Object.assign({}, prev, next);
      if (next.points !== undefined && next.points !== prev.points && this.sized) this._build();
    }

    colors() {
      const base = this.p.palette === "custom"
        ? customPalette(this.p.customColor, this.p.theme)
        : PALETTES[this.p.palette][this.p.theme];
      if (this.p.bgColor) return Object.assign({}, base, { bg: this.p.bgColor });
      return base;
    }

    observe() {
      if (this._ro) return;
      this._ro = new ResizeObserver(() => this.resize());
      this._ro.observe(this.canvas.parentElement || this.canvas);
      window.addEventListener("resize", () => this.resize());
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
      this._build();
      this._frame();
    }

    _build() {
      const N = Math.round(lerp(46, 150, this.p.points));
      const top = samplePath(PATH_TOP, 0, 0, N);
      const bot = samplePath(PATH_BOTTOM, BOTTOM_OFFSET.x, BOTTOM_OFFSET.y, N);
      // global centroid
      let cx = 0, cy = 0; const all = top.concat(bot);
      for (const p of all) { cx += p.x; cy += p.y; }
      cx /= all.length; cy /= all.length;
      // per-half centroid for separation direction
      const hc = (arr) => { let x = 0, y = 0; for (const p of arr) { x += p.x; y += p.y; } return { x: x / arr.length - cx, y: y / arr.length - cy }; };
      const c0 = hc(top), c1 = hc(bot);
      const norm = (v) => { const m = Math.hypot(v.x, v.y) || 1; return { x: v.x / m, y: v.y / m }; };
      const d0 = norm(c0), d1 = norm(c1);
      const mk = (arr, dir, half) => arr.map((p) => ({ x: p.x - cx, y: p.y - cy, dx: dir.x, dy: dir.y, half }));
      this.halves = [mk(top, d0, 0), mk(bot, d1, 1)];
      this.modelR = 0;
      for (const p of all) { const r = Math.hypot(p.x - cx, p.y - cy); if (r > this.modelR) this.modelR = r; }
      // scatter target per vertex: a random star-field position + twinkle phase,
      // used by the "gather" mode to dissolve the S into drifting stars.
      const SR = this.modelR * 2.4;
      for (const arr of this.halves) for (const v of arr) {
        v.sx = (Math.random() * 2 - 1) * SR;
        v.sy = (Math.random() * 2 - 1) * SR;
        v.sz = (Math.random() * 2 - 1) * this.modelR * 1.6;
        v.tw = Math.random() * Math.PI * 2;
      }
    }

    start() { if (!this.raf) { const l = () => { this._frame(); this.raf = requestAnimationFrame(l); }; this.raf = requestAnimationFrame(l); } }
    stop() { if (this.raf) cancelAnimationFrame(this.raf); this.raf = null; if (this._ro) { this._ro.disconnect(); this._ro = null; } }

    _frame() {
      if (!this.sized || !this.halves) return;
      const p = this.p, ctx = this.ctx, c = this.colors();
      this.t += 0.016;

      // ---- targets per mode ----
      const spin = p.spin;
      let tRotY, tRotX, tSep, tForm;
      const dist = Math.min(1, Math.hypot(this.mx, this.my) * 2); // 0 center .. 1 edge

      if (p.ambient) this.auto += 0.006 * spin;

      if (p.mode === "orbit") {
        tRotY = this.auto + (this.active ? this.mx * 2.4 : 0);
        tRotX = this.active ? clamp(-this.my * 1.6, -1.1, 1.1) : Math.sin(this.t * 0.3) * 0.12;
        tSep = p.separation * 0.25;
        tForm = 1;
      } else if (p.mode === "gather") {
        // random star field that converges into the S near the centre, dissolves at the edges
        tRotY = this.auto + (this.active ? this.mx * 1.6 : 0);
        tRotX = this.active ? clamp(-this.my * 1.1, -0.9, 0.9) : Math.sin(this.t * 0.3) * 0.12;
        tSep = p.separation * 16;
        tForm = this.active ? clamp(1 - dist * 1.15, 0, 1) : (0.5 + 0.5 * Math.sin(this.t * 0.22 - 0.6));
      } else { // assemble — split when idle / cursor away, snap together near center
        tRotY = this.auto + (this.active ? this.mx * 1.2 : 0);
        tRotX = this.active ? clamp(-this.my * 0.9, -0.8, 0.8) : Math.sin(this.t * 0.35) * 0.14;
        tSep = p.separation * 46 * (this.active ? clamp(dist, 0, 1) : 1);
        tForm = 1;
      }

      this.rotY = lerp(this.rotY, tRotY, 0.08);
      this.rotX = lerp(this.rotX, tRotX, 0.08);
      this.sep = lerp(this.sep, tSep, 0.07);
      this.form = lerp(this.form, tForm, 0.06);

      // ---- projection setup ----
      const cosY = Math.cos(this.rotY), sinY = Math.sin(this.rotY);
      const cosX = Math.cos(this.rotX), sinX = Math.sin(this.rotX);
      const persp = 460;
      const screenScale = (Math.min(this.w, this.h) * 0.62) / (this.modelR * 2 + p.depth);
      const cxS = this.w / 2, cyS = this.h / 2;
      const half = p.depth / 2;
      const R = this.modelR + half + this.sep + (1 - this.form) * this.modelR * 1.8;

      const project = (x, y, z) => {
        // rotate Y then X
        let x1 = x * cosY + z * sinY;
        let z1 = -x * sinY + z * cosY;
        let y1 = y * cosX - z1 * sinX;
        let z2 = y * sinX + z1 * cosX;
        const f = persp / (persp - z2);
        return { sx: cxS + x1 * screenScale * f, sy: cyS + y1 * screenScale * f, z: z2 };
      };

      // build projected verts (front/back) per half
      const edges = [];
      const nodes = [];
      for (const arr of this.halves) {
        const n = arr.length;
        const front = new Array(n), back = new Array(n);
        for (let i = 0; i < n; i++) {
          const v = arr[i];
          const f = this.form;
          const hx = v.x + v.dx * this.sep, hy = v.y + v.dy * this.sep;
          // scattered-state twinkle drift (only when not fully formed)
          const tw = 1 - f;
          const ox = tw > 0.001 ? Math.sin(this.t * 0.6 + v.tw) * 4 * tw : 0;
          const oy = tw > 0.001 ? Math.cos(this.t * 0.5 + v.tw * 1.3) * 4 * tw : 0;
          const px = lerp(v.sx, hx, f) + ox;
          const py = lerp(v.sy, hy, f) + oy;
          front[i] = project(px, py, lerp(v.sz, half, f));
          back[i] = project(px, py, lerp(v.sz, -half, f));
          front[i].tw = v.tw;
        }
        const strut = Math.max(1, Math.round(n / 34));
        const drawN = p.showNodes || p.mode === "gather";
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          edges.push([front[i], front[j]]);
          edges.push([back[i], back[j]]);
          if (i % strut === 0) edges.push([front[i], back[i]]);
          if (drawN) nodes.push(front[i]);
        }
      }

      // ---- render ----
      ctx.clearRect(0, 0, this.w, this.h);
      ctx.fillStyle = c.bg;
      ctx.fillRect(0, 0, this.w, this.h);

      // painter's sort: far edges first
      edges.sort((a, b) => (a[0].z + a[1].z) - (b[0].z + b[1].z));

      // lines fade out as the field scatters (gather mode); always 1 otherwise
      const sf = clamp((this.form - 0.18) / 0.62, 0, 1);
      const lineFade = sf * sf * (3 - 2 * sf);

      ctx.lineCap = "round";
      for (const e of edges) {
        const za = (e[0].z + e[1].z) / 2;
        const t = clamp((za + R) / (2 * R), 0, 1); // 0 far .. 1 near
        const alpha = lerp(0.1, 0.92, t) * lineFade;
        if (alpha < 0.004) continue;
        const col = t > 0.72 ? c.hot : c.line;
        ctx.strokeStyle = rgba(col, alpha);
        ctx.lineWidth = lerp(p.lineWeight * 0.55, p.lineWeight, t);
        ctx.beginPath(); ctx.moveTo(e[0].sx, e[0].sy); ctx.lineTo(e[1].sx, e[1].sy); ctx.stroke();
      }

      const starify = 1 - this.form;
      if (nodes.length) {
        for (const nd of nodes) {
          const t = clamp((nd.z + R) / (2 * R), 0, 1);
          let a = lerp(0.15, 0.9, t);
          if (starify > 0.01) a += Math.sin(this.t * 2 + (nd.tw || 0)) * 0.28 * starify;
          ctx.fillStyle = rgba(c.node, clamp(a, 0, 1));
          const r = lerp(0.8, 2.4, t) + starify * 0.7;
          ctx.beginPath(); ctx.arc(nd.sx, nd.sy, r, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
  }

  window.Scoy3D = Scoy3D;
})();
