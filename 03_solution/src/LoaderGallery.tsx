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
  { id: "field", label: "Astrolabe" },
  { id: "gooey-orbits", label: "Ferrofluid" },
  { id: "progress-hud", label: "Dial" },
];

const HOTSPOTS = [
  {
    id: "hs1",
    x: 56,
    y: 636,
    label: "GOOEY",
    text: "SVG Gooey Filter · feGaussianBlur + feColorMatrix（±25% 安全区域防 SwiftShader 截断）",
  },
  {
    id: "hs2",
    x: 1076,
    y: 636,
    label: "ARC",
    text: "Progress Ring · R=168 周长映射 stroke-dashoffset（50% 严格等于半圆周长）",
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
    const prog = effectiveT / DURATION_SEC;

    // 1. Deep multi-stop atmospheric sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, STAGE_HEIGHT);
    sky.addColorStop(0, theme.skyTop);
    sky.addColorStop(0.55, theme.skyMid);
    sky.addColorStop(1, theme.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);

    // 2. Solar core radial flare bloom + subtle horizon halo
    const bloom = ctx.createRadialGradient(STAGE_CX, STAGE_CY + 30, 12, STAGE_CX, STAGE_CY + 30, 560);
    bloom.addColorStop(0, `${theme.accentLight}44`);
    bloom.addColorStop(0.28, `${theme.accent}24`);
    bloom.addColorStop(0.62, `${theme.secondary}14`);
    bloom.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = bloom;
    ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);

    // 3. Atmospheric upper wind / cirrus light streaks (Codex-style velocity planes)
    for (let i = 0; i < 64; i += 1) {
      const u1 = seededUnit(seed + 11, i);
      const u2 = seededUnit(seed + 37, i);
      const sx = u1 * STAGE_WIDTH + Math.sin(effectiveT * 0.4 + i) * 32;
      const sy = 42 + u2 * 390;
      const sw = 36 + u1 * 180;
      const streak = ctx.createLinearGradient(sx - sw, 0, sx + sw, 0);
      streak.addColorStop(0, "rgba(255,255,255,0)");
      streak.addColorStop(0.5, `${theme.ink}22`);
      streak.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = streak;
      ctx.fillRect(sx - sw, sy, sw * 2, 1.1);
    }

    // 4. 7-layer atmospheric mountain silhouette horizon ridges at bottom
    for (let k = 0; k < 7; k += 1) {
      const base = 472 + k * 34;
      const ridge = ctx.createLinearGradient(0, base - 95, 0, STAGE_HEIGHT);
      ridge.addColorStop(0, theme.horizonFill);
      ridge.addColorStop(1, theme.skyTop);
      ctx.fillStyle = ridge;
      ctx.globalAlpha = 0.24 + k * 0.085;
      ctx.beginPath();
      ctx.moveTo(0, STAGE_HEIGHT);
      for (let x = 0; x <= STAGE_WIDTH; x += 12) {
        const dx = x - STAGE_CX;
        const v = dx + prog * 48 * (1 + k * 0.28);
        const h =
          22 * Math.sin(v * 0.011 + k * 2.4) +
          9 * Math.cos(v * 0.028 + k) +
          3 * Math.cos(v * 0.075 + k * 4.1);
        const valleyDip = Math.cos(dx * 0.0045) * (k < 2 ? 32 : 12);
        const y = base + h - Math.abs(dx) * (0.075 + 0.025 * Math.sin(k)) - valleyDip;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(STAGE_WIDTH, STAGE_HEIGHT);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 5. Dense cosmic dust & micro starfield
    for (let i = 0; i < 420; i += 1) {
      const px = seededUnit(seed + 5, i * 2) * STAGE_WIDTH;
      const py = seededUnit(seed + 9, i * 2 + 1) * STAGE_HEIGHT;
      const alpha = 0.14 + seededUnit(seed, i) * 0.45;
      ctx.fillStyle = i % 3 === 0 ? theme.accentLight : theme.ink;
      ctx.globalAlpha = alpha;
      ctx.fillRect(px, py, i % 9 === 0 ? 1.8 : 1.1, i % 9 === 0 ? 1.8 : 1.1);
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
          <span className="brand-tag">CANVAS STUDIO</span>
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
            导出 SVG
          </button>
          <button
            type="button"
            data-testid="fullscreen-btn"
            className="ghost-btn"
            onClick={() => setZenMode((z) => !z)}
          >
            {zenMode ? "退出全屏" : "全屏"}
          </button>
        </div>
      </header>

      <main className="studio-main">
        <section
          className="stage-card"
          data-testid="stage-card"
          style={{
            backgroundColor: presetObj.bg,
            backgroundImage: `linear-gradient(180deg, ${theme.skyTop} 0%, ${theme.skyMid} 55%, ${theme.skyBottom} 100%)`,
          }}
        >
          {zenMode && (
            <button
              type="button"
              className="zen-exit"
              onClick={() => setZenMode(false)}
            >
              Esc · 返回工作台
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
                  <stop offset="0%" stopColor={theme.accentLight} stopOpacity={0.92} />
                  <stop offset="32%" stopColor={theme.accent} stopOpacity={0.38} />
                  <stop offset="100%" stopColor={theme.accent} stopOpacity={0} />
                </radialGradient>
                <linearGradient id="arc-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={theme.secondary} />
                  <stop offset="55%" stopColor={theme.accent} />
                  <stop offset="100%" stopColor={theme.accentLight} />
                </linearGradient>
                <filter id="arc-glow" x="-25%" y="-25%" width="150%" height="150%">
                  <feGaussianBlur stdDeviation="4.5" result="blur" />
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
                <line x1={0} y1={snap.cy} x2={STAGE_WIDTH} y2={snap.cy} stroke={theme.ink} strokeOpacity={0.1} strokeWidth={0.6} />
                <line x1={snap.cx} y1={0} x2={snap.cx} y2={STAGE_HEIGHT} stroke={theme.ink} strokeOpacity={0.1} strokeWidth={0.6} />
                {snap.fieldRings.map((fr) => (
                  <circle
                    key={fr.r}
                    cx={snap.cx}
                    cy={snap.cy}
                    r={fr.r}
                    fill="none"
                    stroke={theme.secondary}
                    strokeOpacity={fr.opacity}
                    strokeWidth={0.85}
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
                    strokeOpacity={0.32}
                    strokeWidth={1.4}
                    strokeDasharray={ob.dash}
                    transform={`rotate(${ob.rotDeg} ${snap.cx} ${snap.cy})`}
                  />
                ))}
                {snap.coronaRays.map((ray, idx) => (
                  <line
                    key={`cr-${idx}`}
                    x1={ray.x1}
                    y1={ray.y1}
                    x2={ray.x2}
                    y2={ray.y2}
                    stroke={ray.color}
                    strokeOpacity={ray.opacity}
                    strokeWidth={0.65}
                  />
                ))}
                {snap.moireRibbons.map((rib, idx) => (
                  <path
                    key={`mr-${idx}`}
                    d={rib.d}
                    fill="none"
                    stroke={rib.color}
                    strokeOpacity={rib.opacity}
                    strokeWidth={rib.width}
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
                      strokeWidth={tk.major ? 1.4 : 0.8}
                      strokeOpacity={tk.lit ? 0.88 : 0.25}
                    />
                    {tk.degLabel && (
                      <text
                        x={tk.lx}
                        y={tk.ly}
                        textAnchor="middle"
                        fill={tk.lit ? theme.accentLight : theme.ink}
                        fillOpacity={tk.lit ? 0.9 : 0.45}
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
                    strokeWidth={2.4}
                    strokeOpacity={0.48}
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
                <circle
                  cx={snap.cx}
                  cy={snap.cy}
                  r={Math.max(19, snap.coreRadius * 0.6)}
                  fill={theme.skyTop}
                  fillOpacity={0.78}
                  stroke={theme.accentLight}
                  strokeOpacity={0.65}
                  strokeWidth={1.1}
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
                  strokeWidth={5.5}
                />
                <circle
                  data-testid="progress-ring"
                  data-progress-ring="true"
                  cx={snap.cx}
                  cy={snap.cy}
                  r={PROGRESS_RADIUS}
                  fill="none"
                  stroke="url(#arc-grad)"
                  strokeWidth={5.5}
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
                  y={snap.cy + 5}
                  textAnchor="middle"
                  fill="#F8FAFC"
                  fontFamily="monospace"
                  fontSize="14.5"
                  fontWeight="600"
                  letterSpacing="1"
                >
                  {`${progress.toFixed(0)}%`}
                </text>

                {/* Codex-style whisper-quiet editorial artwork legends */}
                <text
                  x={56}
                  y={74}
                  fill={theme.ink}
                  fillOpacity={0.86}
                  fontFamily="Georgia, 'Times New Roman', serif"
                  fontStyle="italic"
                  fontSize="30"
                  letterSpacing="2"
                >
                  Corona Orb
                </text>
                <text
                  x={58}
                  y={98}
                  fill={theme.ink}
                  fillOpacity={0.58}
                  fontFamily="monospace"
                  fontSize="10.5"
                  letterSpacing="2.4"
                >
                  {presetObj.subtitle}
                </text>
                <g transform="translate(1078, 68)">
                  {[0, 1, 2, 3].map((dotIdx) => (
                    <circle
                      key={dotIdx}
                      cx={dotIdx * 16}
                      cy={0}
                      r={3}
                      fill={dotIdx <= phaseIndex ? theme.accentLight : theme.ink}
                      fillOpacity={dotIdx <= phaseIndex ? 0.92 : 0.25}
                    />
                  ))}
                </g>
                <text
                  x={56}
                  y={692}
                  fill={theme.ink}
                  fillOpacity={0.56}
                  fontFamily="monospace"
                  fontSize="10"
                  letterSpacing="2.2"
                >
                  {`SEED ${seed}   ·   C = ${PROGRESS_CIRCUMFERENCE} PX`}
                </text>
                <text
                  x={1144}
                  y={692}
                  textAnchor="end"
                  fill={theme.ink}
                  fillOpacity={0.56}
                  fontFamily="monospace"
                  fontSize="10"
                  letterSpacing="2.2"
                >
                  {`PHASE ${String(phaseIndex + 1).padStart(2, "0")}  /  04`}
                </text>
              </g>

              {HOTSPOTS.map((hs) => (
                <g
                  key={hs.id}
                  data-testid={hs.id}
                  className="hotspot-dot"
                  style={{ cursor: "pointer" }}
                  onClick={() => setActiveHotspot(hs.id)}
                >
                  <rect
                    x={hs.x - 14}
                    y={hs.y - 14}
                    width={96}
                    height={28}
                    rx={14}
                    fill="transparent"
                  />
                  <circle
                    cx={hs.x}
                    cy={hs.y}
                    r={10}
                    fill="none"
                    stroke={activeHotspot === hs.id ? theme.accentLight : theme.ink}
                    strokeOpacity={activeHotspot === hs.id ? 0.9 : 0.35}
                    strokeWidth={1}
                  />
                  <circle
                    cx={hs.x}
                    cy={hs.y}
                    r={3}
                    fill={activeHotspot === hs.id ? theme.accent : theme.secondary}
                  />
                  <text
                    x={hs.x + 17}
                    y={hs.y + 3.5}
                    fill={theme.ink}
                    fillOpacity={activeHotspot === hs.id ? 0.92 : 0.52}
                    fontFamily="monospace"
                    fontSize="9.5"
                    letterSpacing="1.6"
                  >
                    {hs.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </section>

        <footer className="studio-dock">
          <div className="dock-row timeline-row">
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
            </div>

            <div className="timeline-track">
              <span className="time-readout">{`00:0${t.toFixed(2)}`}</span>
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
              <span className="time-readout">{`00:0${DURATION_SEC.toFixed(2)}`}</span>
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
              <button
                type="button"
                data-testid="reduced-btn"
                className={reducedMotion ? "tool-btn active" : "tool-btn"}
                onClick={handleToggleReduced}
              >
                {`Reduced: ${reducedMotion ? "ON" : "OFF"}`}
              </button>
            </div>
          </div>

          <div className="dock-row secondary-row">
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

            <div className="palette-swatches" aria-label="配色">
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

            <span className="inspector-inline" data-testid="inspector-text">
              {hotspotText}
            </span>
          </div>
        </footer>
      </main>
    </div>
  );
};
