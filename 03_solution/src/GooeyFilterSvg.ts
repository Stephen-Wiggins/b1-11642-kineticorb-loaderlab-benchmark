import {
  PRESETS,
  PROGRESS_CIRCUMFERENCE,
  PROGRESS_RADIUS,
  PresetId,
  computeOrbiterPosition,
  progressDashOffset,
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
  orbitEllipses: Array<{ rx: number; ry: number; tiltDeg: number; color: string }>;
  orbiters: OrbNode[];
  fieldRings: number[];
  ticks: DialTick[];
}

export function buildKineticOrbSnapshot(
  presetId: PresetId,
  t: number,
  progressPct: number,
  seed: number,
  reducedMotion: boolean,
): KineticOrbSnapshot {
  const preset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];
  const cx = 400;
  const cy = 264;
  const effectiveT = reducedMotion ? 0 : t;
  const blurStdDev = reducedMotion ? Math.max(4, preset.stdDeviation - 4) : preset.stdDeviation;

  const orbiters: OrbNode[] = [];
  for (let o = 0; o < 3; o += 1) {
    for (let e = 0; e < 4; e += 1) {
      const pos = computeOrbiterPosition(cx, cy, o, e, preset.tiltDegs[o], effectiveT, seed, presetId);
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

  const corePulse = reducedMotion ? 0 : 4.5 * Math.sin(effectiveT * 2.4);
  const coreRadius = Number((32 + corePulse + (progressPct / 100) * 6).toFixed(2));
  const coronaRadius = Number((coreRadius * 2.35).toFixed(2));

  const tipAngle = -Math.PI / 2 + (progressPct / 100) * Math.PI * 2;
  const tipX = Number((cx + Math.cos(tipAngle) * PROGRESS_RADIUS).toFixed(2));
  const tipY = Number((cy + Math.sin(tipAngle) * PROGRESS_RADIUS).toFixed(2));

  const ticks: DialTick[] = [];
  for (let i = 0; i < 72; i += 1) {
    const a = -Math.PI / 2 + (i / 72) * Math.PI * 2;
    const major = i % 6 === 0;
    const rIn = major ? PROGRESS_RADIUS + 14 : PROGRESS_RADIUS + 17;
    const rOut = major ? PROGRESS_RADIUS + 25 : PROGRESS_RADIUS + 21;
    ticks.push({
      x1: Number((cx + Math.cos(a) * rIn).toFixed(2)),
      y1: Number((cy + Math.sin(a) * rIn).toFixed(2)),
      x2: Number((cx + Math.cos(a) * rOut).toFixed(2)),
      y2: Number((cy + Math.sin(a) * rOut).toFixed(2)),
      major,
      lit: (i / 72) * 100 <= progressPct,
    });
  }

  return {
    cx,
    cy,
    width: 800,
    height: 540,
    coreRadius,
    coronaRadius,
    blurStdDev,
    dashArray: PROGRESS_CIRCUMFERENCE,
    dashOffset: progressDashOffset(progressPct),
    tipX,
    tipY,
    orbitEllipses: preset.tiltDegs.map((tiltDeg, idx) => ({
      rx: 138 + idx * 10,
      ry: 54 + (idx % 2) * 10,
      tiltDeg,
      color: idx === 0 ? preset.secondary : idx === 1 ? preset.accent : preset.tertiary,
    })),
    orbiters,
    fieldRings: [96, 134, PROGRESS_RADIUS, 212],
    ticks,
  };
}

export function serializeKineticOrbSvg(
  presetId: PresetId,
  t: number,
  progressPct: number,
  seed: number,
  reducedMotion: boolean,
  layers: Record<LayerKey, boolean>,
): string {
  const preset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];
  const snap = buildKineticOrbSnapshot(presetId, t, progressPct, seed, reducedMotion);

  const ringsXml = snap.fieldRings
    .map(
      (r) =>
        `    <circle cx="${snap.cx}" cy="${snap.cy}" r="${r}" fill="none" stroke="${preset.secondary}" stroke-opacity="0.16" stroke-width="1" stroke-dasharray="4 7" />`,
    )
    .join("\n");

  const ticksXml = snap.ticks
    .map(
      (tk) =>
        `    <line x1="${tk.x1}" y1="${tk.y1}" x2="${tk.x2}" y2="${tk.y2}" stroke="${tk.lit ? preset.accentLight : "#334155"}" stroke-width="${tk.major ? 1.8 : 1}" stroke-opacity="${tk.lit ? 0.9 : 0.45}" />`,
    )
    .join("\n");

  const ellipsesXml = snap.orbitEllipses
    .map(
      (el) =>
        `    <ellipse cx="${snap.cx}" cy="${snap.cy}" rx="${el.rx}" ry="${el.ry}" transform="rotate(${el.tiltDeg} ${snap.cx} ${snap.cy})" fill="none" stroke="${el.color}" stroke-opacity="0.34" stroke-width="1.4" />`,
    )
    .join("\n");

  const trailsXml = snap.orbiters
    .map(
      (orb) =>
        `      <path d="${orb.trailPath}" fill="none" stroke="${orb.fill}" stroke-width="2.5" stroke-opacity="0.45" stroke-linecap="round" />`,
    )
    .join("\n");

  const orbitersXml = snap.orbiters
    .map(
      (orb) =>
        `      <circle data-orbiter-id="${orb.id}" cx="${orb.cx}" cy="${orb.cy}" r="${orb.r}" fill="${orb.fill}" />`,
    )
    .join("\n");

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${snap.width} ${snap.height}" width="${snap.width}" height="${snap.height}">`,
    `  <defs>`,
    `    <radialGradient id="stage-glow" cx="50%" cy="49%" r="55%">`,
    `      <stop offset="0%" stop-color="${preset.bgInner}" />`,
    `      <stop offset="100%" stop-color="${preset.bg}" />`,
    `    </radialGradient>`,
    `    <radialGradient id="core-corona" cx="50%" cy="50%" r="50%">`,
    `      <stop offset="0%" stop-color="${preset.accentLight}" stop-opacity="0.95" />`,
    `      <stop offset="45%" stop-color="${preset.accent}" stop-opacity="0.42" />`,
    `      <stop offset="100%" stop-color="${preset.accent}" stop-opacity="0" />`,
    `    </radialGradient>`,
    `    <linearGradient id="arc-grad" x1="0%" y1="0%" x2="100%" y2="100%">`,
    `      <stop offset="0%" stop-color="${preset.secondary}" />`,
    `      <stop offset="55%" stop-color="${preset.accent}" />`,
    `      <stop offset="100%" stop-color="${preset.accentLight}" />`,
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
    ellipsesXml,
    `  </g>`,
    `  <g data-layer="gooey-orbits" visibility="${layers["gooey-orbits"] ? "visible" : "hidden"}">`,
    `    <circle cx="${snap.cx}" cy="${snap.cy}" r="${snap.coronaRadius}" fill="url(#core-corona)" />`,
    trailsXml,
    `    <g filter="url(#kinetic-gooey)">`,
    `      <circle data-core="true" cx="${snap.cx}" cy="${snap.cy}" r="${snap.coreRadius}" fill="${preset.accent}" />`,
    orbitersXml,
    `    </g>`,
    `    <circle cx="${snap.cx}" cy="${snap.cy}" r="${Math.max(14, snap.coreRadius * 0.56)}" fill="${preset.bg}" fill-opacity="0.88" stroke="${preset.accentLight}" stroke-opacity="0.65" stroke-width="1.5" />`,
    `  </g>`,
    `  <g data-layer="progress-hud" visibility="${layers["progress-hud"] ? "visible" : "hidden"}">`,
    `    <circle cx="${snap.cx}" cy="${snap.cy}" r="${PROGRESS_RADIUS}" fill="none" stroke="#1E1B38" stroke-width="7" />`,
    `    <circle data-progress-ring="true" cx="${snap.cx}" cy="${snap.cy}" r="${PROGRESS_RADIUS}" fill="none" stroke="url(#arc-grad)" stroke-width="7" stroke-linecap="round" stroke-dasharray="${snap.dashArray}" stroke-dashoffset="${snap.dashOffset}" transform="rotate(-90 ${snap.cx} ${snap.cy})" />`,
    `    <circle cx="${snap.tipX}" cy="${snap.tipY}" r="5.5" fill="${preset.accentLight}" />`,
    `    <text x="${snap.cx}" y="${snap.cy + 6}" text-anchor="middle" fill="#F8FAFC" font-family="monospace" font-size="18" font-weight="700">${progressPct.toFixed(0)}%</text>`,
    `    <text x="${snap.cx}" y="508" text-anchor="middle" fill="#CBD5E1" font-family="monospace" font-size="12">KINETICORB #11642 · ${preset.label.toUpperCase()} · t=${t.toFixed(1)}s · SEED ${seed}</text>`,
    `  </g>`,
    `</svg>`,
  ].join("\n");
}
