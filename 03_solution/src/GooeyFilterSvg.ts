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
  seededUnit,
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
  moireRibbons: Array<{ d: string; color: string; opacity: number; width: number }>;
  coronaRays: Array<{ x1: number; y1: number; x2: number; y2: number; color: string; opacity: number }>;
  orbiters: OrbNode[];
  fieldRings: Array<{ r: number; dash: string; opacity: number }>;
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

  // Silk-like harmonic corona closed curves around containment limb (inspired by high-density solar interference)
  const moireRibbons: Array<{ d: string; color: string; opacity: number; width: number }> = [];
  const ribbonCount = 36;
  const phi = (effectiveT / 8.0) * Math.PI * 2;
  const drive = 16 + (progressPct / 100) * 24;
  for (let k = 0; k < ribbonCount; k += 1) {
    const j = k / ribbonCount;
    const baseR = 134 + j * 42;
    const pts: string[] = [];
    const steps = 96;
    for (let i = 0; i <= steps; i += 1) {
      const a = (i / steps) * Math.PI * 2;
      const harmonic =
        Math.sin(7 * a + 3 * j + phi) +
        0.52 * Math.sin(11 * a - 2 * phi - 5 * j) +
        0.28 * Math.cos(17 * a + j * 6 + phi * 2);
      const twist = a + 0.12 * Math.sin(5 * a + phi * 1.5 + 6 * j);
      const r = baseR + (0.62 + 0.38 * Math.sin(j * Math.PI * 2 + phi)) * (32 + drive) * harmonic;
      const px = (cx + Math.cos(twist) * r).toFixed(1);
      const py = (cy + Math.sin(twist) * r).toFixed(1);
      pts.push(i === 0 ? `M ${px} ${py}` : `L ${px} ${py}`);
    }
    moireRibbons.push({
      d: `${pts.join(" ")} Z`,
      color: k % 3 === 0 ? theme.accent : k % 3 === 1 ? theme.secondary : theme.tertiary,
      opacity: Number((k % 6 === 0 ? 0.34 : 0.16).toFixed(3)),
      width: k % 6 === 0 ? 1.15 : 0.65,
    });
  }

  // Fine coronal radial filament array
  const coronaRays: Array<{ x1: number; y1: number; x2: number; y2: number; color: string; opacity: number }> = [];
  for (let i = 0; i < 144; i += 1) {
    const a = (i / 144) * Math.PI * 2;
    const u = seededUnit(seed + 19, i);
    const len = 18 + 92 * u * u + 16 * Math.sin(a * 7 + phi) + 12 * Math.cos(a * 11 - phi * 2);
    const r0 = 148;
    const r1 = r0 + len;
    coronaRays.push({
      x1: Number((cx + Math.cos(a) * r0).toFixed(1)),
      y1: Number((cy + Math.sin(a) * r0).toFixed(1)),
      x2: Number((cx + Math.cos(a) * r1).toFixed(1)),
      y2: Number((cy + Math.sin(a) * r1).toFixed(1)),
      color: i % 3 === 0 ? theme.accentLight : theme.secondary,
      opacity: Number((0.16 + u * 0.28).toFixed(2)),
    });
  }

  const corePulse = reducedMotion ? 0 : 4.2 * Math.sin(effectiveT * 2.4);
  const coreRadius = Number((32 + corePulse + (progressPct / 100) * 6).toFixed(2));
  const coronaRadius = Number((coreRadius * 3.8).toFixed(2));

  const tipAngle = -Math.PI / 2 + (progressPct / 100) * Math.PI * 2;
  const tipX = Number((cx + Math.cos(tipAngle) * PROGRESS_RADIUS).toFixed(2));
  const tipY = Number((cy + Math.sin(tipAngle) * PROGRESS_RADIUS).toFixed(2));

  // 180 precision vernier astrolabe ticks + 12 degree numerals
  const ticks: DialTick[] = [];
  for (let i = 0; i < 180; i += 1) {
    const a = -Math.PI / 2 + (i / 180) * Math.PI * 2;
    const major = i % 15 === 0;
    const mid = i % 5 === 0;
    const rIn = major ? 248 : mid ? 252 : 255;
    const rOut = major ? 264 : mid ? 260 : 258;
    const tk: DialTick = {
      x1: Number((cx + Math.cos(a) * rIn).toFixed(2)),
      y1: Number((cy + Math.sin(a) * rIn).toFixed(2)),
      x2: Number((cx + Math.cos(a) * rOut).toFixed(2)),
      y2: Number((cy + Math.sin(a) * rOut).toFixed(2)),
      major,
      lit: (i / 180) * 100 <= progressPct,
    };
    if (major) {
      const deg = Math.round((i / 180) * 360);
      tk.degLabel = `${String(deg).padStart(3, "0")}°`;
      tk.lx = Number((cx + Math.cos(a) * 282).toFixed(2));
      tk.ly = Number((cy + Math.sin(a) * 282 + 3.5).toFixed(2));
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
    moireRibbons,
    coronaRays,
    orbiters,
    fieldRings: [
      { r: 108, dash: "2 6", opacity: 0.2 },
      { r: 142, dash: "6 8", opacity: 0.18 },
      { r: PROGRESS_RADIUS, dash: "1 0", opacity: 0.24 },
      { r: 228, dash: "3 9", opacity: 0.22 },
      { r: 308, dash: "12 18", opacity: 0.15 },
    ],
    ticks,
    outerBrackets: [
      { r: 296, rotDeg: Number((effectiveT * 9).toFixed(2)), dash: "70 42 18 42", color: theme.secondary },
      { r: 322, rotDeg: Number((-effectiveT * 6).toFixed(2)), dash: "110 85 24 85", color: theme.accent },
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
        `    <circle cx="${snap.cx}" cy="${snap.cy}" r="${fr.r}" fill="none" stroke="${theme.secondary}" stroke-opacity="${fr.opacity}" stroke-width="0.9" stroke-dasharray="${fr.dash}" />`,
    )
    .join("\n");

  const ticksXml = snap.ticks
    .map((tk) => {
      const line = `    <line x1="${tk.x1}" y1="${tk.y1}" x2="${tk.x2}" y2="${tk.y2}" stroke="${tk.lit ? theme.accentLight : "#64748B"}" stroke-width="${tk.major ? 1.5 : 0.85}" stroke-opacity="${tk.lit ? 0.92 : 0.36}" />`;
      const lbl = tk.degLabel
        ? `\n    <text x="${tk.lx}" y="${tk.ly}" text-anchor="middle" fill="${tk.lit ? theme.accentLight : "#64748B"}" font-family="monospace" font-size="9">${tk.degLabel}</text>`
        : "";
      return line + lbl;
    })
    .join("\n");

  const raysXml = snap.coronaRays
    .map(
      (ray) =>
        `    <line x1="${ray.x1}" y1="${ray.y1}" x2="${ray.x2}" y2="${ray.y2}" stroke="${ray.color}" stroke-opacity="${ray.opacity}" stroke-width="0.7" />`,
    )
    .join("\n");

  const moireXml = snap.moireRibbons
    .map(
      (rib) =>
        `    <path d="${rib.d}" fill="none" stroke="${rib.color}" stroke-opacity="${rib.opacity}" stroke-width="${rib.width}" />`,
    )
    .join("\n");

  const trailsXml = snap.orbiters
    .map(
      (orb) =>
        `    <path d="${orb.trailPath}" fill="none" stroke="${orb.fill}" stroke-width="2.6" stroke-opacity="0.52" stroke-linecap="round" />`,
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
    `      <stop offset="0%" stop-color="${theme.accentLight}" stop-opacity="0.95" />`,
    `      <stop offset="38%" stop-color="${theme.accent}" stop-opacity="0.45" />`,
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
    ticksXml,
    raysXml,
    moireXml,
    `  </g>`,
    `  <g data-layer="gooey-orbits" visibility="${layers["gooey-orbits"] ? "visible" : "hidden"}">`,
    `    <circle cx="${snap.cx}" cy="${snap.cy}" r="${snap.coronaRadius}" fill="url(#core-corona)" />`,
    trailsXml,
    `    <g filter="url(#kinetic-gooey)">`,
    `      <circle data-core="true" cx="${snap.cx}" cy="${snap.cy}" r="${snap.coreRadius}" fill="${theme.accent}" />`,
    orbitersXml,
    `    </g>`,
    `  </g>`,
    `  <g data-layer="progress-hud" visibility="${layers["progress-hud"] ? "visible" : "hidden"}">`,
    `    <circle cx="${snap.cx}" cy="${snap.cy}" r="${PROGRESS_RADIUS}" fill="none" stroke="#1E293B" stroke-width="6" />`,
    `    <circle data-progress-ring="true" cx="${snap.cx}" cy="${snap.cy}" r="${PROGRESS_RADIUS}" fill="none" stroke="url(#arc-grad)" stroke-width="6" stroke-linecap="round" stroke-dasharray="${snap.dashArray}" stroke-dashoffset="${snap.dashOffset}" transform="rotate(-90 ${snap.cx} ${snap.cy})" />`,
    `    <circle cx="${snap.tipX}" cy="${snap.tipY}" r="5.5" fill="${theme.accentLight}" />`,
    `    <text x="${snap.cx}" y="${snap.cy + 6}" text-anchor="middle" fill="#F8FAFC" font-family="monospace" font-size="16" font-weight="600">${progressPct.toFixed(0)}%</text>`,
    `  </g>`,
    `</svg>`,
  ].join("\n");
}
