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

  const corePulse = reducedMotion ? 0 : 3.2 * Math.sin((effectiveT / 8.0) * Math.PI * 4);
  const coreRadius = Number((preset.coreBaseRadius + corePulse + (progressPct / 100) * 4.5).toFixed(2));
  const coronaRadius = Number((coreRadius * 3.4).toFixed(2));

  const tipAngle = -Math.PI / 2 + (progressPct / 100) * Math.PI * 2;
  const tipX = Number((cx + Math.cos(tipAngle) * PROGRESS_RADIUS).toFixed(2));
  const tipY = Number((cy + Math.sin(tipAngle) * PROGRESS_RADIUS).toFixed(2));

  const ticks: DialTick[] = [];
  for (let i = 0; i < 96; i += 1) {
    const a = -Math.PI / 2 + (i / 96) * Math.PI * 2;
    const cardinal = i % 24 === 0;
    const major = i % 8 === 0;
    const rIn = cardinal ? 202 : major ? 207 : 211;
    const rOut = cardinal ? 218 : major ? 215 : 214;
    const tk: DialTick = {
      x1: Number((cx + Math.cos(a) * rIn).toFixed(2)),
      y1: Number((cy + Math.sin(a) * rIn).toFixed(2)),
      x2: Number((cx + Math.cos(a) * rOut).toFixed(2)),
      y2: Number((cy + Math.sin(a) * rOut).toFixed(2)),
      major: cardinal || major,
      lit: (i / 96) * 100 <= progressPct,
    };
    if (cardinal) {
      const deg = Math.round((i / 96) * 360);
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
    orbiters,
    fieldRings: [
      { r: 86, dash: "1 0", opacity: 0.06, width: 0.7 },
      { r: 126, dash: "3 7", opacity: 0.1, width: 0.75 },
      { r: PROGRESS_RADIUS, dash: "1 0", opacity: 0.12, width: 0.75 },
      { r: 218, dash: "1 0", opacity: 0.07, width: 0.7 },
      { r: 264, dash: "2 10", opacity: 0.08, width: 0.7 },
    ],
    ticks,
    outerBrackets: [
      { r: 248, rotDeg: Number((effectiveT * 5).toFixed(2)), dash: "38 74", color: theme.accentLight },
      { r: 274, rotDeg: Number((-effectiveT * 4).toFixed(2)), dash: "62 110", color: theme.secondary },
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

  const ticksXml = snap.ticks
    .map((tk) => {
      const line = `    <line x1="${tk.x1}" y1="${tk.y1}" x2="${tk.x2}" y2="${tk.y2}" stroke="${tk.lit ? theme.accentLight : theme.ink}" stroke-width="${tk.major ? 1.15 : 0.65}" stroke-opacity="${tk.lit ? 0.74 : 0.15}" />`;
      const lbl = tk.degLabel
        ? `\n    <text x="${tk.lx}" y="${tk.ly}" text-anchor="middle" fill="${theme.ink}" fill-opacity="${tk.lit ? 0.7 : 0.34}" font-family="system-ui, sans-serif" font-size="9.5" letter-spacing="1">${tk.degLabel}</text>`
        : "";
      return line + lbl;
    })
    .join("\n");

  const trailsXml = snap.orbiters
    .filter((o) => o.orbitIndex === 2)
    .map(
      (orb) =>
        `    <path d="${orb.trailPath}" fill="none" stroke="${orb.fill}" stroke-width="1.4" stroke-opacity="0.28" stroke-linecap="round" />`,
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
    `    <radialGradient id="stage-glow" cx="50%" cy="48%" r="56%">`,
    `      <stop offset="0%" stop-color="${theme.skyMid}" />`,
    `      <stop offset="100%" stop-color="${theme.skyTop}" />`,
    `    </radialGradient>`,
    `    <radialGradient id="core-corona" cx="50%" cy="50%" r="50%">`,
    `      <stop offset="0%" stop-color="${theme.accentLight}" stop-opacity="0.46" />`,
    `      <stop offset="48%" stop-color="${theme.accentMid}" stop-opacity="0.16" />`,
    `      <stop offset="100%" stop-color="${theme.accent}" stop-opacity="0" />`,
    `    </radialGradient>`,
    `    <radialGradient id="core-sheen" cx="44%" cy="38%" r="56%">`,
    `      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.65" />`,
    `      <stop offset="45%" stop-color="${theme.accentLight}" stop-opacity="0.22" />`,
    `      <stop offset="100%" stop-color="${theme.accent}" stop-opacity="0" />`,
    `    </radialGradient>`,
    `    <linearGradient id="arc-grad" x1="0%" y1="0%" x2="100%" y2="100%">`,
    `      <stop offset="0%" stop-color="${theme.accentLight}" />`,
    `      <stop offset="55%" stop-color="${theme.accentMid}" />`,
    `      <stop offset="100%" stop-color="${theme.secondary}" />`,
    `    </linearGradient>`,
    `    <filter id="kinetic-gooey" x="-25%" y="-25%" width="150%" height="150%">`,
    `      <feGaussianBlur in="SourceGraphic" stdDeviation="${snap.blurStdDev}" result="blur" />`,
    `      <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10" result="goo" />`,
    `      <feComposite in="SourceGraphic" in2="goo" operator="atop" />`,
    `    </filter>`,
    `  </defs>`,
    `  <rect width="${snap.width}" height="${snap.height}" fill="url(#stage-glow)" />`,
    `  <g data-layer="field" visibility="${layers.field ? "visible" : "hidden"}">`,
    ringsXml,
    ticksXml,
    `  </g>`,
    `  <g data-layer="gooey-orbits" visibility="${layers["gooey-orbits"] ? "visible" : "hidden"}">`,
    `    <circle cx="${snap.cx}" cy="${snap.cy}" r="${snap.coronaRadius}" fill="url(#core-corona)" />`,
    trailsXml,
    `    <g filter="url(#kinetic-gooey)">`,
    `      <circle data-core="true" cx="${snap.cx}" cy="${snap.cy}" r="${snap.coreRadius}" fill="${theme.accent}" />`,
    orbitersXml,
    `    </g>`,
    `    <circle cx="${snap.cx}" cy="${snap.cy}" r="${snap.coreRadius + 6}" fill="url(#core-sheen)" />`,
    `    <circle cx="${snap.cx}" cy="${snap.cy}" r="23" fill="${theme.skyTop}" fill-opacity="0.72" stroke="${theme.accentLight}" stroke-opacity="0.32" stroke-width="0.7" />`,
    `  </g>`,
    `  <g data-layer="progress-hud" visibility="${layers["progress-hud"] ? "visible" : "hidden"}">`,
    `    <circle cx="${snap.cx}" cy="${snap.cy}" r="${PROGRESS_RADIUS}" fill="none" stroke="${theme.ink}" stroke-opacity="0.12" stroke-width="2" />`,
    `    <circle data-progress-ring="true" cx="${snap.cx}" cy="${snap.cy}" r="${PROGRESS_RADIUS}" fill="none" stroke="url(#arc-grad)" stroke-width="2" stroke-linecap="round" stroke-dasharray="${snap.dashArray}" stroke-dashoffset="${snap.dashOffset}" transform="rotate(-90 ${snap.cx} ${snap.cy})" />`,
    `    <circle cx="${snap.tipX}" cy="${snap.tipY}" r="3.4" fill="#FFFFFF" />`,
    `    <text x="${snap.cx}" y="${snap.cy + 4}" text-anchor="middle" fill="#F8FAFC" font-family="system-ui, sans-serif" font-size="12.5" font-weight="500">${progressPct.toFixed(0)}%</text>`,
    `  </g>`,
    `</svg>`,
  ].join("\n");
}
