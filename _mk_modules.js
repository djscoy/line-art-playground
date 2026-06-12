// One-shot: convert the vanilla IIFE engines (window.X = X) into ES modules
// (export { X }) for the Next.js app. Run with: node _mk_modules.js
const fs = require("fs");
const path = require("path");
const SRC = __dirname;
const OUT = path.join(SRC, "scoy-next", "lib");
fs.mkdirSync(OUT, { recursive: true });

const map = [
  ["engine.js", "LineArtEngine"],
  ["scoy3d.js", "Scoy3D"],
  ["pinart.js", "ScoyPinArt"],
  ["scoy-reveal.js", "ScoyReveal"],
];

for (const [file, name] of map) {
  const s = fs.readFileSync(path.join(SRC, file), "utf8");
  const open = s.indexOf("(function () {");
  if (open < 0) { console.error("NO IIFE in " + file); process.exit(1); }
  const comment = s.slice(0, open);
  const usMarker = '"use strict";';
  const usIdx = s.indexOf(usMarker, open);
  const body = s.slice(usIdx + usMarker.length);
  const winLine = "window." + name + " = " + name + ";";
  const wi = body.lastIndexOf(winLine);
  if (wi < 0) { console.error("NO window export in " + file); process.exit(1); }
  const head = body.slice(0, wi).replace(/\s+$/, "");
  const mod = comment + '"use strict";\n' + head + "\n\nexport { " + name + " };\n";
  fs.writeFileSync(path.join(OUT, file), mod);
  console.log("wrote scoy-next/lib/" + file + " (" + mod.length + " bytes)");
}
