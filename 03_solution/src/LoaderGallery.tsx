import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  BOOKMARKS,
  DURATION_SEC,
  PALETTES,
  PRESETS,
  PROGRESS_CIRCUMFERENCE,
  PROGRESS_RADIUS,
  PaletteId,
  PresetId,
  STAGE_CX,
  STAGE_CY,
  STAGE_HEIGHT,
  STAGE_WIDTH,
  clampProgress,
  clampTime,
  resolvePalette,
  seededUnit,
} from "./MotionTimeline";
import {
  LayerKey,
  buildKineticOrbSnapshot,
  serializeKineticOrbSvg,
} from "./GooeyFilterSvg";

declare global {
  interface Window {
    __LOADER_DEBUG__?: {
      getState: () => {
        preset: PresetId;
        palette: PaletteId;
        t: number;
        progress: number;
        dashArray: number;
        dashOffset: number;
        seed: number;
        speed: number;
        playing: boolean;
        reducedMotion: boolean;
        layers: Record<LayerKey, boolean>;
        filterBounds: { x: string; y: string; width: string; height: string };
      };
      seekMs: (ms: number) => void;
      setProgress: (pct: number) => void;
    };
  }
}

const LAYER_META: Array<{ id: LayerKey; label: string }> = [
  { id: "field", label: "Field" },
  { id: "gooey-orbits", label: "Ferrofluid" },
  { id: "progress-hud", label: "Dial" },
];

const HOTSPOTS = [
  {
    id: "hs1",
    x: 56,
    y: 652,
    label: "GOOEY",
    text: "SVG Gooey Filter · feGaussianBlur + feColorMatrix（±25% 安全边界，实时捕捉卫星液桥融合）",
  },
  {
    id: "hs2",
    x: 1054,
    y: 652,
    label: "ARC",
    text: "Progress Ring · R=168 精确周长映射 stroke-dashoffset（50% 严格等于半圆周长 C/2）",
  },
] as const;

export const LoaderGallery: React.FC = () => {
  const initialReduced =
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false;
  const [preset, setPreset] = useState<PresetId>("atomic-fusion");
  const [palette, setPalette] = useState<PaletteId>("eclipse");
  const [seed, setSeed] = useState<number>(203442);
  const [t, setT] = useState<number>(2.0);
  const [progress, setProgress] = useState<number>(50);
  const [syncProgressWithTime, setSyncProgressWithTime] = useState<boolean>(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(initialReduced);
  const [playing, setPlaying] = useState<boolean>(!initialReduced);
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [zenMode, setZenMode] = useState<boolean>(false);
  const [layers, setLayers] = useState<Record<LayerKey, boolean>>({
    field: true,
    "gooey-orbits": true,
    "progress-hud": true,
  });
  const [activeHotspot, setActiveHotspot] = useState<string>(HOTSPOTS[0].id);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const presetObj = useMemo(() => PRESETS.find((p) => p.id === preset) ?? PRESETS[0], [preset]);
  const theme = useMemo(() => resolvePalette(preset, palette), [preset, palette]);
  const snap = useMemo(
    () => buildKineticOrbSnapshot(preset, t, progress, seed, reducedMotion, palette),
    [preset, t, progress, seed, reducedMotion, palette],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && zenMode) setZenMode(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zenMode]);

  useEffect(() => {
    if (!playing || reducedMotion) return;
    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)) * speed;
      last = now;
      if (dt > 0) {
        setT((prev) => {
          const next = prev + dt;
          const wrapped = next > DURATION_SEC ? next - DURATION_SEC : next;
          const clamped = Number(wrapped.toFixed(4));
          if (syncProgressWithTime) {
            setProgress(Number(((clamped / DURATION_SEC) * 100).toFixed(2)));
          }
          return clamped;
        });
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [playing, speed, reducedMotion, syncProgressWithTime]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const effectiveT = reducedMotion ? 0 : t;

    // 1. Clean deep optical studio backdrop vignette (no visual noise)
    const sky = ctx.createRadialGradient(STAGE_CX, STAGE_CY, 40, STAGE_CX, STAGE_CY, 680);
    sky.addColorStop(0, theme.skyMid);
    sky.addColorStop(0.55, theme.skyTop);
    sky.addColorStop(1, theme.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);

    // 2. Soft caustic ambient well centered behind the ferrofluid sphere
    const pulseShift = reducedMotion ? 0 : Math.sin(effectiveT * 1.6) * 8;
    const bloom = ctx.createRadialGradient(STAGE_CX, STAGE_CY, 18, STAGE_CX, STAGE_CY, 320 + pulseShift);
    bloom.addColorStop(0, `${theme.accentLight}2E`);
    bloom.addColorStop(0.32, `${theme.accent}1A`);
    bloom.addColorStop(0.68, `${theme.secondary}0E`);
    bloom.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = bloom;
    ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);

    // 3. Curated peripheral dust motes outside the main containment reticle (r > 290)
    for (let i = 0; i < 36; i += 1) {
      const a = seededUnit(seed + 7, i) * Math.PI * 2 + (reducedMotion ? 0 : effectiveT * 0.04 * (i % 2 === 0 ? 1 : -1));
      const dist = 295 + seededUnit(seed + 19, i) * 280;
      const px = STAGE_CX + Math.cos(a) * dist * 1.15;
      const py = STAGE_CY + Math.sin(a) * dist * 0.72;
      if (px < 16 || px > STAGE_WIDTH - 16 || py < 16 || py > STAGE_HEIGHT - 16) continue;
      ctx.beginPath();
      ctx.arc(px, py, i % 4 === 0 ? 1.4 : 0.9, 0, Math.PI * 2);
      ctx.fillStyle = i % 3 === 0 ? theme.accentLight : theme.secondary;
      ctx.globalAlpha = 0.14 + seededUnit(seed + 31, i) * 0.24;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }, [t, seed, reducedMotion, theme]);

  useEffect(() => {
    window.__LOADER_DEBUG__ = {
      getState: () => ({
        preset,
        palette,
        t,
        progress,
        dashArray: PROGRESS_CIRCUMFERENCE,
        dashOffset: snap.dashOffset,
        seed,
        speed,
        playing,
        reducedMotion,
        layers,
        filterBounds: { x: "-25%", y: "-25%", width: "150%", height: "150%" },
      }),
      seekMs: (ms: number) => {
        setPlaying(false);
        const nextT = clampTime(ms / 1000);
        setT(nextT);
        if (syncProgressWithTime) {
          setProgress(Number(((nextT / DURATION_SEC) * 100).toFixed(2)));
        }
      },
      setProgress: (pct: number) => {
        setProgress(clampProgress(pct));
      },
    };
  }, [preset, palette, t, progress, snap.dashOffset, seed, speed, playing, reducedMotion, layers, syncProgressWithTime]);

  const activeLayerCount = Object.values(layers).filter(Boolean).length;
  const hotspotText = HOTSPOTS.find((h) => h.id === activeHotspot)?.text ?? HOTSPOTS[0].text;
  const phaseIndex = t < 1.6 ? 0 : t < 4.0 ? 1 : t < 6.4 ? 2 : 3;

  const handleToggleLayer = (key: LayerKey) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleToggleReduced = () => {
    setReducedMotion((prev) => {
      const next = !prev;
      if (next) setPlaying(false);
      return next;
    });
  };

  const handleExportSvg = () => {
    const xml = serializeKineticOrbSvg(preset, t, progress, seed, reducedMotion, layers, palette);
    const blob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kineticorb-11642-${preset}.svg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className={zenMode ? "app-shell zen-mode" : "app-shell"}>
      <header className="hdr" data-testid="hdr">
        <div className="hdr-brand">
          <span className="brand-dot" style={{ backgroundColor: theme.accent }} />
          <span className="brand-title">KineticOrb</span>
          <span className="brand-tag">FERROFLUID LAB</span>
        </div>

        <div className="hdr-hud">
          <span data-testid="hud-time">{`t=${t.toFixed(1)}s / ${DURATION_SEC.toFixed(1)}s`}</span>
          <span data-testid="hud-progress">{`Progress: ${progress.toFixed(0)}%`}</span>
          <span data-testid="hud-layers">{`Layers: ${activeLayerCount} / 3`}</span>
          <span data-testid="hud-phase">{`Phase: ${presetObj.phaseLabel(t)}`}</span>
        </div>

        <div className="hdr-actions">
          <button
            type="button"
            data-testid="export-svg-btn"
            className="ghost-btn"
            onClick={handleExportSvg}
          >
            Export SVG
          </button>
          <button
            type="button"
            data-testid="fullscreen-btn"
            className="ghost-btn"
            onClick={() => setZenMode((z) => !z)}
          >
            {zenMode ? "Exit Zen" : "Zen View"}
          </button>
        </div>
      </header>

      <main className="studio-main">
        <section
          className="stage-card"
          data-testid="stage-card"
          style={{
            backgroundColor: presetObj.bg,
            backgroundImage: `radial-gradient(circle at 50% 49%, ${theme.skyMid} 0%, ${theme.skyTop} 68%, ${theme.skyBottom} 100%)`,
          }}
        >
          {zenMode && (
            <button
              type="button"
              className="zen-exit"
              onClick={() => setZenMode(false)}
            >
              Esc · Exit Zen View
            </button>
          )}
          <div className="stage-wrap">
            <canvas
              ref={canvasRef}
              width={STAGE_WIDTH}
              height={STAGE_HEIGHT}
              className="backdrop-canvas"
              aria-hidden="true"
            />
            <svg
              data-testid="main-svg"
              viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}
              preserveAspectRatio="xMidYMid meet"
              className="main-svg"
              role="img"
              aria-label="KineticOrb SVG Gooey Atomic Loader"
            >
              <defs>
                <radialGradient id="core-corona" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor={theme.accentLight} stopOpacity={0.78} />
                  <stop offset="38%" stopColor={theme.accent} stopOpacity={0.28} />
                  <stop offset="100%" stopColor={theme.accent} stopOpacity={0} />
                </radialGradient>
                <radialGradient id="core-glass" cx="38%" cy="34%" r="65%">
                  <stop offset="0%" stopColor={theme.skyMid} stopOpacity={0.94} />
                  <stop offset="100%" stopColor={theme.skyBottom} stopOpacity={0.96} />
                </radialGradient>
                <linearGradient id="arc-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={theme.secondary} />
                  <stop offset="55%" stopColor={theme.accent} />
                  <stop offset="100%" stopColor={theme.accentLight} />
                </linearGradient>
                <filter id="arc-glow" x="-25%" y="-25%" width="150%" height="150%">
                  <feGaussianBlur stdDeviation="3.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                <filter
                  id="kinetic-gooey"
                  data-testid="gooey-filter"
                  x="-25%"
                  y="-25%"
                  width="150%"
                  height="150%"
                >
                  <feGaussianBlur in="SourceGraphic" stdDeviation={snap.blurStdDev} result="blur" />
                  <feColorMatrix
                    in="blur"
                    mode="matrix"
                    values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9"
                    result="goo"
                  />
                  <feComposite in="SourceGraphic" in2="goo" operator="atop" />
                </filter>
              </defs>

              <g data-layer="field" visibility={layers.field ? "visible" : "hidden"}>
                <line x1={180} y1={snap.cy} x2={STAGE_WIDTH - 180} y2={snap.cy} stroke={theme.ink} strokeOpacity={0.08} strokeWidth={0.7} />
                <line x1={snap.cx} y1={60} x2={snap.cx} y2={STAGE_HEIGHT - 60} stroke={theme.ink} strokeOpacity={0.08} strokeWidth={0.7} />
                {snap.fieldRings.map((fr) => (
                  <circle
                    key={fr.r}
                    cx={snap.cx}
                    cy={snap.cy}
                    r={fr.r}
                    fill="none"
                    stroke={theme.secondary}
                    strokeOpacity={fr.opacity}
                    strokeWidth={fr.width}
                    strokeDasharray={fr.dash}
                  />
                ))}
                {snap.orbitTracks.map((tr, idx) => (
                  <ellipse
                    key={`tr-plane-${idx}`}
                    cx={snap.cx}
                    cy={snap.cy}
                    rx={tr.rx}
                    ry={tr.ry}
                    transform={`rotate(${tr.rotDeg} ${snap.cx} ${snap.cy})`}
                    fill="none"
                    stroke={tr.color}
                    strokeOpacity={tr.opacity}
                    strokeWidth={0.9}
                    strokeDasharray="4 6"
                  />
                ))}
                {snap.outerBrackets.map((ob, idx) => (
                  <circle
                    key={idx}
                    cx={snap.cx}
                    cy={snap.cy}
                    r={ob.r}
                    fill="none"
                    stroke={ob.color}
                    strokeOpacity={0.28}
                    strokeWidth={1.2}
                    strokeDasharray={ob.dash}
                    transform={`rotate(${ob.rotDeg} ${snap.cx} ${snap.cy})`}
                  />
                ))}
                {snap.ticks.map((tk, idx) => (
                  <g key={idx}>
                    <line
                      x1={tk.x1}
                      y1={tk.y1}
                      x2={tk.x2}
                      y2={tk.y2}
                      stroke={tk.lit ? theme.accentLight : theme.ink}
                      strokeWidth={tk.major ? 1.45 : 0.8}
                      strokeOpacity={tk.lit ? 0.9 : 0.24}
                    />
                    {tk.degLabel && (
                      <text
                        x={tk.lx}
                        y={tk.ly}
                        textAnchor="middle"
                        fill={tk.lit ? theme.accentLight : theme.ink}
                        fillOpacity={tk.lit ? 0.88 : 0.42}
                        fontFamily="monospace"
                        fontSize="9"
                      >
                        {tk.degLabel}
                      </text>
                    )}
                  </g>
                ))}
              </g>

              <g data-layer="gooey-orbits" visibility={layers["gooey-orbits"] ? "visible" : "hidden"}>
                <circle cx={snap.cx} cy={snap.cy} r={snap.coronaRadius} fill="url(#core-corona)" />
                {snap.orbiters.map((orb) => (
                  <path
                    key={`tr-${orb.id}`}
                    d={orb.trailPath}
                    fill="none"
                    stroke={orb.fill}
                    strokeWidth={3.2}
                    strokeOpacity={0.34}
                    strokeLinecap="round"
                  />
                ))}
                <g filter="url(#kinetic-gooey)">
                  <circle
                    data-core="true"
                    cx={snap.cx}
                    cy={snap.cy}
                    r={snap.coreRadius}
                    fill={theme.accent}
                  />
                  {snap.orbiters.map((orb) => (
                    <circle
                      key={orb.id}
                      data-orbiter-id={orb.id}
                      cx={orb.cx}
                      cy={orb.cy}
                      r={orb.r}
                      fill={orb.fill}
                    />
                  ))}
                </g>
                {/* Optical sapphire lens hub separating percent telemetry cleanly from gooey plasma */}
                <circle
                  cx={snap.cx}
                  cy={snap.cy}
                  r={31}
                  fill="url(#core-glass)"
                  stroke={theme.accentLight}
                  strokeOpacity={0.55}
                  strokeWidth={1.1}
                />
                <circle
                  cx={snap.cx}
                  cy={snap.cy}
                  r={26}
                  fill="none"
                  stroke={theme.secondary}
                  strokeOpacity={0.28}
                  strokeWidth={0.75}
                />
              </g>

              <g data-layer="progress-hud" visibility={layers["progress-hud"] ? "visible" : "hidden"}>
                <circle
                  cx={snap.cx}
                  cy={snap.cy}
                  r={PROGRESS_RADIUS}
                  fill="none"
                  stroke={theme.ink}
                  strokeOpacity={0.14}
                  strokeWidth={4.5}
                />
                <circle
                  data-testid="progress-ring"
                  data-progress-ring="true"
                  cx={snap.cx}
                  cy={snap.cy}
                  r={PROGRESS_RADIUS}
                  fill="none"
                  stroke="url(#arc-grad)"
                  strokeWidth={4.5}
                  strokeLinecap="round"
                  strokeDasharray={snap.dashArray}
                  strokeDashoffset={snap.dashOffset}
                  filter="url(#arc-glow)"
                  transform={`rotate(-90 ${snap.cx} ${snap.cy})`}
                />
                <circle cx={snap.tipX} cy={snap.tipY} r={5} fill={theme.accentLight} filter="url(#arc-glow)" />
                <text
                  data-testid="center-pct"
                  x={snap.cx}
                  y={snap.cy + 4}
                  textAnchor="middle"
                  fill="#F8FAFC"
                  fontFamily="monospace"
                  fontSize="14"
                  fontWeight="700"
                  letterSpacing="0.8"
                >
                  {`${progress.toFixed(0)}%`}
                </text>

                {/* Restrained museum-grade corner title & instrumentation telemetry */}
                <text
                  x={52}
                  y={64}
                  fill={theme.ink}
                  fillOpacity={0.9}
                  fontFamily="Georgia, 'Times New Roman', serif"
                  fontStyle="italic"
                  fontSize="26"
                  letterSpacing="1.2"
                >
                  {presetObj.label}
                </text>
                <text
                  x={54}
                  y={85}
                  fill={theme.ink}
                  fillOpacity={0.55}
                  fontFamily="monospace"
                  fontSize="9.5"
                  letterSpacing="2.2"
                >
                  {presetObj.subtitle}
                </text>
                <g transform="translate(1092, 58)">
                  {[0, 1, 2, 3].map((dotIdx) => (
                    <circle
                      key={dotIdx}
                      cx={dotIdx * 16}
                      cy={0}
                      r={3.2}
                      fill={dotIdx <= phaseIndex ? theme.accentLight : theme.ink}
                      fillOpacity={dotIdx <= phaseIndex ? 0.94 : 0.22}
                    />
                  ))}
                </g>
                <text
                  x={600}
                  y={696}
                  textAnchor="middle"
                  fill={theme.ink}
                  fillOpacity={0.52}
                  fontFamily="monospace"
                  fontSize="9.5"
                  letterSpacing="2"
                >
                  {`SEED ${seed}  ·  C = ${PROGRESS_CIRCUMFERENCE} PX  ·  PHASE ${String(phaseIndex + 1).padStart(2, "0")}/04`}
                </text>
              </g>

              {HOTSPOTS.map((hs) => {
                const isActive = activeHotspot === hs.id;
                return (
                  <g
                    key={hs.id}
                    data-testid={hs.id}
                    className="hotspot-dot"
                    style={{ cursor: "pointer" }}
                    onClick={() => setActiveHotspot(hs.id)}
                  >
                    <rect
                      x={hs.x - 16}
                      y={hs.y - 14}
                      width={96}
                      height={28}
                      rx={14}
                      fill={isActive ? theme.skyMid : "transparent"}
                      fillOpacity={isActive ? 0.72 : 0}
                      stroke={isActive ? theme.accentLight : theme.ink}
                      strokeOpacity={isActive ? 0.55 : 0.2}
                      strokeWidth={0.9}
                    />
                    <circle
                      cx={hs.x}
                      cy={hs.y}
                      r={4}
                      fill={isActive ? theme.accent : theme.secondary}
                    />
                    <text
                      x={hs.x + 14}
                      y={hs.y + 3.5}
                      fill={theme.ink}
                      fillOpacity={isActive ? 0.96 : 0.62}
                      fontFamily="monospace"
                      fontSize="9.5"
                      fontWeight={isActive ? "700" : "500"}
                      letterSpacing="1.6"
                    >
                      {hs.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </section>

        <footer className="studio-dock">
          <div className="dock-row transport-row">
            <div className="dock-cluster">
              <button
                type="button"
                data-testid="play-btn"
                className="play-circle"
                disabled={reducedMotion}
                onClick={() => setPlaying((p) => !p)}
              >
                {playing ? "Pause" : "Play"}
              </button>
              <button
                type="button"
                data-testid="reset-btn"
                className="tool-btn"
                onClick={() => {
                  setPlaying(false);
                  setT(0.0);
                  setProgress(0);
                }}
              >
                Reset
              </button>
              <button
                type="button"
                data-testid="speed-btn"
                className="tool-btn"
                onClick={() => setSpeed((s) => (s === 1 ? 2 : 1))}
              >
                {`Speed: ${speed}x`}
              </button>
              <button
                type="button"
                data-testid="reduced-btn"
                className={reducedMotion ? "tool-btn active" : "tool-btn"}
                onClick={handleToggleReduced}
              >
                {`Reduced: ${reducedMotion ? "ON" : "OFF"}`}
              </button>
            </div>

            <div className="timeline-track">
              <span className="time-readout">{`${t.toFixed(2)}s`}</span>
              <input
                data-testid="time-slider"
                className="scrubber"
                type="range"
                min={0}
                max={DURATION_SEC}
                step={0.1}
                value={t}
                onChange={(e) => {
                  setPlaying(false);
                  const nextT = clampTime(Number(e.target.value));
                  setT(nextT);
                  if (syncProgressWithTime) {
                    setProgress(Number(((nextT / DURATION_SEC) * 100).toFixed(2)));
                  }
                }}
              />
              <span className="time-readout">{`${DURATION_SEC.toFixed(1)}s`}</span>
            </div>

            <div className="dock-cluster">
              <label className="arc-slider-wrap">
                <span>{`Arc ${progress.toFixed(0)}%`}</span>
                <input
                  data-testid="progress-slider"
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={progress}
                  onChange={(e) => {
                    setSyncProgressWithTime(false);
                    setProgress(clampProgress(Number(e.target.value)));
                  }}
                />
              </label>
              <label className="check-lbl">
                <input
                  data-testid="sync-progress-toggle"
                  type="checkbox"
                  checked={syncProgressWithTime}
                  onChange={(e) => setSyncProgressWithTime(e.target.checked)}
                />
                <span>Sync</span>
              </label>
            </div>
          </div>

          <div className="dock-row controls-row">
            <div className="control-group">
              <span className="group-lbl">Preset</span>
              <div className="preset-tabs">
                {PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    data-testid={`preset-${p.id}`}
                    className={preset === p.id ? "seg-tab active" : "seg-tab"}
                    onClick={() => setPreset(p.id)}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="control-group">
              <span className="group-lbl">Theme</span>
              <div className="palette-swatches" aria-label="Theme Palette">
                {PALETTES.map((pal) => (
                  <button
                    key={pal.id}
                    type="button"
                    title={pal.label}
                    className={palette === pal.id ? "swatch active" : "swatch"}
                    style={{ backgroundColor: pal.swatch }}
                    onClick={() => setPalette(pal.id)}
                  />
                ))}
              </div>
            </div>

            <div className="control-group">
              <span className="group-lbl">Marks</span>
              <div className="btn-grid">
                {BOOKMARKS.map((bm) => (
                  <button
                    key={bm.id}
                    type="button"
                    data-testid={bm.id}
                    className="mini-chip"
                    onClick={() => {
                      setPlaying(false);
                      setT(bm.t);
                      setProgress(bm.progress);
                    }}
                  >
                    {bm.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="control-group">
              <span className="group-lbl">Layers</span>
              <div className="dock-cluster">
                {LAYER_META.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    data-testid={`layer-${l.id}`}
                    className={layers[l.id] ? "dot-toggle active" : "dot-toggle"}
                    onClick={() => handleToggleLayer(l.id)}
                  >
                    <span className="dot" />
                    {l.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="control-group">
              <span className="group-lbl">Seed</span>
              <div className="dock-cluster">
                {[203442, 108, 42].map((s) => (
                  <button
                    key={s}
                    type="button"
                    data-testid={`seed-${s}`}
                    className={seed === s ? "mini-chip active" : "mini-chip"}
                    onClick={() => setSeed(s)}
                  >
                    {`#${s}`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="dock-row inspector-row">
            <span className="spec-badge">SPEC</span>
            <span className="inspector-inline" data-testid="inspector-text">
              {hotspotText}
            </span>
          </div>
        </footer>
      </main>
    </div>
  );
};
