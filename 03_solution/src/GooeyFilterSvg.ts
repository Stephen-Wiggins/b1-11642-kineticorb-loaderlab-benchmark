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

  const orbitTracks: OrbitTrack[] = preset.tiltDegs.map((deg, idx) => ({
    rx: presetId === "gooey-droplets" ? 102 + idx * 8 : presetId === "orbit-calibration" ? 122 - idx * 10 : 106 + idx * 13,
    ry: presetId === "gooey-droplets" ? 88 + idx * 6 : presetId === "orbit-calibration" ? 54 + idx * 6 : 52 + (idx % 2) * 14,
    rotDeg: Number((deg + effectiveT * (idx % 2 === 0 ? 5.5 : -5.5)).toFixed(2)),
    color: idx === 0 ? theme.accentMid : idx === 1 ? theme.tertiary : theme.secondary,
    opacity: presetId === "orbit-calibration" ? 0.16 : 0.09,
  }));

  const corePulse = reducedMotion ? 0 : 4.2 * Math.sin(effectiveT * 2.1);
  const coreRadius = Number((preset.coreBaseRadius + corePulse + (progressPct / 100) * 5).toFixed(2));
  const coronaRadius = Number((coreRadius * 3.8).toFixed(2));

  const tipAngle = -Math.PI / 2 + (progressPct / 100) * Math.PI * 2;
  const tipX = Number((cx + Math.cos(tipAngle) * PROGRESS_RADIUS).toFixed(2));
  const tipY = Number((cy + Math.sin(tipAngle) * PROGRESS_RADIUS).toFixed(2));

  // Minimal precision bezel: 72 ultra-fine ticks, 4 clean cardinal numerals
  const ticks: DialTick[] = [];
  for (let i = 0; i < 72; i += 1) {
    const a = -Math.PI / 2 + (i / 72) * Math.PI * 2;
    const cardinal = i % 18 === 0;
    const major = i % 6 === 0;
    const rIn = cardinal ? 204 : major ? 208 : 212;
    const rOut = cardinal ? 218 : major ? 216 : 215;
    const tk: DialTick = {
      x1: Number((cx + Math.cos(a) * rIn).toFixed(2)),
      y1: Number((cy + Math.sin(a) * rIn).toFixed(2)),
      x2: Number((cx + Math.cos(a) * rOut).toFixed(2)),
      y2: Number((cy + Math.sin(a) * rOut).toFixed(2)),
      major: cardinal || major,
      lit: (i / 72) * 100 <= progressPct,
    };
    if (cardinal) {
      const deg = Math.round((i / 72) * 360);
      tk.degLabel = `${deg}°`;
      tk.lx = Number((cx + Math.cos(a) * 234).toFixed(2));
      tk.ly = Number((cy + Math.sin(a) * 234 + 3.5).toFixed(2));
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
      { r: 108, dash: "2 8", opacity: 0.08, width: 0.7 },
      { r: PROGRESS_RADIUS, dash: "1 0", opacity: 0.14, width: 0.8 },
      { r: 218, dash: "1 0", opacity: 0.08, width: 0.7 },
      { r: 266, dash: "3 11", opacity: 0.08, width: 0.7 },
    ],
    ticks,
    outerBrackets: [
      { r: 250, rotDeg: Number((effectiveT * 6).toFixed(2)), dash: "44 68", color: theme.accentLight },
      { r: 274, rotDeg: Number((-effectiveT * 4).toFixed(2)), dash: "72 96", color: theme.secondary },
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
        `    <circle cx="${snap.cx}" cy="${snap.cy}" r="${fr.r}" fill="none" stroke="${theme.ink}" stroke-opacity="${fr.opacity}" stroke-width="${fr.width}" stroke-dasharray="${fr.dash}" />`,
    )
    .join("\n");

  const tracksXml = snap.orbitTracks
    .map(
      (tr) =>
        `    <ellipse cx="${snap.cx}" cy="${snap.cy}" rx="${tr.rx}" ry="${tr.ry}" transform="rotate(${tr.rotDeg} ${snap.cx} ${snap.cy})" fill="none" stroke="${tr.color}" stroke-opacity="${tr.opacity}" stroke-width="0.75" stroke-dasharray="3 7" />`,
    )
    .join("\n");

  const ticksXml = snap.ticks
    .map((tk) => {
      const line = `    <line x1="${tk.x1}" y1="${tk.y1}" x2="${tk.x2}" y2="${tk.y2}" stroke="${tk.lit ? theme.accentLight : theme.ink}" stroke-width="${tk.major ? 1.2 : 0.7}" stroke-opacity="${tk.lit ? 0.78 : 0.16}" />`;
      const lbl = tk.degLabel
        ? `\n    <text x="${tk.lx}" y="${tk.ly}" text-anchor="middle" fill="${theme.ink}" fill-opacity="${tk.lit ? 0.72 : 0.34}" font-family="system-ui, sans-serif" font-size="9.5" letter-spacing="1">${tk.degLabel}</text>`
        : "";
      return line + lbl;
    })
    .join("\n");

  const trailsXml = snap.orbiters
    .map(
      (orb) =>
        `    <path d="${orb.trailPath}" fill="none" stroke="${orb.fill}" stroke-width="2" stroke-opacity="0.22" stroke-linecap="round" />`,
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
    `      <stop offset="0%" stop-color="${theme.accentLight}" stop-opacity="0.58" />`,
    `      <stop offset="42%" stop-color="${theme.accentMid}" stop-opacity="0.22" />`,
    `      <stop offset="100%" stop-color="${theme.accent}" stop-opacity="0" />`,
    `    </radialGradient>`,
    `    <linearGradient id="arc-grad" x1="0%" y1="0%" x2="100%" y2="100%">`,
    `      <stop offset="0%" stop-color="${theme.accentLight}" />`,
    `      <stop offset="50%" stop-color="${theme.accentMid}" />`,
    `      <stop offset="100%" stop-color="${theme.secondary}" />`,
    `    </linearGradient>`,
    `    <filter id="kinetic-gooey" x="-25%" y="-25%" width="150%" height="150%">`,
    `      <feGaussianBlur in="SourceGraphic" stdDeviation="${snap.blurStdDev}" result="blur" />`,
    `      <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" result="goo" />`,
    `      <feSpecularLighting in="goo" surfaceScale="4" specularConstant="0.72" specularExponent="22" lighting-color="#FFFBEB" result="spec">`,
    `        <fePointLight x="${snap.cx - 90}" y="${snap.cy - 110}" z="190" />`,
    `      </feSpecularLighting>`,
    `      <feComposite in="spec" in2="goo" operator="in" result="specClip" />`,
    `      <feComposite in="goo" in2="specClip" operator="arithmetic" k1="0" k2="1" k3="0.55" k4="0" />`,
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
    `    <circle cx="${snap.cx}" cy="${snap.cy}" r="24" fill="${theme.skyTop}" fill-opacity="0.58" stroke="${theme.accentLight}" stroke-opacity="0.28" stroke-width="0.7" />`,
    `  </g>`,
    `  <g data-layer="progress-hud" visibility="${layers["progress-hud"] ? "visible" : "hidden"}">`,
    `    <circle cx="${snap.cx}" cy="${snap.cy}" r="${PROGRESS_RADIUS}" fill="none" stroke="${theme.ink}" stroke-opacity="0.14" stroke-width="2.5" />`,
    `    <circle data-progress-ring="true" cx="${snap.cx}" cy="${snap.cy}" r="${PROGRESS_RADIUS}" fill="none" stroke="url(#arc-grad)" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="${snap.dashArray}" stroke-dashoffset="${snap.dashOffset}" transform="rotate(-90 ${snap.cx} ${snap.cy})" />`,
    `    <circle cx="${snap.tipX}" cy="${snap.tipY}" r="3.8" fill="#FFFFFF" />`,
    `    <text x="${snap.cx}" y="${snap.cy + 4.5}" text-anchor="middle" fill="#F8FAFC" font-family="system-ui, sans-serif" font-size="13.5" font-weight="500">${progressPct.toFixed(0)}%</text>`,
    `  </g>`,
    `</svg>`,
  ].join("\n");
}
