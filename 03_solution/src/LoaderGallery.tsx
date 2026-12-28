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
    x: 28,
    y: 528,
    label: "A · GOOEY METAL",
    text: "SVG Gooey Filter · feGaussianBlur + feColorMatrix + feDiffuseLighting + Chrome Specular（±25% 安全边界，无缝液态金属高光）",
  },
  {
    id: "hs2",
    x: 626,
    y: 528,
    label: "B · R168 ARC",
    text: "Progress Ring · R=168 周长映射 stroke-dashoffset（50% 严格等于半圆周长 C/2）",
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
  const [t, setT] = useState<number>(0.0);
  const [progress, setProgress] = useState<number>(0);
  const [syncProgressWithTime, setSyncProgressWithTime] = useState<boolean>(true);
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
  const tRef = useRef<number>(t);
  tRef.current = t;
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
        const next = tRef.current + dt;
        const wrapped = next > DURATION_SEC ? next - DURATION_SEC : next;
        const clamped = Number(wrapped.toFixed(4));
        tRef.current = clamped;
        setT(clamped);
        if (syncProgressWithTime) {
          setProgress(Number(((clamped / DURATION_SEC) * 100).toFixed(2)));
        }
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

    const sky = ctx.createRadialGradient(STAGE_CX, STAGE_CY, 28, STAGE_CX, STAGE_CY, 480);
    sky.addColorStop(0, theme.skyMid);
    sky.addColorStop(0.58, theme.skyTop);
    sky.addColorStop(1, theme.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);

    // Subtle multi-ring architectural radial shimmer filling the dark stage
    const pulse = reducedMotion ? 0 : Math.sin(effectiveT * 1.4) * 6;
    const bloom = ctx.createRadialGradient(STAGE_CX, STAGE_CY, 14, STAGE_CX, STAGE_CY, 235 + pulse);
    bloom.addColorStop(0, `${theme.accentLight}24`);
    bloom.addColorStop(0.45, `${theme.accentMid}14`);
    bloom.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = bloom;
    ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
  }, [t, reducedMotion, theme]);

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
          <span className="brand-dot" style={{ backgroundColor: theme.accentMid }} />
          <span className="brand-title">KineticOrb</span>
          <span className="brand-sep">/</span>
          <span className="brand-tag">02631</span>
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
            {zenMode ? "Exit" : "Fullscreen"}
          </button>
        </div>
      </header>

      <main className="workspace">
        <section
          className="stage-card"
          data-testid="stage-card"
          style={{
            backgroundColor: presetObj.bg,
            backgroundImage: `radial-gradient(circle at 50% 48%, ${theme.skyMid} 0%, ${theme.skyTop} 62%, ${theme.skyBottom} 100%)`,
          }}
        >
          {zenMode && (
            <button
              type="button"
              className="zen-exit"
              onClick={() => setZenMode(false)}
            >
              Esc · Exit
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
                  <stop offset="0%" stopColor={theme.accentLight} stopOpacity={0.5} />
                  <stop offset="46%" stopColor={theme.accentMid} stopOpacity={0.18} />
                  <stop offset="100%" stopColor={theme.accent} stopOpacity={0} />
                </radialGradient>
                <linearGradient id="arc-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={theme.accentLight} />
                  <stop offset="55%" stopColor={theme.accentMid} />
                  <stop offset="100%" stopColor={theme.secondary} />
                </linearGradient>
                <filter id="arc-glow" x="-25%" y="-25%" width="150%" height="150%">
                  <feGaussianBlur stdDeviation="2.4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                {/* C-infinity smooth height-map specular lighting clipped strictly onto gooey liquid silhouette */}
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
                  <feGaussianBlur in="goo" stdDeviation="9.5" result="height" />
                  <feDiffuseLighting
                    in="height"
                    surfaceScale={8}
                    diffuseConstant={0.95}
                    lightingColor="#E7E5E4"
                    result="diff"
                  >
                    <fePointLight x={snap.cx - 95} y={snap.cy - 105} z={175} />
                  </feDiffuseLighting>
                  <feComposite in="blur" in2="goo" operator="atop" result="rawBody" />
                  <feComposite in="rawBody" in2="diff" operator="arithmetic" k1={1.45} k2={0.28} k3={0} k4={0} result="litBody" />
                  <feComposite in="litBody" in2="goo" operator="in" result="shadedBody" />
                  <feSpecularLighting
                    in="height"
                    surfaceScale={16}
                    specularConstant={2.6}
                    specularExponent={48}
                    lightingColor="#FFFFFF"
                    result="keySpec"
                  >
                    <fePointLight x={snap.cx - 95} y={snap.cy - 105} z={165} />
                  </feSpecularLighting>
                  <feSpecularLighting
                    in="height"
                    surfaceScale={12}
                    specularConstant={1.25}
                    specularExponent={22}
                    lightingColor={theme.accentLight}
                    result="rimSpec"
                  >
                    <fePointLight x={snap.cx + 115} y={snap.cy + 105} z={120} />
                  </feSpecularLighting>
                  <feComposite in="keySpec" in2="goo" operator="in" result="clippedKey" />
                  <feComposite in="rimSpec" in2="goo" operator="in" result="clippedRim" />
                  <feMerge>
                    <feMergeNode in="shadedBody" />
                    <feMergeNode in="clippedRim" />
                    <feMergeNode in="clippedKey" />
                  </feMerge>
                </filter>
              </defs>

              <g data-layer="field" visibility={layers.field ? "visible" : "hidden"}>
                <line x1={40} y1={snap.cy} x2={STAGE_WIDTH - 40} y2={snap.cy} stroke={theme.ink} strokeOpacity={0.055} strokeWidth={0.65} />
                <line x1={snap.cx} y1={28} x2={snap.cx} y2={STAGE_HEIGHT - 28} stroke={theme.ink} strokeOpacity={0.055} strokeWidth={0.65} />
                {snap.fieldRings.map((fr) => (
                  <circle
                    key={fr.r}
                    cx={snap.cx}
                    cy={snap.cy}
                    r={fr.r}
                    fill="none"
                    stroke={theme.ink}
                    strokeOpacity={fr.opacity}
                    strokeWidth={fr.width}
                    strokeDasharray={fr.dash}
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
                    strokeOpacity={0.22}
                    strokeWidth={0.95}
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
                      strokeWidth={tk.major ? 1.15 : 0.7}
                      strokeOpacity={tk.lit ? 0.78 : 0.16}
                    />
                    {tk.degLabel && (
                      <text
                        x={tk.lx}
                        y={tk.ly}
                        textAnchor="middle"
                        fill={theme.ink}
                        fillOpacity={tk.lit ? 0.74 : 0.36}
                        fontFamily="-apple-system, BlinkMacSystemFont, sans-serif"
                        fontSize="9.5"
                        letterSpacing="1"
                      >
                        {tk.degLabel}
                      </text>
                    )}
                  </g>
                ))}
              </g>

              <g data-layer="gooey-orbits" visibility={layers["gooey-orbits"] ? "visible" : "hidden"}>
                <circle cx={snap.cx} cy={snap.cy} r={snap.coronaRadius} fill="url(#core-corona)" />
                <g filter="url(#kinetic-gooey)">
                  <circle
                    data-core="true"
                    cx={snap.cx}
                    cy={snap.cy}
                    r={snap.coreRadius}
                    fill={theme.accent}
                  />
                  {snap.orbiters.map((orb) => (
                    <g key={orb.id}>
                      <path
                        d={orb.trailPath}
                        stroke={orb.fill}
                        strokeWidth={Number((orb.r * 0.9).toFixed(2))}
                        strokeLinecap="round"
                        fill="none"
                      />
                      <circle
                        data-orbiter-id={orb.id}
                        cx={orb.cx}
                        cy={orb.cy}
                        r={orb.r}
                        fill={orb.fill}
                      />
                    </g>
                  ))}
                </g>
                <circle
                  cx={snap.cx}
                  cy={snap.cy}
                  r={18}
                  fill={theme.skyTop}
                  fillOpacity={0.28}
                  stroke={theme.accentLight}
                  strokeOpacity={0.24}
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
                  strokeWidth={2.2}
                />
                <circle
                  data-testid="progress-ring"
                  data-progress-ring="true"
                  cx={snap.cx}
                  cy={snap.cy}
                  r={PROGRESS_RADIUS}
                  fill="none"
                  stroke="url(#arc-grad)"
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeDasharray={snap.dashArray}
                  strokeDashoffset={snap.dashOffset}
                  filter="url(#arc-glow)"
                  transform={`rotate(-90 ${snap.cx} ${snap.cy})`}
                />
                <circle cx={snap.tipX} cy={snap.tipY} r={3.6} fill="#FFFFFF" filter="url(#arc-glow)" />
                <text
                  data-testid="center-pct"
                  x={snap.cx}
                  y={snap.cy + 4}
                  textAnchor="middle"
                  fill="#F8FAFC"
                  fontFamily="-apple-system, BlinkMacSystemFont, sans-serif"
                  fontSize="12.5"
                  fontWeight="500"
                  letterSpacing="0.8"
                >
                  {`${progress.toFixed(0)}%`}
                </text>

                <text
                  x={28}
                  y={40}
                  fill={theme.ink}
                  fillOpacity={0.94}
                  fontFamily="Georgia, 'Times New Roman', serif"
                  fontStyle="italic"
                  fontSize="21"
                  letterSpacing="0.5"
                >
                  {presetObj.label}
                </text>
                <text
                  x={29}
                  y={58}
                  fill={theme.ink}
                  fillOpacity={0.44}
                  fontFamily="-apple-system, BlinkMacSystemFont, sans-serif"
                  fontSize="8.5"
                  letterSpacing="1.8"
                >
                  {presetObj.subtitle}
                </text>
                <g transform="translate(684, 34)">
                  {[0, 1, 2, 3].map((dotIdx) => (
                    <circle
                      key={dotIdx}
                      cx={dotIdx * 13}
                      cy={0}
                      r={2.4}
                      fill={dotIdx <= phaseIndex ? theme.accentLight : theme.ink}
                      fillOpacity={dotIdx <= phaseIndex ? 0.9 : 0.18}
                    />
                  ))}
                </g>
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
                    <rect x={hs.x - 8} y={hs.y - 11} width={116} height={22} fill="transparent" />
                    <line x1={hs.x - 4} y1={hs.y} x2={hs.x + 4} y2={hs.y} stroke={isActive ? theme.accentLight : theme.ink} strokeOpacity={isActive ? 0.9 : 0.34} strokeWidth={1} />
                    <line x1={hs.x} y1={hs.y - 4} x2={hs.x} y2={hs.y + 4} stroke={isActive ? theme.accentLight : theme.ink} strokeOpacity={isActive ? 0.9 : 0.34} strokeWidth={1} />
                    <text
                      x={hs.x + 10}
                      y={hs.y + 3}
                      fill={theme.ink}
                      fillOpacity={isActive ? 0.92 : 0.44}
                      fontFamily="-apple-system, BlinkMacSystemFont, sans-serif"
                      fontSize="8.5"
                      fontWeight={isActive ? "600" : "400"}
                      letterSpacing="1.4"
                    >
                      {hs.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="floating-transport">
            <button
              type="button"
              data-testid="play-btn"
              className="primary-pill"
              disabled={reducedMotion}
              onClick={() => setPlaying((p) => !p)}
            >
              {playing ? "Pause" : "Play"}
            </button>
            <button
              type="button"
              data-testid="reset-btn"
              className="text-btn"
              onClick={() => {
                setPlaying(false);
                setT(0.0);
                setProgress(0);
              }}
            >
              Reset
            </button>
            <div className="pill-sep" />
            <span className="time-readout">{`${t.toFixed(2)}s`}</span>
            <input
              data-testid="time-slider"
              className="hairline-slider"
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
            <div className="pill-sep" />
            <button
              type="button"
              data-testid="speed-btn"
              className="text-btn"
              onClick={() => setSpeed((s) => (s === 1 ? 2 : 1))}
            >
              {`${speed}x`}
            </button>
          </div>
        </section>

        <aside className="inspector-rail">
          <div className="rail-section">
            <span className="rail-lbl">Preset</span>
            <div className="grid-2col">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  data-testid={`preset-${p.id}`}
                  className={preset === p.id ? "rail-btn active" : "rail-btn"}
                  onClick={() => setPreset(p.id)}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rail-section">
            <div className="rail-row-between">
              <span className="rail-lbl">Material Finish</span>
              <div className="palette-swatches" aria-label="Material Finish">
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
          </div>

          <div className="rail-section">
            <div className="rail-row-between">
              <span className="rail-lbl">{`Arc Sweep · ${progress.toFixed(0)}%`}</span>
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
            <input
              data-testid="progress-slider"
              className="hairline-slider full-slider"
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
          </div>

          <div className="rail-section">
            <span className="rail-lbl">Keyframes</span>
            <div className="btn-grid seg-rail">
              {BOOKMARKS.map((bm) => (
                <button
                  key={bm.id}
                  type="button"
                  data-testid={bm.id}
                  className="seg-item"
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

          <div className="rail-section">
            <span className="rail-lbl">Layers</span>
            <div className="seg-rail">
              {LAYER_META.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  data-testid={`layer-${l.id}`}
                  className={layers[l.id] ? "seg-item active" : "seg-item"}
                  onClick={() => handleToggleLayer(l.id)}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rail-section">
            <div className="rail-row-between">
              <span className="rail-lbl">Seed</span>
              <button
                type="button"
                data-testid="reduced-btn"
                className={reducedMotion ? "mini-toggle active" : "mini-toggle"}
                onClick={handleToggleReduced}
              >
                {`Reduced: ${reducedMotion ? "ON" : "OFF"}`}
              </button>
            </div>
            <div className="seg-rail">
              {[203442, 108, 42].map((s) => (
                <button
                  key={s}
                  type="button"
                  data-testid={`seed-${s}`}
                  className={seed === s ? "seg-item active" : "seg-item"}
                  onClick={() => setSeed(s)}
                >
                  {`#${s}`}
                </button>
              ))}
            </div>
          </div>

          <div className="rail-section spec-section">
            <span className="rail-lbl">Active Spec</span>
            <p className="inspector-inline" data-testid="inspector-text">
              {hotspotText}
            </p>
            <div className="meta-footnote">{`C = ${PROGRESS_CIRCUMFERENCE} px`}</div>
          </div>
        </aside>
      </main>
    </div>
  );
};
