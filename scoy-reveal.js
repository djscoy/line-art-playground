/* ============================================================
   ScoyReveal — a cinematic one-shot reveal of the Scoy "S" mark.

   Timeline (deterministic — renderAt(time) is a pure function of time,
   so it scrubs cleanly):

     0.0 – 2.4s   GATHER   scattered dots fly in, strings pull taut
                           (the two halves form, still apart)
     2.4 – 4.9s   JOIN     the two halves glide together to the centre
     4.9s         FLASH    a gold-white burst at the moment they meet
     4.9 – 8.0s   FORGE    solid matte-gold finish blooms into the wireframe
     8.0 – 9.2s   HOLD     settles with a slow drift

   Vanilla JS, no deps. Exposes window.ScoyReveal.
   ============================================================ */
(function () {
  "use strict";

  const PATH_TOP =
    "M 101.1 22.406 C 98.8 23.379 96.804 24.222 94.809 25.067 C 89.375 27.37 83.949 29.689 78.499 31.952 C 78.016 32.152 77.294 32.184 76.835 31.969 C 71.891 29.659 67.014 27.203 62.046 24.947 C 56.455 22.408 50.81 19.983 45.147 17.608 C 42.741 16.6 40.276 15.654 37.751 15.03 C 35.551 14.486 33.32 15.074 31.293 16.091 C 29.488 16.997 27.743 18.024 25.983 19.018 C 23.954 20.164 23.049 22.008 23.021 24.247 C 22.949 30.074 22.827 35.905 22.967 41.729 C 23.068 45.96 25.574 48.742 29.278 50.482 C 39.995 55.517 50.69 60.601 61.486 65.461 C 63.568 66.398 64.167 67.466 64.034 69.589 C 63.851 72.489 63.988 75.409 63.988 78.653 C 50.261 72.437 36.718 66.305 23.011 60.098 C 22.979 60.593 22.93 61.011 22.929 61.428 C 22.922 65.111 22.907 68.793 22.935 72.476 C 22.941 73.266 22.699 73.667 21.921 73.992 C 15.397 76.714 8.9 79.5 2.39 82.256 C 1.69 82.553 0.963 82.785 0.091 83.104 C 0.064 82.568 0.024 82.147 0.024 81.726 C 0.021 62.301 0.031 42.876 0 23.451 C -0.002 22.473 0.345 22.013 1.197 21.643 C 13.171 16.444 25.136 11.227 37.097 5.998 C 41.541 4.055 45.962 2.057 50.413 0.13 C 50.823 -0.047 51.449 -0.043 51.857 0.14 C 61.375 4.397 70.877 8.69 80.382 12.976 C 86.827 15.883 93.273 18.788 99.717 21.697 C 100.081 21.861 100.429 22.06 101.1 22.406 Z";
  const PATH_BOTTOM =
    "M 36.48 3.452 C 50.309 9.828 63.913 16.101 77.744 22.478 C 77.797 21.799 77.857 21.383 77.858 20.966 C 77.864 17.647 77.885 14.329 77.839 11.011 C 77.827 10.132 78.058 9.621 78.918 9.259 C 84.504 6.905 90.07 4.504 95.639 2.11 C 97.181 1.447 98.711 0.754 100.417 0 C 100.452 0.637 100.496 1.064 100.496 1.49 C 100.498 20.632 100.49 39.774 100.512 58.915 C 100.512 59.77 100.235 60.189 99.45 60.541 C 87.501 65.899 75.565 71.285 63.633 76.68 C 59.251 78.661 54.898 80.706 50.503 82.655 C 49.992 82.882 49.203 82.878 48.692 82.65 C 41.09 79.252 33.52 75.785 25.93 72.36 C 17.605 68.604 9.268 64.875 0.937 61.131 C 0.696 61.022 0.474 60.868 0 60.595 C 1.468 60.007 2.728 59.52 3.973 59.001 C 10.276 56.372 16.569 53.72 22.888 51.13 C 23.418 50.913 24.204 50.905 24.721 51.136 C 33.132 54.89 41.518 58.699 49.911 62.495 C 53.188 63.977 56.436 65.529 59.752 66.919 C 63.733 68.586 67.573 68.099 71.228 65.845 C 72.19 65.252 73.189 64.71 74.203 64.209 C 76.476 63.086 77.58 61.182 77.621 58.75 C 77.724 52.722 77.826 46.69 77.704 40.663 C 77.621 36.499 75.486 33.496 71.649 31.761 C 60.527 26.733 49.416 21.678 38.272 16.7 C 36.895 16.085 36.371 15.362 36.436 13.816 C 36.577 10.433 36.48 7.04 36.48 3.816 Z";
  const BOTTOM_OFFSET = { x: 22.876, y: 41.177 };

  // palette (Scoy gold-on-navy)
  const C = {
    bg: "#0b111e",
    line: [168, 132, 86],
    lineHot: [232, 196, 142],
    node: [254, 236, 218],
    goldDark: [70, 52, 30],
    goldMid: [150, 116, 74],
    goldHi: [216, 178, 120],
    flash: [255, 244, 222],
  };

  // timeline (seconds)
  const T = { A: 2.4, B: 4.9, FLASH: 4.9, FLASH_D: 0.55, D: 8.0, HOLD: 9.4, SETTLE: 13.4, TOTAL: 15.6 };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOutCubic(x) { return 1 - Math.pow(1 - x, 3); }
  function easeInOutCubic(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function easeOutQuint(x) { return 1 - Math.pow(1 - x, 5); }
  function rgba(c, a) { return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")"; }
  function mix(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }

  function samplePath(d, ox, oy, n) {
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    const path = document.createElementNS(NS, "path");
    path.setAttribute("d", d);
    svg.appendChild(path);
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

  // deterministic pseudo-random so scatter is stable across reloads
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  class ScoyReveal {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.w = 0; this.h = 0; this.dpr = 1; this.sized = false;
      this.raf = null;
      this.time = 0;
      this.playing = true;
      this.last = 0;
      this.detail = 118;          // points per half
      this.onTime = null;         // callback(time) for UI scrubber
      this.onComplete = null;     // called once when the reveal finishes
      this._done = false;

      // config — set before observe()/start()
      this.cfg = {
        rest: "corner",   // "corner" = settle bottom-right · "center" = stay centered (hero)
        interactive: false // allow the cursor to spin the rested mark
      };
      // user-driven spin (only active when cfg.interactive and the reveal is done)
      this.userRY = 0; this.userRX = 0;
      this.tUserRY = 0; this.tUserRX = 0;
      this.dragging = false; this._lx = 0; this._ly = 0;
      this.hoverX = 0; this.hoverY = 0; this._hasHover = false;
    }

    enableInteraction() {
      if (this._pBound) return;
      this._pBound = true;
      const c = this.canvas;
      c.style.cursor = "grab";
      c.addEventListener("pointerdown", (e) => {
        this.dragging = true; this._lx = e.clientX; this._ly = e.clientY;
        c.style.cursor = "grabbing"; c.setPointerCapture && c.setPointerCapture(e.pointerId);
      });
      c.addEventListener("pointermove", (e) => {
        const r = c.getBoundingClientRect();
        this.hoverX = (e.clientX - r.left) / r.width - 0.5;
        this.hoverY = (e.clientY - r.top) / r.height - 0.5;
        this._hasHover = true;
        if (this.dragging) {
          this.tUserRY += (e.clientX - this._lx) * 0.006;
          this.tUserRX += (e.clientY - this._ly) * 0.006;
          this.tUserRX = clamp(this.tUserRX, -1.0, 1.0);
          this._lx = e.clientX; this._ly = e.clientY;
        }
      });
      const up = () => { this.dragging = false; c.style.cursor = "grab"; };
      window.addEventListener("pointerup", up);
      c.addEventListener("pointerleave", () => { this._hasHover = false; });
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
      if (!this.halves) this._build();
      this.renderAt(this.time);
    }

    _build() {
      const N = this.detail;
      const top = samplePath(PATH_TOP, 0, 0, N);
      const bot = samplePath(PATH_BOTTOM, BOTTOM_OFFSET.x, BOTTOM_OFFSET.y, N);
      let cx = 0, cy = 0; const all = top.concat(bot);
      for (const p of all) { cx += p.x; cy += p.y; }
      cx /= all.length; cy /= all.length;
      const hc = (arr) => { let x = 0, y = 0; for (const p of arr) { x += p.x; y += p.y; } return { x: x / arr.length - cx, y: y / arr.length - cy }; };
      const norm = (v) => { const m = Math.hypot(v.x, v.y) || 1; return { x: v.x / m, y: v.y / m }; };
      const d0 = norm(hc(top)), d1 = norm(hc(bot));
      const mk = (arr, dir) => arr.map((p) => ({ x: p.x - cx, y: p.y - cy, dx: dir.x, dy: dir.y }));
      this.halves = [mk(top, d0), mk(bot, d1)];
      this.modelR = 0;
      for (const p of all) { const r = Math.hypot(p.x - cx, p.y - cy); if (r > this.modelR) this.modelR = r; }
      // scatter targets — wide ring + depth, deterministic
      const rnd = mulberry32(20240523);
      const SR = this.modelR * 2.7;
      for (const arr of this.halves) for (const v of arr) {
        const ang = rnd() * Math.PI * 2;
        const rad = SR * (0.5 + rnd() * 0.9);
        v.sx = Math.cos(ang) * rad;
        v.sy = Math.sin(ang) * rad * 0.8;
        v.sz = (rnd() * 2 - 1) * this.modelR * 2.2;
        v.tw = rnd() * Math.PI * 2;
        v.delay = rnd() * 0.5; // staggered arrival
      }
    }

    play() { this.playing = true; }
    pause() { this.playing = false; }
    replay() { this.time = 0; this.playing = true; this._done = false; }
    seek(t) { this.time = clamp(t, 0, T.TOTAL); this.playing = false; this.renderAt(this.time); if (this.onTime) this.onTime(this.time); }

    start() {
      if (this.raf) return;
      this.last = performance.now();
      const loop = (now) => {
        const dt = Math.min(0.05, (now - this.last) / 1000);
        this.last = now;
        if (this.playing) {
          this.time += dt;
          if (this.time >= T.TOTAL) {
            this.time = T.TOTAL; this.playing = false;
            if (!this._done) { this._done = true; if (this.onComplete) this.onComplete(); }
          }
          this.renderAt(this.time);
          if (this.onTime) this.onTime(this.time);
        }
        this.raf = requestAnimationFrame(loop);
      };
      this.raf = requestAnimationFrame(loop);
    }
    stop() { if (this.raf) cancelAnimationFrame(this.raf); this.raf = null; if (this._ro) { this._ro.disconnect(); this._ro = null; } }

    // ---- the deterministic frame ----
    renderAt(time) {
      if (!this.sized || !this.halves) return;
      const ctx = this.ctx, w = this.w, h = this.h;

      // ---- phase parameters ----
      const formBase = easeOutCubic(clamp(time / T.A, 0, 1));
      let sepF;
      if (time <= T.A) sepF = 1;
      else if (time >= T.B) sepF = 0;
      else sepF = 1 - easeInOutCubic((time - T.A) / (T.B - T.A));

      const lineA = clamp((formBase - 0.18) / 0.6, 0, 1);
      const fillRaw = clamp((time - (T.FLASH + 0.05)) / (T.D - (T.FLASH + 0.05)), 0, 1);
      const fillA = easeInOutCubic(fillRaw);
      const nodeIn = easeOutQuint(clamp(time / 1.0, 0, 1));
      // points fully extinguish as the gold takes over — nothing but gold at the end
      const nodeFade = 1 - easeInOutCubic(clamp((time - (T.FLASH - 0.3)) / 1.6, 0, 1));
      const nodeA = nodeIn * nodeFade;

      let flash = 0;
      if (time >= T.FLASH && time <= T.FLASH + T.FLASH_D) {
        flash = Math.sin(((time - T.FLASH) / T.FLASH_D) * Math.PI);
      }

      // rotation: settle into a 3/4 iso during the forge
      const rp = easeInOutCubic(clamp(time / T.B, 0, 1));
      let rotY = lerp(-0.95, -0.58, rp);
      let rotX = lerp(0.72, 0.5, rp);
      // gentle drift through HOLD only
      const driftT = Math.min(time, T.HOLD);
      if (time > T.B) { rotY += (driftT - T.B) * 0.04; rotX += Math.sin((driftT - T.B) * 0.5) * 0.02; }

      // SETTLE: slow, methodical glide to a crisp near-front 3/4, then live
      const toCenter = this.cfg.rest === "center";
      const interactive = !!this.cfg.interactive;
      const sProg = easeInOutCubic(clamp((time - T.HOLD) / (T.SETTLE - T.HOLD), 0, 1));
      rotY = lerp(rotY, -0.34, sProg);
      rotX = lerp(rotX, 0.30, sProg);
      // living drift after settle — softened when the user can grab it
      if (time > T.SETTLE) {
        const tr = time - T.SETTLE;
        const driftG = interactive ? 0.4 : 1;
        rotY += Math.sin(tr * 0.35) * 0.05 * driftG;
        rotX += Math.sin(tr * 0.28 + 1.0) * 0.03 * driftG;
      }

      // user spin (drag) + subtle hover parallax, ramped in once the mark has rested
      if (interactive) {
        const ui = clamp((time - (T.SETTLE - 0.6)) / 0.8, 0, 1);
        if (!this.dragging) { this.tUserRY *= 0.985; this.tUserRX *= 0.985; } // ease back to front
        this.userRY = lerp(this.userRY, this.tUserRY, 0.12);
        this.userRX = lerp(this.userRX, this.tUserRX, 0.12);
        rotY += this.userRY * ui;
        rotX += clamp(this.userRX, -1.0, 1.0) * ui;
        if (this._hasHover && !this.dragging) {
          rotY += this.hoverX * 0.18 * ui;
          rotX += this.hoverY * 0.12 * ui;
        }
      }

      const cosY = Math.cos(rotY), sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX), sinX = Math.sin(rotX);
      const persp = 520;
      const depth = 26, half = depth / 2;
      const sepMax = this.modelR * 0.95;
      const sep = sepMax * sepF;
      const scaleBump = 1 + 0.05 * flash;

      // methodical shrink + move to its resting place
      const minDim = Math.min(w, h);
      const baseFrac = 0.5;
      const restFrac = toCenter ? 0.42 : 0.18;       // hero stays large & centred; intro shrinks to corner
      const frac = lerp(baseFrac, restFrac, sProg);
      const screenScale = (minDim * frac / this.modelR) * scaleBump;
      const ext = minDim * restFrac;                 // resting half-extent
      const pad = minDim * 0.075;
      const restX = toCenter ? w / 2 : w - ext - pad;
      const restY = toCenter ? h / 2 : h - ext - pad;
      const cxS = lerp(w / 2, restX, sProg);
      const cyS = lerp(h / 2, restY, sProg);
      const R = this.modelR * 2 + sepMax + half;

      const project = (x, y, z) => {
        const x1 = x * cosY + z * sinY;
        const z1 = -x * sinY + z * cosY;
        const y1 = y * cosX - z1 * sinX;
        const z2 = y * sinX + z1 * cosX;
        const f = persp / (persp - z2);
        return { sx: cxS + x1 * screenScale * f, sy: cyS + y1 * screenScale * f, z: z2 };
      };

      // ---- build projected geometry ----
      const halvesProj = [];
      for (const arr of this.halves) {
        const n = arr.length;
        const front = new Array(n), back = new Array(n);
        for (let i = 0; i < n; i++) {
          const v = arr[i];
          // staggered form so dots "fly in"
          const f = clamp((formBase - v.delay * 0.0) , 0, 1); // base form (delay handled via twinkle/alpha)
          const hx = v.x + v.dx * sep, hy = v.y + v.dy * sep;
          const tw = 1 - formBase;
          const ox = tw > 0.001 ? Math.sin(time * 2.4 + v.tw) * 5 * tw : 0;
          const oy = tw > 0.001 ? Math.cos(time * 2.0 + v.tw * 1.3) * 5 * tw : 0;
          const px = lerp(v.sx, hx, f) + ox;
          const py = lerp(v.sy, hy, f) + oy;
          front[i] = project(px, py, lerp(v.sz, half, f));
          back[i] = project(px, py, lerp(v.sz, -half, f));
          front[i].vi = i;
        }
        halvesProj.push({ front, back, n });
      }

      // ---- paint background ----
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = C.bg;
      ctx.fillRect(0, 0, w, h);
      // faint center glow — scales down and warms as the mark settles
      const glowR = minDim * lerp(0.55, 0.34, sProg);
      const g = ctx.createRadialGradient(cxS, cyS, 0, cxS, cyS, glowR);
      g.addColorStop(0, "rgba(74,54,28," + (0.42 + 0.12 * sProg) + ")");
      g.addColorStop(1, "rgba(11,17,30,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // ---- solid matte-gold faces (FORGE) ----
      if (fillA > 0.004) {
        const faces = [];
        for (const hp of halvesProj) {
          const { front, back, n } = hp;
          // side walls
          for (let i = 0; i < n; i++) {
            const j = (i + 1) % n;
            const z = (front[i].z + front[j].z + back[i].z + back[j].z) / 4;
            faces.push({ z, pts: [front[i], front[j], back[j], back[i]], kind: "wall" });
          }
          // caps
          let zf = 0, zb = 0;
          for (let i = 0; i < n; i++) { zf += front[i].z; zb += back[i].z; }
          faces.push({ z: zf / n + 0.1, pts: front, kind: "cap" });
          faces.push({ z: zb / n - 0.1, pts: back, kind: "cap" });
        }
        faces.sort((a, b) => a.z - b.z);
        const LX = -0.42, LY = -0.91;   // matte key light from upper-left
        for (const fc of faces) {
          const t = clamp((fc.z + R) / (2 * R), 0, 1);   // depth: 0 far .. 1 near
          let col;
          if (fc.kind === "wall") {
            // diffuse shading from the wall's screen-space normal
            let ex = fc.pts[1].sx - fc.pts[0].sx, ey = fc.pts[1].sy - fc.pts[0].sy;
            const m = Math.hypot(ex, ey) || 1; ex /= m; ey /= m;
            const nx = ey, ny = -ex;                       // perpendicular = surface normal
            const diff = clamp(0.5 + 0.5 * (nx * LX + ny * LY), 0, 1);
            const base = mix(C.goldDark, C.goldMid, 0.35 + 0.65 * t);
            col = mix(base, C.goldHi, diff * diff * 0.85);
          } else {
            // caps face the viewer — the near cap catches the most light
            col = mix(C.goldMid, C.goldHi, 0.25 + t * 0.55);
          }
          ctx.fillStyle = rgba(col, fillA);
          ctx.beginPath();
          ctx.moveTo(fc.pts[0].sx, fc.pts[0].sy);
          for (let k = 1; k < fc.pts.length; k++) ctx.lineTo(fc.pts[k].sx, fc.pts[k].sy);
          ctx.closePath();
          ctx.fill();
        }
      }

      // ---- wireframe edges (GATHER + JOIN, fading under the fill) ----
      if (lineA > 0.004) {
        const edges = [];
        for (const hp of halvesProj) {
          const { front, back, n } = hp;
          const strut = Math.max(1, Math.round(n / 30));
          for (let i = 0; i < n; i++) {
            const j = (i + 1) % n;
            edges.push([front[i], front[j], false]);
            edges.push([back[i], back[j], false]);
            if (i % strut === 0) edges.push([front[i], back[i], true]);
          }
        }
        edges.sort((a, b) => (a[0].z + a[1].z) - (b[0].z + b[1].z));
        const edgeFade = lineA * Math.max(0, 1 - fillA * 1.12);
        ctx.lineCap = "round";
        for (const e of edges) {
          const za = (e[0].z + e[1].z) / 2;
          const t = clamp((za + R) / (2 * R), 0, 1);
          const a = lerp(0.12, 0.85, t) * edgeFade * (e[2] ? 0.7 : 1);
          if (a < 0.004) continue;
          ctx.strokeStyle = rgba(t > 0.7 ? C.lineHot : C.line, a);
          ctx.lineWidth = lerp(0.8, 1.5, t);
          ctx.beginPath(); ctx.moveTo(e[0].sx, e[0].sy); ctx.lineTo(e[1].sx, e[1].sy); ctx.stroke();
        }
      }

      // ---- nodes (dots) ----
      if (nodeA > 0.01) {
        for (const hp of halvesProj) {
          for (const nd of hp.front) {
            const t = clamp((nd.z + R) / (2 * R), 0, 1);
            const tw = formBase < 1 ? (0.6 + 0.4 * Math.sin(time * 3 + (nd.vi || 0))) : 1;
            const a = lerp(0.2, 0.95, t) * nodeA * tw;
            if (a < 0.02) continue;
            ctx.fillStyle = rgba(C.node, clamp(a, 0, 1));
            const r = lerp(0.9, 2.2, t) + (1 - formBase) * 0.8;
            ctx.beginPath(); ctx.arc(nd.sx, nd.sy, r, 0, Math.PI * 2); ctx.fill();
          }
        }
      }

      // ---- flash ----
      if (flash > 0.001) {
        const fg = ctx.createRadialGradient(cxS, cyS, 0, cxS, cyS, Math.min(w, h) * 0.62);
        fg.addColorStop(0, rgba(C.flash, 0.92 * flash));
        fg.addColorStop(0.5, rgba(C.goldHi, 0.5 * flash));
        fg.addColorStop(1, rgba(C.goldHi, 0));
        ctx.fillStyle = fg;
        ctx.fillRect(0, 0, w, h);
      }
    }
  }

  ScoyReveal.TOTAL = T.TOTAL;
  window.ScoyReveal = ScoyReveal;
})();
