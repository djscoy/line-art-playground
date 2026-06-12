"use client";
import React from "react";
import {
  useTweaks, TweaksPanel, TweakSection, TweakSelect, TweakRadio,
  TweakSlider, TweakToggle, TweakColor, TweakButton,
} from "../components/TweaksPanel";
import { LineArtEngine } from "../lib/engine";
import { Scoy3D } from "../lib/scoy3d";
import { ScoyPinArt } from "../lib/pinart";
import { ScoyReveal } from "../lib/scoy-reveal";

/* App: mounts the shared canvas and runs one of three engines —
   the line-art engine, the Scoy 3D mark, or the Scoy pin-art board —
   exposing the Tweaks that fit whichever is active. */
const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "style": "constellation",
  "interaction": "repel",
  "palette": "mono",
  "customColor": "#38c5f5",
  "bgColor": "",
  "theme": "dark",
  "density": 0.5,
  "radius": 190,
  "strength": 1,
  "lineWeight": 1.2,
  "speed": 0.5,
  "ambient": true,
  "showDots": true,
  "scoyMode": "gather",
  "spin": 0.5,
  "separation": 0.5,
  "depth": 26,
  "detail": 0.6,
  "showNodes": true,
  "pinPalette": "gold",
  "pinLogoSize": 84,
  "pinGutter": 20,
  "pinDensity": "fine",
  "pinRadius": 120,
  "pinDepth": 7,
  "pinTrail": 0.55,
  "pinGlow": 0,
  "pinBoard": true
}/*EDITMODE-END*/;

const STYLE_LABELS = {
  constellation: "Constellation",
  grid: "Grid warp",
  mosaic: "Mosaic",
  squares: "Squares",
  oceanWaves: "Ocean waves",
  pinart: "Pin art",
  scoy: "Scoy"
};
const STYLE_HINTS = {
  constellation: "Drifting nodes joined by lines. Cursor disturbs the web.",
  grid: "A wireframe mesh that bends like gravity around the cursor.",
  mosaic: "Triangular lattice that flexes and lights up where you point.",
  squares: "Floating glass frames that scatter from the cursor.",
  oceanWaves: "Layered swells drift across the canvas. Your cursor lifts and parts the surface."
};

// Scoy 3D motion modes
const SCOY_MODE_LABELS = { assemble: "Assemble", orbit: "Orbit", gather: "Gather" };
const SCOY_HINTS = {
  assemble: "The two halves drift apart, then snap into one S as your cursor nears the centre.",
  orbit: "Drag anywhere to spin the extruded S in 3D. Release to let it glide.",
  gather: "A drifting star field converges into the S as your cursor finds the centre, then dissolves back."
};

// which interactions make sense per line style
const INTERACTIONS = {
  constellation: ["repel", "attract", "warp", "trail"],
  grid: ["warp", "repel", "attract"],
  mosaic: ["repel", "attract", "warp"],
  squares: ["repel", "attract", "warp"],
  oceanWaves: ["repel", "attract", "warp", "trail"]
};
const INTERACTION_LABELS = { repel: "Repel", attract: "Attract", warp: "Warp", trail: "Trail" };

const PIN_GAPS = { fine: 6, regular: 8, bold: 11 };

// Cinematic intro — the SCOY "S" reveal. Plays once per browser session,
// then fades to reveal the playground. A Skip button is always shown.
function ScoyIntro({ onDone }) {
  const canvasRef = React.useRef(null);
  const finishRef = React.useRef(() => {});
  const [leaving, setLeaving] = React.useState(false);
  const [gone, setGone] = React.useState(false);

  React.useEffect(() => {
    if (!canvasRef.current) { onDone && onDone(); return; }
    const eng = new ScoyReveal(canvasRef.current);
    eng.cfg.rest = "corner";
    let holdTimer = null, fadeTimer = null;
    const finish = () => {
      if (finishRef.current.done) return;
      finishRef.current.done = true;
      setLeaving(true);
      fadeTimer = setTimeout(() => { setGone(true); onDone && onDone(); }, 700);
    };
    finishRef.current = finish;
    eng.onComplete = () => { holdTimer = setTimeout(finish, 1500); };
    eng.observe(); eng.start();
    return () => { clearTimeout(holdTimer); clearTimeout(fadeTimer); eng.stop(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (gone) return null;
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 2147483647, background: "#0b111e",
                  opacity: leaving ? 0 : 1, transition: "opacity 700ms ease",
                  pointerEvents: leaving ? "none" : "auto" }}>
      <canvas ref={canvasRef} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} />
      <button onClick={() => finishRef.current()}
        style={{ position: "absolute", right: 24, bottom: 22, zIndex: 1, appearance: "none", cursor: "pointer",
                 font: "500 12px/1 ui-sans-serif, system-ui, sans-serif", letterSpacing: "0.12em", textTransform: "uppercase",
                 color: "rgba(254,236,218,0.7)", background: "transparent",
                 border: "1px solid rgba(254,236,218,0.22)", borderRadius: 999, padding: "9px 18px" }}>Skip</button>
    </div>
  );
}

function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const canvasRef = React.useRef(null);
  const lineRef = React.useRef(null);
  const scoyRef = React.useRef(null);
  const pinRef = React.useRef(null);

  // intro splash — plays once per session when the host page opts in
  const [introDone, setIntroDone] = React.useState(true);
  React.useEffect(() => {
    let want = false;
    try { want = sessionStorage.getItem("scoyIntroSeen") !== "1"; } catch (e) {}
    if (want) setIntroDone(false);
  }, []);
  const finishIntro = () => {
    try { sessionStorage.setItem("scoyIntroSeen", "1"); } catch (e) {}
    setIntroDone(true);
  };

  const isScoy = t.style === "scoy";
  const isPin = t.style === "pinart";
  const mode = isScoy ? "scoy" : isPin ? "pin" : "line";

  function lineParamsFrom(x) {
    return {
      style: x.style, interaction: x.interaction, palette: x.palette, theme: x.theme,
      density: x.density, radius: x.radius, strength: x.strength, lineWeight: x.lineWeight,
      speed: x.speed, ambient: x.ambient, showDots: x.showDots, customColor: x.customColor, bgColor: x.bgColor
    };
  }
  function scoyParamsFrom(x) {
    return {
      mode: x.scoyMode, palette: x.palette, theme: x.theme,
      depth: x.depth, spin: x.spin, separation: x.separation, points: x.detail,
      lineWeight: x.lineWeight, ambient: x.ambient, showNodes: x.showNodes, customColor: x.customColor, bgColor: x.bgColor
    };
  }
  function pinParamsFrom(x) {
    return {
      palette: x.pinPalette,
      gap: PIN_GAPS[x.pinDensity] || 8,
      logoSize: x.pinLogoSize,
      gutter: x.pinGutter,
      radius: x.pinRadius,
      depth: x.pinDepth,
      trail: x.pinTrail,
      board: x.pinBoard,
      glow: x.pinGlow,
      customColor: x.customColor,
      bgColor: x.bgColor
    };
  }

  // mount / swap the right engine on the shared canvas when the mode changes
  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (mode !== "line" && lineRef.current) lineRef.current.stop();
    if (mode !== "scoy" && scoyRef.current) scoyRef.current.stop();
    if (mode !== "pin" && pinRef.current) pinRef.current.stop();

    if (mode === "scoy") {
      let eng = scoyRef.current;
      if (!eng) { eng = new Scoy3D(canvas); scoyRef.current = eng; window.__scoy3d = eng; }
      eng.setParams(scoyParamsFrom(t)); eng.observe(); eng.start();
    } else if (mode === "pin") {
      let eng = pinRef.current;
      if (!eng) { eng = new ScoyPinArt(canvas); pinRef.current = eng; window.__pinart = eng; }
      eng.setParams(pinParamsFrom(t)); eng.observe(); eng.start();
    } else {
      let eng = lineRef.current;
      if (!eng) { eng = new LineArtEngine(canvas); lineRef.current = eng; window.__lineArt = eng; }
      eng.setParams(lineParamsFrom(t)); eng.observe(); eng.start();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  // tear down every engine on unmount
  React.useEffect(() => {
    return () => {
      lineRef.current && lineRef.current.stop();
      scoyRef.current && scoyRef.current.stop();
      pinRef.current && pinRef.current.stop();
    };
  }, []);

  // push tweaks to whichever engine is live
  React.useEffect(() => {
    if (mode === "scoy") { if (scoyRef.current) scoyRef.current.setParams(scoyParamsFrom(t)); }
    else if (mode === "pin") { if (pinRef.current) pinRef.current.setParams(pinParamsFrom(t)); }
    else { if (lineRef.current) lineRef.current.setParams(lineParamsFrom(t)); }
  }, [t.style, t.interaction, t.palette, t.theme, t.density, t.radius, t.strength,
      t.lineWeight, t.speed, t.ambient, t.showDots,
      t.scoyMode, t.spin, t.separation, t.depth, t.detail, t.showNodes,
      t.pinPalette, t.pinLogoSize, t.pinGutter, t.pinDensity, t.pinRadius,
      t.pinDepth, t.pinTrail, t.pinBoard, t.pinGlow, t.customColor, t.bgColor]);

  // keep interaction valid for the active line style
  React.useEffect(() => {
    if (mode !== "line") return;
    const allowed = INTERACTIONS[t.style] || ["repel"];
    if (!allowed.includes(t.interaction)) setTweak("interaction", allowed[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t.style]);

  const allowed = INTERACTIONS[t.style] || ["repel"];
  const darkChrome = isPin || t.theme === "dark";
  const onClass = darkChrome ? "on-dark" : "on-light";

  const capKicker = isPin ? "Scoy mark · pin board" : isScoy ? "Scoy mark · 3D" : "Interactive line art";
  const capTitle = isPin ? "Pin reveal" : isScoy ? SCOY_MODE_LABELS[t.scoyMode] : STYLE_LABELS[t.style];
  const capHint = isPin
    ? "A real pin-impression board tiled with the Scoy mark. Push your cursor across the metal field and the pins rise into the logo, then settle flush again."
    : isScoy ? SCOY_HINTS[t.scoyMode] : STYLE_HINTS[t.style];

  return (
    <React.Fragment>
      {!introDone && <ScoyIntro onDone={finishIntro} />}
      <canvas ref={canvasRef} className="art-canvas"></canvas>

      {/* corner caption */}
      <div className={"caption " + onClass}>
        <div className="cap-kicker">{capKicker}</div>
        <div className="cap-title">{capTitle}</div>
        <div className="cap-hint">{capHint}</div>
      </div>

      {/* quick style switcher (always visible, not the tweaks panel) */}
      <div className={"switcher " + onClass}>
        {Object.keys(STYLE_LABELS).map((k) => (
          <button
            key={k}
            className={"chip" + (t.style === k ? " active" : "")}
            onClick={() => setTweak("style", k)}
          >{STYLE_LABELS[k]}</button>
        ))}
      </div>

      <TweaksPanel>
        <TweakSection label="Style" />
        <TweakSelect label="Pattern" value={t.style}
          options={Object.keys(STYLE_LABELS).map((k) => ({ value: k, label: STYLE_LABELS[k] }))}
          onChange={(v) => setTweak("style", v)} />

        {isScoy ? (
          <React.Fragment>
            <TweakRadio label="Motion" value={t.scoyMode}
              options={Object.keys(SCOY_MODE_LABELS).map((k) => ({ value: k, label: SCOY_MODE_LABELS[k] }))}
              onChange={(v) => setTweak("scoyMode", v)} />

            <TweakSection label="Look" />
            <TweakRadio label="Palette" value={t.palette}
              options={[{ value: "mono", label: "Silver" }, { value: "cyan", label: "Cyan" }, { value: "scoy", label: "Scoy" }]}
              onChange={(v) => setTweak("palette", v)} />
            <TweakColor label="Custom color" value={t.customColor}
              onChange={(v) => setTweak({ customColor: v, palette: "custom" })} />
            <TweakColor label="Background" value={t.bgColor || (t.theme === "light" ? "#ffffff" : "#000000")}
              onChange={(v) => setTweak("bgColor", v)} />
            {t.bgColor ? (
              <TweakButton label="Reset background" secondary onClick={() => setTweak("bgColor", "")} />
            ) : null}
            <TweakRadio label="Canvas" value={t.theme}
              options={[{ value: "light", label: "Light" }, { value: "dark", label: "Dark" }]}
              onChange={(v) => setTweak("theme", v)} />
            <TweakSlider label="Line weight" value={t.lineWeight} min={0.5} max={3} step={0.1} unit="px"
              onChange={(v) => setTweak("lineWeight", v)} />
            <TweakToggle label="Show nodes" value={t.showNodes}
              onChange={(v) => setTweak("showNodes", v)} />

            <TweakSection label="Form" />
            <TweakSlider label="Spin" value={t.spin} min={0} max={1} step={0.05}
              onChange={(v) => setTweak("spin", v)} />
            <TweakSlider label="Separation" value={t.separation} min={0} max={1} step={0.05}
              onChange={(v) => setTweak("separation", v)} />
            <TweakSlider label="Depth" value={t.depth} min={4} max={60} step={1} unit="px"
              onChange={(v) => setTweak("depth", v)} />
            <TweakSlider label="Detail" value={t.detail} min={0} max={1} step={0.05}
              onChange={(v) => setTweak("detail", v)} />
            <TweakSection label="Ambient" />
            <TweakToggle label="Idle motion" value={t.ambient}
              onChange={(v) => setTweak("ambient", v)} />
          </React.Fragment>
        ) : isPin ? (
          <React.Fragment>
            <TweakSection label="Finish" />
            <TweakRadio label="Pins" value={t.pinPalette}
              options={[{ value: "gold", label: "Gold" }, { value: "steel", label: "Steel" }, { value: "platinum", label: "Platinum" }]}
              onChange={(v) => setTweak("pinPalette", v)} />
            <TweakColor label="Custom color" value={t.customColor}
              onChange={(v) => setTweak({ customColor: v, pinPalette: "custom" })} />
            <TweakColor label="Background" value={t.bgColor || (t.theme === "light" ? "#ffffff" : "#000000")}
              onChange={(v) => setTweak("bgColor", v)} />
            {t.bgColor ? (
              <TweakButton label="Reset background" secondary onClick={() => setTweak("bgColor", "")} />
            ) : null}
            <TweakToggle label="Metal field" value={t.pinBoard}
              onChange={(v) => setTweak("pinBoard", v)} />
            <TweakSlider label="Glow" value={t.pinGlow} min={0} max={1} step={0.05}
              onChange={(v) => setTweak("pinGlow", v)} />

            <TweakSection label="Tiling" />
            <TweakSlider label="Logo size" value={t.pinLogoSize} min={44} max={180} step={2} unit="px"
              onChange={(v) => setTweak("pinLogoSize", v)} />
            <TweakSlider label="Spacing" value={t.pinGutter} min={0} max={80} step={2} unit="px"
              onChange={(v) => setTweak("pinGutter", v)} />
            <TweakRadio label="Pin density" value={t.pinDensity}
              options={[{ value: "fine", label: "Fine" }, { value: "regular", label: "Regular" }, { value: "bold", label: "Bold" }]}
              onChange={(v) => setTweak("pinDensity", v)} />

            <TweakSection label="Touch" />
            <TweakSlider label="Reveal radius" value={t.pinRadius} min={50} max={320} step={5} unit="px"
              onChange={(v) => setTweak("pinRadius", v)} />
            <TweakSlider label="Pin depth" value={t.pinDepth} min={2} max={20} step={1} unit="px"
              onChange={(v) => setTweak("pinDepth", v)} />
            <TweakSlider label="Settle" value={t.pinTrail} min={0} max={1} step={0.05}
              onChange={(v) => setTweak("pinTrail", v)} />
          </React.Fragment>
        ) : (
          <React.Fragment>
            <TweakRadio label="Cursor" value={t.interaction}
              options={allowed.map((k) => ({ value: k, label: INTERACTION_LABELS[k] }))}
              onChange={(v) => setTweak("interaction", v)} />

            <TweakSection label="Look" />
            <TweakRadio label="Palette" value={t.palette}
              options={[{ value: "mono", label: "Silver" }, { value: "cyan", label: "Cyan" }, { value: "scoy", label: "Scoy" }]}
              onChange={(v) => setTweak("palette", v)} />
            <TweakColor label="Custom color" value={t.customColor}
              onChange={(v) => setTweak({ customColor: v, palette: "custom" })} />
            <TweakColor label="Background" value={t.bgColor || (t.theme === "light" ? "#ffffff" : "#000000")}
              onChange={(v) => setTweak("bgColor", v)} />
            {t.bgColor ? (
              <TweakButton label="Reset background" secondary onClick={() => setTweak("bgColor", "")} />
            ) : null}
            <TweakRadio label="Canvas" value={t.theme}
              options={[{ value: "light", label: "Light" }, { value: "dark", label: "Dark" }]}
              onChange={(v) => setTweak("theme", v)} />
            <TweakSlider label="Line weight" value={t.lineWeight} min={0.5} max={3} step={0.1} unit="px"
              onChange={(v) => setTweak("lineWeight", v)} />
            <TweakToggle label="Show nodes" value={t.showDots}
              onChange={(v) => setTweak("showDots", v)} />

            <TweakSection label="Feel" />
            <TweakSlider label="Density" value={t.density} min={0} max={1} step={0.05}
              onChange={(v) => setTweak("density", v)} />
            <TweakSlider label="Cursor radius" value={t.radius} min={60} max={360} step={5} unit="px"
              onChange={(v) => setTweak("radius", v)} />
            <TweakSlider label="Force" value={t.strength} min={0} max={2.5} step={0.1} unit="×"
              onChange={(v) => setTweak("strength", v)} />
            <TweakSection label="Ambient" />
            <TweakToggle label="Idle motion" value={t.ambient}
              onChange={(v) => setTweak("ambient", v)} />
            <TweakSlider label="Drift speed" value={t.speed} min={0} max={1} step={0.05}
              onChange={(v) => setTweak("speed", v)} />
          </React.Fragment>
        )}
      </TweaksPanel>
    </React.Fragment>
  );
}

export default App;
