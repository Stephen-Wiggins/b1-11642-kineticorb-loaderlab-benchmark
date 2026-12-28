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
  { id: "field", label: "Field Rings & Orbits" },
  { id: "gooey-orbits", label: "Gooey Atomic Core" },
  { id: "progress-hud", label: "Progress Arc & HUD" },
];

const HOTSPOTS = [
  {
    id: "hs1",
    x: 334,
    y: 214,
    text: "SVG Gooey Filter · feGaussianBlur + feColorMatrix（±25% 安全区域防 SwiftShader 截断）",
  },
  {
    id: "hs2",
    x: 518,
    y: 148,
    text: "Progress Ring · R=168 周长映射 stroke-dashoffset（50% 严格等于半圆周长）",
  },
] as const;

export const LoaderGallery: React.FC = () => {
  const [preset, setPreset] = useState<PresetId>("atomic-fusion");
  const [seed, setSeed] = useState<number>(203442);
  const [t, setT] = useState<number>(2.0);
  const [progress, setProgress] = useState<number>(50);
  const [syncProgressWithTime, setSyncProgressWithTime] = useState<boolean>(false);
  const [playing, setPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false,
  );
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
    const id = window.setInterval(() => {
      const dt = 0.05 * speed;
      setT((prev) => {
        const next = prev + dt;
        const wrapped = next > DURATION_SEC ? next - DURATION_SEC : next;
        const clamped = Number(wrapped.toFixed(4));
        if (syncProgressWithTime) {
          setProgress(Number(((clamped / DURATION_SEC) * 100).toFixed(2)));
        }
        return clamped;
      });
    }, 50);
    return () => window.clearInterval(id);
  }, [playing, speed, reducedMotion, syncProgressWithTime]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const effectiveT = reducedMotion ? 0 : t;
    for (let i = 0; i < 28; i += 1) {
      const angle = (i / 28) * Math.PI * 2 + effectiveT * 0.28 + (seed % 97) * 0.01;
      const dist = 185 + ((i * 23 + seed) % 65);
      const px = 400 + Math.cos(angle) * dist;
      const py = 268 + Math.sin(angle) * dist * 0.72;
      ctx.fillStyle = i % 2 === 0 ? "rgba(249, 115, 22, 0.22)" : "rgba(34, 211, 238, 0.22)";
      ctx.beginPath();
      ctx.arc(px, py, 1.8 + (i % 3) * 0.7, 0, Math.PI * 2);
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
          <h1>KineticOrb LoaderLab</h1>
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
                {snap.fieldRings.map((r) => (
                  <circle
                    key={r}
                    cx={snap.cx}
                    cy={snap.cy}
                    r={r}
                    fill="none"
                    stroke="#2D2B4C"
                    strokeWidth={1}
                    strokeDasharray="5 6"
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
                    strokeOpacity={0.38}
                    strokeWidth={1.5}
                  />
                ))}
              </g>

              <g data-layer="gooey-orbits" visibility={layers["gooey-orbits"] ? "visible" : "hidden"}>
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
              </g>

              <g data-layer="progress-hud" visibility={layers["progress-hud"] ? "visible" : "hidden"}>
                <circle
                  cx={snap.cx}
                  cy={snap.cy}
                  r={PROGRESS_RADIUS}
                  fill="none"
                  stroke="#282644"
                  strokeWidth={8}
                />
                <circle
                  data-testid="progress-ring"
                  data-progress-ring="true"
                  cx={snap.cx}
                  cy={snap.cy}
                  r={PROGRESS_RADIUS}
                  fill="none"
                  stroke={presetObj.accent}
                  strokeWidth={8}
                  strokeLinecap="round"
                  strokeDasharray={snap.dashArray}
                  strokeDashoffset={snap.dashOffset}
                  transform={`rotate(-90 ${snap.cx} ${snap.cy})`}
                />
                <text
                  data-testid="center-pct"
                  x={snap.cx}
                  y={snap.cy + 6}
                  textAnchor="middle"
                  fill="#F8FAFC"
                  fontFamily="monospace"
                  fontSize="20"
                  fontWeight="700"
                >
                  {`${progress.toFixed(0)}%`}
                </text>
              </g>

              {HOTSPOTS.map((hs, idx) => (
                <g
                  key={hs.id}
                  data-testid={hs.id}
                  className="hotspot-dot"
                  style={{ cursor: "pointer" }}
                  onClick={() => setActiveHotspot(hs.id)}
                >
                  <circle
                    cx={hs.x}
                    cy={hs.y}
                    r={12}
                    fill={activeHotspot === hs.id ? "#F97316" : "#1E1B3A"}
                    stroke="#22D3EE"
                    strokeWidth={2}
                  />
                  <text
                    x={hs.x}
                    y={hs.y + 4}
                    textAnchor="middle"
                    fill="#F8FAFC"
                    fontSize="11"
                    fontWeight="700"
                  >
                    {idx + 1}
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
