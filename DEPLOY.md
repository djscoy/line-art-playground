# Deploying to scoy.ai (Hostinger **Deployments** — Next.js)

scoy.ai runs on Hostinger's **Deployments** pipeline: you upload a **source** zip
and Hostinger runs `npm install` + `npm run build` on its servers and serves the
Next.js `.next` output. (This is *not* a `public_html` file upload.)

The deployable app lives in **`scoy-next/`** and the ready-to-upload source zip is
**`scoy-line-art-nextjs.zip`** (app source only — no `node_modules`, no `.next`).

## Upload steps

1. hPanel → pick **scoy.ai** → **Deployments**.
2. **Source files** → **Upload new files** → drop **`scoy-line-art-nextjs.zip`**
   → **Upload**.
3. **Build configuration** (these are your current settings — leave as-is):
   - Framework preset: **Next.js**
   - Node version: **22.x** (20.x also fine)
   - Root directory: **`./`**
4. **Build and output settings** (also leave as-is):
   - Build command: **`npm run build`**
   - Package manager: **`npm`**
   - Output directory: **`.next`**
5. Deploy. Watch the build log for **`✓ Compiled successfully`**, then open scoy.ai.

That's it — nothing else changes vs. how you deploy today. The only difference
is the **contents** of the zip (the new 7-mode playground + intro).

## Notes

- The zip is **source only**; Hostinger installs deps (from `package-lock.json`,
  Next **14.2.35** — the patched release) and builds.
- The cinematic intro plays once per browser session; a **Skip** button is always
  shown. To turn it off, remove the `sessionStorage`/intro block in
  `app/page.js` (the `ScoyIntro` usage) and rebuild.
- **Roll back:** in Deployments, choose **Use previous files**, or re-upload your
  previous source zip.
- Verified locally with `npm run build` + `npm start` (production) — builds to
  `.next`, 0 console errors, intro → playground.

## Regenerating the zip

The `scoy-next/` app is generated from the repo's single source of truth (the
`.jsx` + engine files at the repo root) via `node _mk_modules.js && node _mk_react.js`.
After changing the source, regenerate, then:

```bash
cd scoy-next && npm run build           # verify it compiles
cd .. && cd scoy-next && tar -a -c -f ../scoy-line-art-nextjs.zip \
  package.json package-lock.json next.config.mjs .gitignore app components lib public
```

## Static alternative (any other host)

If you ever move off Hostinger's Next.js builder, `./build.sh` produces a
pre-built **static** bundle (`deploy/` + a zip) — React vendored, JSX precompiled,
no build step — that drops onto any static host (Cloudflare Pages, Netlify, S3,
or a plain `public_html`).
