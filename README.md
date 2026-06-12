# Line Art Playground

An interactive, generative line‑art toy that runs entirely in the browser — no build, no dependencies to install. One `<canvas>`, **seven** switchable modes, and a full controls panel you can recolor to anything you like. Live at **[scoy.ai](https://scoy.ai)**.

![Constellation — the silver-on-black default](preview/01-constellation.png)

Move your cursor (or drag a finger) across the canvas and the art reacts. Click to send a ripple.

## Modes

| Mode | What it does |
|------|--------------|
| **Constellation** | Drifting nodes joined by lines — the cursor disturbs the web. |
| **Grid warp** | A wireframe mesh that bends like gravity around the cursor. |
| **Mosaic** | A triangular lattice that flexes and lights up where you point. |
| **Squares** | Floating glass frames that scatter from the cursor. |
| **Ocean waves** | Layered swells drift across the canvas; your cursor lifts and parts the surface. |
| **Pin art** | A real "pin‑impression" board tiled with the SCOY mark — push across it and the pins rise into the logo, then settle flush. Multi‑touch: a whole hand reveals it in several places at once. |
| **Scoy** | The two halves of the SCOY "S" extruded into a rotating 3D wireframe, with **Gather / Assemble / Orbit** motion modes. |

<p align="center">
  <img src="preview/02-ocean-waves.png" width="32%" alt="Ocean waves" />
  <img src="preview/03-scoy-3d.png" width="32%" alt="Scoy 3D mark" />
  <img src="preview/04-pin-art.png" width="32%" alt="Pin art" />
</p>

## Controls

Tap the **sliders icon** (bottom‑right) to open the **Tweaks** panel. Everything is live:

- **Palette** — quick presets (Silver · Cyan · Scoy gold), plus a **Custom color** full‑spectrum picker and a **Background** color picker that work in *every* mode.
- **Canvas** — Light / Dark (defaults to Dark).
- **Cursor** — Repel · Attract · Warp · Trail for the line modes.
- **Feel** — density, cursor radius, force, line weight, idle drift.
- **Pin art** — pin finish, tiling, reveal radius/depth, and a **Glow** dial (0 = the board sits in total darkness and only your touch reveals it).

![Pick any color — it recolors the active art live](preview/05-custom-color.png)

Works with mouse **and** touch (`touch-action: none` on the canvas keeps the page from scrolling while you draw).

## Run it locally

Because the page loads its JSX through in‑browser Babel, it needs to be **served over http** (opening the file directly with `file://` won't load the scripts). Any static server works:

```bash
# Python (already on most machines)
python -m http.server 8000

# …or Node
npx serve .
```

Then open **http://localhost:8000/**.

## How it works

```
index.html         # loads React (UMD) + Babel, then the engines + app
engine.js          # the line-art engine — Constellation / Grid / Mosaic / Squares / Ocean waves
scoy3d.js          # the 3D "S" mark engine
pinart.js          # the pin-impression board (multi-touch)
tweaks-panel.jsx   # the reusable floating controls panel
app.jsx            # mounts the shared canvas and wires the controls to whichever engine is active
favicon.svg        # the SCOY mark
```

- **`engine.js`, `scoy3d.js`, `pinart.js`** are plain, dependency‑free vanilla JS. Each owns its own geometry, animation loop and rendering and knows nothing about React — drop any of them into any project.
- **`app.jsx`** keeps one source of truth for the tweak values, swaps the right engine onto the shared canvas when you change modes, and pushes live updates to it.
- The animation loop pauses automatically when the browser tab is hidden and resumes on focus.

### Add your own palette

Each engine derives a full palette from a single picked color (see the `customPalette` / `pal()` helpers), so the **Custom color** picker already gives you the whole spectrum. For a named preset, add an entry to the `PALETTES` map at the top of `engine.js` (and `scoy3d.js`) — each has a `light` and `dark` variant with `[r, g, b]` colors.

## Cinematic intro (optional)

The repo ships with `scoy-reveal.js` — a cinematic reveal of the SCOY "S" that
forges from a star field into solid gold and settles in the corner. It's **off**
by default. To play it once per browser session before the playground, uncomment
this line in `index.html`:

```html
<script>window.__SCOY_INTRO__ = true;</script>
```

A **Skip** button is always shown.

## Deploy

Two supported paths (see **[DEPLOY.md](DEPLOY.md)**):

- **Next.js app** (`scoy-next/`) — a real Next.js port of this playground, for
  hosts that build on the server (e.g. Hostinger's Deployments pipeline, which is
  how **scoy.ai** runs). It's generated from this same source via
  `node _mk_modules.js && node _mk_react.js`, then `npm run build`.
- **Static bundle** (`./build.sh`) — vendors React and precompiles the JSX with
  esbuild into a self-contained `deploy/` folder (no CDN, no in-browser Babel)
  plus a zip you can drop onto any static host.

## License

[MIT](LICENSE) — free to use, modify, and share. Built by [SCOY](https://scoy.ai).
