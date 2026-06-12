// One-shot: turn tweaks-panel.jsx + app.jsx into the Next.js component + page.
const fs = require("fs");
const path = require("path");
const SRC = __dirname;

// ---- components/TweaksPanel.jsx ----
let tw = fs.readFileSync(path.join(SRC, "tweaks-panel.jsx"), "utf8");
const assignBlock = `Object.assign(window, {
  useTweaks, TweaksPanel, TweakSection, TweakRow,
  TweakSlider, TweakToggle, TweakRadio, TweakSelect,
  TweakText, TweakNumber, TweakColor, TweakButton,
});`;
const exportBlock = `export {
  useTweaks, TweaksPanel, TweakSection, TweakRow,
  TweakSlider, TweakToggle, TweakRadio, TweakSelect,
  TweakText, TweakNumber, TweakColor, TweakButton,
};`;
if (tw.indexOf(assignBlock) < 0) throw new Error("tweaks: window-assign block not found");
tw = tw.replace(assignBlock, exportBlock);
tw = '"use client";\nimport React from "react";\n' + tw;
fs.writeFileSync(path.join(SRC, "scoy-next/components/TweaksPanel.jsx"), tw);

// ---- app/page.js ----
let ap = fs.readFileSync(path.join(SRC, "app.jsx"), "utf8");
const reps = [
  [`// Optional cinematic intro — the SCOY "S" reveal. OFF by default; enable it on
// the host page with \`window.__SCOY_INTRO__ = true\` (and load scoy-reveal.js).
// Plays once per browser session, then fades to reveal the playground.`,
   `// Cinematic intro — the SCOY "S" reveal. Plays once per browser session,
// then fades to reveal the playground. A Skip button is always shown.`],
  ['if (typeof ScoyReveal === "undefined" || !canvasRef.current) { onDone && onDone(); return; }',
   'if (!canvasRef.current) { onDone && onDone(); return; }'],
  ['try { want = !!window.__SCOY_INTRO__ && sessionStorage.getItem("scoyIntroSeen") !== "1"; } catch (e) {}',
   'try { want = sessionStorage.getItem("scoyIntroSeen") !== "1"; } catch (e) {}'],
  ['ReactDOM.createRoot(document.getElementById("root")).render(<App />);',
   'export default App;'],
];
for (const [a, b] of reps) {
  if (ap.indexOf(a) < 0) throw new Error("page: pattern not found -> " + a.slice(0, 40));
  ap = ap.replace(a, b);
}
const header = `"use client";
import React from "react";
import {
  useTweaks, TweaksPanel, TweakSection, TweakSelect, TweakRadio,
  TweakSlider, TweakToggle, TweakColor, TweakButton,
} from "../components/TweaksPanel";
import { LineArtEngine } from "../lib/engine";
import { Scoy3D } from "../lib/scoy3d";
import { ScoyPinArt } from "../lib/pinart";
import { ScoyReveal } from "../lib/scoy-reveal";

`;
ap = header + ap;
// sanity: nothing left that breaks the module
for (const bad of ["ReactDOM.createRoot", "__SCOY_INTRO__", "Object.assign(window"]) {
  if (ap.indexOf(bad) >= 0) throw new Error("page: leftover " + bad);
}
fs.writeFileSync(path.join(SRC, "scoy-next/app/page.js"), ap);
console.log("wrote scoy-next/components/TweaksPanel.jsx (" + tw.length + " B) + scoy-next/app/page.js (" + ap.length + " B)");
