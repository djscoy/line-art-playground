# Deploying to scoy.ai (Hostinger)

This is a **fully static** site — no Node or PHP needed on the server. You build
a folder of files and upload it into your web root.

## 1. Build the production bundle

```bash
./build.sh
```

This produces a `deploy/` folder (and a `line-art-scoy-deploy.zip`) containing:

- `index.html` — production page, **cinematic intro on**, no in-browser Babel
- `vendor/react*.production.min.js` — React vendored locally (no CDN)
- `app.js`, `tweaks-panel.js` — your JSX, **precompiled** with esbuild
- `engine.js`, `scoy3d.js`, `pinart.js`, `scoy-reveal.js` — the engines + intro
- `favicon.svg`

Requires Node (for esbuild via `npx`) and `curl`. It's ~300 KB total.

## 2. Upload via Hostinger hPanel

1. hPanel → **Files → File Manager**.
2. Open the document root for **scoy.ai**. It's usually `public_html`; if scoy.ai
   is an add-on/secondary domain, check **Domains** in hPanel for its exact root
   folder.
3. **Back up first:** select the current files in that folder → **Compress** to a
   zip → **Download** it (so you can roll back).
4. Remove (or move aside) the old site files in that root.
5. **Upload** `line-art-scoy-deploy.zip` into the root, then **Extract** it there
   so that `index.html` ends up at the root (not inside a subfolder).
6. Confirm the tree at the root looks like: `index.html`, `vendor/`, `app.js`,
   `tweaks-panel.js`, `engine.js`, `scoy3d.js`, `pinart.js`, `scoy-reveal.js`,
   `favicon.svg`.
7. Hard-refresh **scoy.ai** (Ctrl/Cmd-Shift-R). If you run LiteSpeed or any cache
   plugin/CDN, **purge it**.

## Notes

- **Intro:** plays once per browser session; a **Skip** button is always shown.
  To turn it off, delete the `window.__SCOY_INTRO__ = true;` line in `index.html`
  (or edit `index.prod.html` and rebuild).
- **Rollback:** re-upload and extract your backup zip.
- The site is 100% client-side, so it runs identically on any static host or CDN
  (Cloudflare Pages, Netlify, S3, etc.) if you ever move it.
- The readable, no-build source lives at the repo root (`index.html` + the
  `.jsx` files) and on GitHub. `deploy/` is a generated artifact — don't edit it
  by hand; change the source and re-run `./build.sh`.
