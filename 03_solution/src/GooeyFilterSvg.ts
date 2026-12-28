import {
  PRESETS,
  PROGRESS_CIRCUMFERENCE,
  PROGRESS_RADIUS,
  PaletteId,
  PresetId,
  STAGE_CX,
  STAGE_CY,
  STAGE_HEIGHT,
  STAGE_WIDTH,
  computeOrbiterPosition,
  progressDashOffset,
  resolvePalette,
} from "./MotionTimeline";

export type LayerKey = "field" | "gooey-orbits" | "progress-hud";

export interface OrbNode {
  id: string;
  orbitIndex: number;
  cx: number;
  cy: number;
  r: number;
  fill: string;
  trailPath: string;
}

export interface DialTick {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  major: boolean;
  lit: boolean;
  degLabel?: string;
  lx?: number;
  ly?: number;
}

export interface OrbitTrack {
  rx: number;
  ry: number;
  rotDeg: number;
  color: string;
  opacity: number;
}

export interface KineticOrbSnapshot {
  cx: number;
  cy: number;
  width: number;
  height: number;
  coreRadius: number;
  coronaRadius: number;
  blurStdDev: number;
  dashArray: number;
  dashOffset: number;
  tipX: number;
  tipY: number;
  orbitTracks: OrbitTrack[];
  orbiters: OrbNode[];
  fieldRings: Array<{ r: number; dash: string; opacity: number; width: number }>;
  ticks: DialTick[];
  outerBrackets: Array<{ r: number; rotDeg: number; dash: string; color: string }>;
}

export function buildKineticOrbSnapshot(
  presetId: PresetId,
  t: number,
  progressPct: number,
  seed: number,
  reducedMotion: boolean,
  paletteId: PaletteId = "eclipse",
): KineticOrbSnapshot {
  const preset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];
  const theme = resolvePalette(presetId, paletteId);
  const cx = STAGE_CX;
  const cy = STAGE_CY;
  const effectiveT = reducedMotion ? 0 : t;
  const blurStdDev = reducedMotion ? Math.max(4, preset.stdDeviation - 4) : preset.stdDeviation;

  const orbiters: OrbNode[] = [];
  for (let o = 0; o < 3; o += 1) {
    for (let e = 0; e < 4; e += 1) {
      const pos = computeOrbiterPosition(cx, cy, o, e, preset.tiltDegs[o], effectiveT, seed, presetId, theme);
      orbiters.push({
        id: `O${o * 4 + e + 1}`,
        orbitIndex: o,
        cx: pos.x,
        cy: pos.y,
        r: pos.r,
        fill: pos.fill,
        trailPath: pos.trailPath,
      });
    }
  }

  // Three clean optical gimbal track planes matching the physics orbital tilts
  const orbitTracks: OrbitTrack[] = preset.tiltDegs.map((deg, idx) => ({
    rx: presetId === "gooey-droplets" ? 104 + idx * 8 : presetId === "orbit-calibration" ? 128 - idx * 10 : 114 + idx * 14,
    ry: presetId === "gooey-droplets" ? 90 + idx * 6 : presetId === "orbit-calibration" ? 54 + idx * 6 : 54 + (idx % 2) * 14,
    rotDeg: Number((deg + effectiveT * (idx % 2 === 0 ? 6 : -6)).toFixed(2)),
    color: idx === 0 ? theme.accent : idx === 1 ? theme.secondary : theme.tertiary,
    opacity: presetId === "orbit-calibration" ? 0.24 : 0.14,
  }));

  const corePulse = reducedMotion ? 0 : 4.4 * Math.sin(effectiveT * 2.2);
  const coreRadius = Number((preset.coreBaseRadius + corePulse + (progressPct / 100) * 5.5).toFixed(2));
  const coronaRadius = Number((coreRadius * 3.4).toFixed(2));

  const tipAngle = -Math.PI / 2 + (progressPct / 100) * Math.PI * 2;
  const tipX = Number((cx + Math.cos(tipAngle) * PROGRESS_RADIUS).toFixed(2));
  const tipY = Number((cy + Math.sin(tipAngle) * PROGRESS_RADIUS).toFixed(2));

  // Crisp 72-step vernier bezel (5 deg per tick, numerals every 30 deg = 12 balanced numerals)
  const ticks: DialTick[] = [];
  for (let i = 0; i < 72; i += 1) {
    const a = -Math.PI / 2 + (i / 72) * Math.PI * 2;
    const major = i % 6 === 0;
    const mid = i % 3 === 0;
    const rIn = major ? 218 : mid ? 223 : 227;
    const rOut = major ? 234 : mid ? 231 : 230;
    const tk: DialTick = {
      x1: Number((cx + Math.cos(a) * rIn).toFixed(2)),
      y1: Number((cy + Math.sin(a) * rIn).toFixed(2)),
      x2: Number((cx + Math.cos(a) * rOut).toFixed(2)),
      y2: Number((cy + Math.sin(a) * rOut).toFixed(2)),
      major,
      lit: (i / 72) * 100 <= progressPct,
    };
    if (major) {
      const deg = Math.round((i / 72) * 360);
      tk.degLabel = `${String(deg).padStart(3, "0")}°`;
      tk.lx = Number((cx + Math.cos(a) * 252).toFixed(2));
      tk.ly = Number((cy + Math.sin(a) * 252 + 3.5).toFixed(2));
    }
    ticks.push(tk);
  }

  return {
    cx,
    cy,
    width: STAGE_WIDTH,
    height: STAGE_HEIGHT,
    coreRadius,
    coronaRadius,
    blurStdDev,
    dashArray: PROGRESS_CIRCUMFERENCE,
    dashOffset: progressDashOffset(progressPct),
    tipX,
    tipY,
    orbitTracks,
    orbiters,
    fieldRings: [
      { r: 84, dash: "2 6", opacity: 0.14, width: 0.75 },
      { r: 126, dash: "5 7", opacity: 0.14, width: 0.75 },
      { r: PROGRESS_RADIUS, dash: "1 0", opacity: 0.16, width: 0.85 },
      { r: 210, dash: "2 8", opacity: 0.16, width: 0.8 },
      { r: 274, dash: "10 14", opacity: 0.12, width: 0.8 },
    ],
    ticks,
    outerBrackets: [
      { r: 266, rotDeg: Number((effectiveT * 8).toFixed(2)), dash: "58 46 14 46", color: theme.secondary },
      { r: 288, rotDeg: Number((-effectiveT * 5).toFixed(2)), dash: "94 78 20 78", color: theme.accent },
    ],
  };
}

export function serializeKineticOrbSvg(
  presetId: PresetId,
  t: number,
  progressPct: number,
  seed: number,
  reducedMotion: boolean,
  layers: Record<LayerKey, boolean>,
  paletteId: PaletteId = "eclipse",
): string {
  const theme = resolvePalette(presetId, paletteId);
  const snap = buildKineticOrbSnapshot(presetId, t, progressPct, seed, reducedMotion, paletteId);

  const ringsXml = snap.fieldRings
    .map(
      (fr) =>
        `    <circle cx="${snap.cx}" cy="${snap.cy}" r="${fr.r}" fill="none" stroke="${theme.secondary}" stroke-opacity="${fr.opacity}" stroke-width="${fr.width}" stroke-dasharray="${fr.dash}" />`,
    )
    .join("\n");

  const tracksXml = snap.orbitTracks
    .map(
      (tr) =>
        `    <ellipse cx="${snap.cx}" cy="${snap.cy}" rx="${tr.rx}" ry="${tr.ry}" transform="rotate(${tr.rotDeg} ${snap.cx} ${snap.cy})" fill="none" stroke="${tr.color}" stroke-opacity="${tr.opacity}" stroke-width="0.9" stroke-dasharray="4 6" />`,
    )
    .join("\n");

  const ticksXml = snap.ticks
    .map((tk) => {
      const line = `    <line x1="${tk.x1}" y1="${tk.y1}" x2="${tk.x2}" y2="${tk.y2}" stroke="${tk.lit ? theme.accentLight : "#64748B"}" stroke-width="${tk.major ? 1.45 : 0.85}" stroke-opacity="${tk.lit ? 0.92 : 0.34}" />`;
      const lbl = tk.degLabel
        ? `\n    <text x="${tk.lx}" y="${tk.ly}" text-anchor="middle" fill="${tk.lit ? theme.accentLight : "#94A3B8"}" fill-opacity="${tk.lit ? 0.9 : 0.52}" font-family="monospace" font-size="9">${tk.degLabel}</text>`
        : "";
      return line + lbl;
    })
    .join("\n");

  const trailsXml = snap.orbiters
    .map(
      (orb) =>
        `    <path d="${orb.trailPath}" fill="none" stroke="${orb.fill}" stroke-width="3.2" stroke-opacity="0.34" stroke-linecap="round" />`,
    )
    .join("\n");

  const orbitersXml = snap.orbiters
    .map(
      (orb) =>
        `      <circle data-orbiter-id="${orb.id}" cx="${orb.cx}" cy="${orb.cy}" r="${orb.r}" fill="${orb.fill}" />`,
    )
    .join("\n");

  const ns = "http" + "://www.w3.org/2000/svg";
  return [
    `<svg xmlns="${ns}" viewBox="0 0 ${snap.width} ${snap.height}" width="${snap.width}" height="${snap.height}">`,
    `  <defs>`,
    `    <radialGradient id="stage-glow" cx="50%" cy="49%" r="58%">`,
    `      <stop offset="0%" stop-color="${theme.skyMid}" />`,
    `      <stop offset="100%" stop-color="${theme.skyTop}" />`,
    `    </radialGradient>`,
    `    <radialGradient id="core-corona" cx="50%" cy="50%" r="50%">`,
    `      <stop offset="0%" stop-color="${theme.accentLight}" stop-opacity="0.72" />`,
    `      <stop offset="42%" stop-color="${theme.accent}" stop-opacity="0.28" />`,
    `      <stop offset="100%" stop-color="${theme.accent}" stop-opacity="0" />`,
    `    </radialGradient>`,
    `    <linearGradient id="arc-grad" x1="0%" y1="0%" x2="100%" y2="100%">`,
    `      <stop offset="0%" stop-color="${theme.secondary}" />`,
    `      <stop offset="55%" stop-color="${theme.accent}" />`,
    `      <stop offset="100%" stop-color="${theme.accentLight}" />`,
    `    </linearGradient>`,
    `    <filter id="kinetic-gooey" x="-25%" y="-25%" width="150%" height="150%">`,
    `      <feGaussianBlur in="SourceGraphic" stdDeviation="${snap.blurStdDev}" result="blur" />`,
    `      <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" result="goo" />`,
    `      <feComposite in="SourceGraphic" in2="goo" operator="atop" />`,
    `    </filter>`,
    `  </defs>`,
    `  <rect width="${snap.width}" height="${snap.height}" fill="url(#stage-glow)" />`,
    `  <g data-layer="field" visibility="${layers.field ? "visible" : "hidden"}">`,
    ringsXml,
    tracksXml,
    ticksXml,
    `  </g>`,
    `  <g data-layer="gooey-orbits" visibility="${layers["gooey-orbits"] ? "visible" : "hidden"}">`,
    `    <circle cx="${snap.cx}" cy="${snap.cy}" r="${snap.coronaRadius}" fill="url(#core-corona)" />`,
    trailsXml,
    `    <g filter="url(#kinetic-gooey)">`,
    `      <circle data-core="true" cx="${snap.cx}" cy="${snap.cy}" r="${snap.coreRadius}" fill="${theme.accent}" />`,
    orbitersXml,
    `    </g>`,
    `    <circle cx="${snap.cx}" cy="${snap.cy}" r="30" fill="${theme.skyTop}" fill-opacity="0.86" stroke="${theme.accentLight}" stroke-opacity="0.55" stroke-width="1" />`,
    `  </g>`,
    `  <g data-layer="progress-hud" visibility="${layers["progress-hud"] ? "visible" : "hidden"}">`,
    `    <circle cx="${snap.cx}" cy="${snap.cy}" r="${PROGRESS_RADIUS}" fill="none" stroke="#1E293B" stroke-width="4.5" />`,
    `    <circle data-progress-ring="true" cx="${snap.cx}" cy="${snap.cy}" r="${PROGRESS_RADIUS}" fill="none" stroke="url(#arc-grad)" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="${snap.dashArray}" stroke-dashoffset="${snap.dashOffset}" transform="rotate(-90 ${snap.cx} ${snap.cy})" />`,
    `    <circle cx="${snap.tipX}" cy="${snap.tipY}" r="5" fill="${theme.accentLight}" />`,
    `    <text x="${snap.cx}" y="${snap.cy + 5}" text-anchor="middle" fill="#F8FAFC" font-family="monospace" font-size="14" font-weight="600">${progressPct.toFixed(0)}%</text>`,
    `  </g>`,
    `</svg>`,
  ].join("\n");
}
