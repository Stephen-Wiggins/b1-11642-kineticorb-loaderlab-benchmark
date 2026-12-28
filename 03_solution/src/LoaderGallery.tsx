import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  BOOKMARKS,
  DURATION_SEC,
  PRESETS,
  PROGRESS_CIRCUMFERENCE,
  PROGRESS_RADIUS,
  PresetId,
  clampProgress,
  clampTime,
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
  { id: "field", label: "Field & Vernier" },
  { id: "gooey-orbits", label: "Gooey Core" },
  { id: "progress-hud", label: "Progress Arc" },
];

const HOTSPOTS = [
  {
    id: "hs1",
    x: 42,
    y: 44,
    label: "Gooey Core",
    text: "SVG Gooey Filter · feGaussianBlur + feColorMatrix（±25% 安全区域防 SwiftShader 截断）",
  },
  {
    id: "hs2",
    x: 42,
    y: 78,
    label: "Arc Map",
    text: "Progress Ring · R=168 周长映射 stroke-dashoffset（50% 严格等于半圆周长）",
  },
] as const;

export const LoaderGallery: React.FC = () => {
  const initialReduced =
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false;
  const [preset, setPreset] = useState<PresetId>("atomic-fusion");
  const [seed, setSeed] = useState<number>(203442);
  const [t, setT] = useState<number>(2.0);
  const [progress, setProgress] = useState<number>(50);
  const [syncProgressWithTime, setSyncProgressWithTime] = useState<boolean>(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(initialReduced);
  const [playing, setPlaying] = useState<boolean>(!initialReduced);
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [layers, setLayers] = useState<Record<LayerKey, boolean>>({
    field: true,
    "gooey-orbits": true,
    "progress-hud": true,
  });
  const [activeHotspot, setActiveHotspot] = useState<string>(HOTSPOTS[0].id);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const presetObj = useMemo(() => PRESETS.find((p) => p.id === preset) ?? PRESETS[0], [preset]);
  const snap = useMemo(
    () => buildKineticOrbSnapshot(preset, t, progress, seed, reducedMotion),
    [preset, t, progress, seed, reducedMotion],
  );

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
    // Ambient radial haze + sweeping polar particles
    const grad = ctx.createRadialGradient(400, 264, 24, 400, 264, 340);
    grad.addColorStop(0, "rgba(249, 115, 22, 0.14)");
    grad.addColorStop(0.5, "rgba(34, 211, 238, 0.06)");
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let i = 0; i < 64; i += 1) {
      const orbitBand = (i % 4) * 34 + 190;
      const angle = (i / 64) * Math.PI * 2 + effectiveT * (0.14 + (i % 3) * 0.08) + (seed % 97) * 0.02;
      const px = 400 + Math.cos(angle) * (orbitBand + Math.sin(i * 1.7 + effectiveT) * 14);
      const py = 264 + Math.sin(angle) * (orbitBand * 0.72 + Math.cos(i * 1.3 + effectiveT) * 10);
      const tailX = 400 + Math.cos(angle - 0.06) * orbitBand;
      const tailY = 264 + Math.sin(angle - 0.06) * orbitBand * 0.72;

      ctx.strokeStyle = i % 2 === 0 ? "rgba(253, 186, 116, 0.18)" : "rgba(34, 211, 238, 0.2)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(tailX, tailY);
      ctx.lineTo(px, py);
      ctx.stroke();

      ctx.fillStyle = i % 3 === 0 ? "rgba(249, 115, 22, 0.55)" : "rgba(224, 242, 254, 0.45)";
      ctx.beginPath();
      ctx.arc(px, py, 1.3 + (i % 3) * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [t, seed, reducedMotion]);

  useEffect(() => {
    window.__LOADER_DEBUG__ = {
      getState: () => ({
        preset,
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
  }, [preset, t, progress, snap.dashOffset, seed, speed, playing, reducedMotion, layers, syncProgressWithTime]);

  const activeLayerCount = Object.values(layers).filter(Boolean).length;
  const hotspotText = HOTSPOTS.find((h) => h.id === activeHotspot)?.text ?? HOTSPOTS[0].text;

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
    const xml = serializeKineticOrbSvg(preset, t, progress, seed, reducedMotion, layers);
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
    <div className="app-shell">
      <header className="hdr" data-testid="hdr">
        <div className="hdr-title">
          <span className="badge">#11642 · #02631</span>
          <div className="title-stack">
            <h1>KineticOrb LoaderLab</h1>
            <span className="subtitle">{presetObj.subtitle}</span>
          </div>
        </div>
        <div className="hdr-hud">
          <span data-testid="hud-time">{`t=${t.toFixed(1)}s / ${DURATION_SEC.toFixed(1)}s`}</span>
          <span data-testid="hud-progress">{`Progress: ${progress.toFixed(0)}%`}</span>
          <span data-testid="hud-layers">{`Layers: ${activeLayerCount} / 3`}</span>
          <span data-testid="hud-phase">{`Phase: ${presetObj.phaseLabel(t)}`}</span>
        </div>
      </header>

      <main className="workspace">
        <section className="stage-card" data-testid="stage-card" style={{ backgroundColor: presetObj.bg }}>
          <div className="stage-wrap">
            <canvas
              ref={canvasRef}
              width={800}
              height={540}
              className="backdrop-canvas"
              aria-hidden="true"
            />
            <svg
              data-testid="main-svg"
              viewBox="0 0 800 540"
              className="main-svg"
              role="img"
              aria-label="KineticOrb SVG Gooey Atomic Loader"
            >
              <defs>
                <radialGradient id="stage-glow" cx="50%" cy="49%" r="55%">
                  <stop offset="0%" stopColor={presetObj.bgInner} />
                  <stop offset="100%" stopColor={presetObj.bg} />
                </radialGradient>
                <radialGradient id="core-corona" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor={presetObj.accentLight} stopOpacity={0.95} />
                  <stop offset="45%" stopColor={presetObj.accent} stopOpacity={0.42} />
                  <stop offset="100%" stopColor={presetObj.accent} stopOpacity={0} />
                </radialGradient>
                <linearGradient id="arc-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={presetObj.secondary} />
                  <stop offset="55%" stopColor={presetObj.accent} />
                  <stop offset="100%" stopColor={presetObj.accentLight} />
                </linearGradient>
                <filter id="arc-glow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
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

              <rect width={800} height={540} fill="url(#stage-glow)" fillOpacity={0.62} />

              <g data-layer="field" visibility={layers.field ? "visible" : "hidden"}>
                {snap.fieldRings.map((r) => (
                  <circle
                    key={r}
                    cx={snap.cx}
                    cy={snap.cy}
                    r={r}
                    fill="none"
                    stroke={presetObj.secondary}
                    strokeOpacity={0.16}
                    strokeWidth={1}
                    strokeDasharray="4 7"
                  />
                ))}
                {snap.ticks.map((tk, idx) => (
                  <line
                    key={idx}
                    x1={tk.x1}
                    y1={tk.y1}
                    x2={tk.x2}
                    y2={tk.y2}
                    stroke={tk.lit ? presetObj.accentLight : "#475569"}
                    strokeWidth={tk.major ? 1.8 : 1}
                    strokeOpacity={tk.lit ? 0.9 : 0.4}
                  />
                ))}
                {snap.orbitEllipses.map((el, idx) => (
                  <ellipse
                    key={idx}
                    cx={snap.cx}
                    cy={snap.cy}
                    rx={el.rx}
                    ry={el.ry}
                    transform={`rotate(${el.tiltDeg} ${snap.cx} ${snap.cy})`}
                    fill="none"
                    stroke={el.color}
                    strokeOpacity={0.34}
                    strokeWidth={1.4}
                  />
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
                    strokeOpacity={0.44}
                    strokeLinecap="round"
                  />
                ))}
                <g filter="url(#kinetic-gooey)">
                  <circle
                    data-core="true"
                    cx={snap.cx}
                    cy={snap.cy}
                    r={snap.coreRadius}
                    fill={presetObj.accent}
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
                  r={Math.max(15, snap.coreRadius * 0.58)}
                  fill={presetObj.bg}
                  fillOpacity={0.86}
                  stroke={presetObj.accentLight}
                  strokeOpacity={0.7}
                  strokeWidth={1.5}
                />
              </g>

              <g data-layer="progress-hud" visibility={layers["progress-hud"] ? "visible" : "hidden"}>
                <circle
                  cx={snap.cx}
                  cy={snap.cy}
                  r={PROGRESS_RADIUS}
                  fill="none"
                  stroke="#1E1B38"
                  strokeWidth={7}
                />
                <circle
                  data-testid="progress-ring"
                  data-progress-ring="true"
                  cx={snap.cx}
                  cy={snap.cy}
                  r={PROGRESS_RADIUS}
                  fill="none"
                  stroke="url(#arc-grad)"
                  strokeWidth={7}
                  strokeLinecap="round"
                  strokeDasharray={snap.dashArray}
                  strokeDashoffset={snap.dashOffset}
                  filter="url(#arc-glow)"
                  transform={`rotate(-90 ${snap.cx} ${snap.cy})`}
                />
                <circle cx={snap.tipX} cy={snap.tipY} r={5.5} fill={presetObj.accentLight} filter="url(#arc-glow)" />
                <text
                  data-testid="center-pct"
                  x={snap.cx}
                  y={snap.cy + 6}
                  textAnchor="middle"
                  fill="#F8FAFC"
                  fontFamily="monospace"
                  fontSize="18"
                  fontWeight="700"
                >
                  {`${progress.toFixed(0)}%`}
                </text>
                <text
                  x={snap.cx}
                  y={510}
                  textAnchor="middle"
                  fill="#94A3B8"
                  fontFamily="monospace"
                  fontSize="11.5"
                  letterSpacing="1.6"
                >
                  {`KINETICORB · ${presetObj.label.toUpperCase()} · SEED ${seed}`}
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
                    x={hs.x - 16}
                    y={hs.y - 12}
                    width={92}
                    height={24}
                    rx={12}
                    fill={activeHotspot === hs.id ? "#9A3412" : "#161526"}
                    stroke={activeHotspot === hs.id ? "#F97316" : "#3D3965"}
                    strokeWidth={1.2}
                  />
                  <text
                    x={hs.x + 30}
                    y={hs.y + 4}
                    textAnchor="middle"
                    fill="#F8FAFC"
                    fontFamily="monospace"
                    fontSize="10.5"
                    fontWeight="600"
                  >
                    {hs.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>
          <div className="inspector-bar" data-testid="inspector-text">
            {hotspotText}
          </div>
        </section>

        <aside className="controls-panel">
          <div className="ctrl-group">
            <h2>Presets</h2>
            <div className="btn-grid">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  data-testid={`preset-${p.id}`}
                  className={preset === p.id ? "btn active" : "btn"}
                  onClick={() => setPreset(p.id)}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="ctrl-group">
            <h2>Timeline & Progress</h2>
            <div className="btn-row">
              <button
                type="button"
                data-testid="play-btn"
                className="btn primary"
                disabled={reducedMotion}
                onClick={() => setPlaying((p) => !p)}
              >
                {playing ? "Pause" : "Play"}
              </button>
              <button
                type="button"
                data-testid="reset-btn"
                className="btn"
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
                className="btn"
                onClick={() => setSpeed((s) => (s === 1 ? 2 : 1))}
              >
                {`Speed: ${speed}x`}
              </button>
            </div>

            <label className="slider-lbl">
              <span>{`Time (t = ${t.toFixed(1)}s)`}</span>
              <input
                data-testid="time-slider"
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
            </label>

            <label className="slider-lbl">
              <span>{`Arc Progress (${progress.toFixed(0)}%, offset=${snap.dashOffset.toFixed(2)})`}</span>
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
              <span>Sync Progress with Timeline</span>
            </label>
          </div>

          <div className="ctrl-group">
            <h2>Keyframes</h2>
            <div className="btn-grid">
              {BOOKMARKS.map((bm) => (
                <button
                  key={bm.id}
                  type="button"
                  data-testid={bm.id}
                  className="btn"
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

          <div className="ctrl-group">
            <h2>Layers & Seed</h2>
            <div className="btn-grid">
              {LAYER_META.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  data-testid={`layer-${l.id}`}
                  className={layers[l.id] ? "btn active" : "btn"}
                  onClick={() => handleToggleLayer(l.id)}
                >
                  {`${l.label}: ${layers[l.id] ? "ON" : "OFF"}`}
                </button>
              ))}
            </div>
            <div className="btn-row" style={{ marginTop: "8px" }}>
              {[203442, 108, 42].map((s) => (
                <button
                  key={s}
                  type="button"
                  data-testid={`seed-${s}`}
                  className={seed === s ? "btn active" : "btn"}
                  onClick={() => setSeed(s)}
                >
                  {`Seed ${s}`}
                </button>
              ))}
            </div>
          </div>

          <div className="ctrl-group">
            <h2>Accessibility & Export</h2>
            <div className="btn-row">
              <button
                type="button"
                data-testid="reduced-btn"
                className={reducedMotion ? "btn active" : "btn"}
                onClick={handleToggleReduced}
              >
                {`Reduced Motion: ${reducedMotion ? "ON" : "OFF"}`}
              </button>
              <button
                type="button"
                data-testid="export-svg-btn"
                className="btn primary"
                onClick={handleExportSvg}
              >
                导出 SVG
              </button>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
};
