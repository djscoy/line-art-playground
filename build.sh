#!/usr/bin/env bash
# Build a self-contained production bundle in deploy/ for static hosting
# (e.g. Hostinger public_html). No CDN, no in-browser Babel.
#
# Requires: node (for esbuild via npx), curl, and tar (for the zip).
set -euo pipefail
cd "$(dirname "$0")"

REACT_VER=18.3.1
ESBUILD=esbuild@0.23.1

echo "==> resetting deploy/"
rm -rf deploy && mkdir -p deploy/vendor

echo "==> vendoring React $REACT_VER (production UMD)"
curl -sL "https://unpkg.com/react@${REACT_VER}/umd/react.production.min.js"      -o deploy/vendor/react.production.min.js
curl -sL "https://unpkg.com/react-dom@${REACT_VER}/umd/react-dom.production.min.js" -o deploy/vendor/react-dom.production.min.js

echo "==> precompiling JSX -> JS (classic React.createElement)"
npx --yes "$ESBUILD" tweaks-panel.jsx --loader:.jsx=jsx --jsx=transform \
  --jsx-factory=React.createElement --jsx-fragment=React.Fragment --target=es2019 --minify > deploy/tweaks-panel.js
npx --yes "$ESBUILD" app.jsx --loader:.jsx=jsx --jsx=transform \
  --jsx-factory=React.createElement --jsx-fragment=React.Fragment --target=es2019 --minify > deploy/app.js

echo "==> copying engines, favicon, and the production index"
cp engine.js scoy3d.js pinart.js scoy-reveal.js favicon.svg deploy/
cp index.prod.html deploy/index.html

echo "==> zipping (forward-slash paths for hPanel/Extract)"
rm -f line-art-scoy-deploy.zip
tar -a -c -f line-art-scoy-deploy.zip -C deploy .

echo "Done. Upload the contents of deploy/ (or line-art-scoy-deploy.zip) to your web root."
