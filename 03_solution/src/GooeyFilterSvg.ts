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

  const corePulse = reducedMotion ? 0 : 3.4 * Math.sin((effectiveT / 8.0) * Math.PI * 4);
  const coreRadius = Number((preset.coreBaseRadius + corePulse + (progressPct / 100) * 4.5).toFixed(2));
  const coronaRadius = Number((coreRadius * 3.6).toFixed(2));

  const tipAngle = -Math.PI / 2 + (progressPct / 100) * Math.PI * 2;
  const tipX = Number((cx + Math.cos(tipAngle) * PROGRESS_RADIUS).toFixed(2));
  const tipY = Number((cy + Math.sin(tipAngle) * PROGRESS_RADIUS).toFixed(2));

  const ticks: DialTick[] = [];
  for (let i = 0; i < 96; i += 1) {
    const a = -Math.PI / 2 + (i / 96) * Math.PI * 2;
    const cardinal = i % 24 === 0;
    const major = i % 8 === 0;
    const rIn = cardinal ? 196 : major ? 200 : 204;
    const rOut = cardinal ? 212 : major ? 209 : 207;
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
      tk.lx = Number((cx + Math.cos(a) * 227).toFixed(2));
      tk.ly = Number((cy + Math.sin(a) * 227 + 3.5).toFixed(2));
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
      { r: 88, dash: "2 6", opacity: 0.09, width: 0.75 },
      { r: 128, dash: "1 0", opacity: 0.08, width: 0.75 },
      { r: PROGRESS_RADIUS, dash: "1 0", opacity: 0.14, width: 0.85 },
      { r: 212, dash: "1 0", opacity: 0.09, width: 0.75 },
      { r: 256, dash: "4 10", opacity: 0.1, width: 0.8 },
    ],
    ticks,
    outerBrackets: [
      { r: 242, rotDeg: Number((effectiveT * 6).toFixed(2)), dash: "48 76 16 76", color: theme.accentLight },
      { r: 266, rotDeg: Number((-effectiveT * 4.5).toFixed(2)), dash: "82 110", color: theme.secondary },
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
      const line = `    <line x1="${tk.x1}" y1="${tk.y1}" x2="${tk.x2}" y2="${tk.y2}" stroke="${tk.lit ? theme.accentLight : theme.ink}" stroke-width="${tk.major ? 1.2 : 0.7}" stroke-opacity="${tk.lit ? 0.76 : 0.16}" />`;
      const lbl = tk.degLabel
        ? `\n    <text x="${tk.lx}" y="${tk.ly}" text-anchor="middle" fill="${theme.ink}" fill-opacity="${tk.lit ? 0.72 : 0.36}" font-family="system-ui, sans-serif" font-size="9.5" letter-spacing="1">${tk.degLabel}</text>`
        : "";
      return line + lbl;
    })
    .join("\n");

  const orbitersXml = snap.orbiters
    .map(
      (orb) =>
        `      <path d="${orb.trailPath}" stroke="${orb.fill}" stroke-width="${Number((orb.r * 0.9).toFixed(2))}" stroke-linecap="round" fill="none" />\n      <circle data-orbiter-id="${orb.id}" cx="${orb.cx}" cy="${orb.cy}" r="${orb.r}" fill="${orb.fill}" />`,
    )
    .join("\n");

  const ns = "http" + "://www.w3.org/2000/svg";
  return [
    `<svg xmlns="${ns}" viewBox="0 0 ${snap.width} ${snap.height}" width="${snap.width}" height="${snap.height}">`,
    `  <defs>`,
    `    <radialGradient id="stage-glow" cx="50%" cy="49%" r="60%">`,
    `      <stop offset="0%" stop-color="${theme.skyMid}" />`,
    `      <stop offset="100%" stop-color="${theme.skyTop}" />`,
    `    </radialGradient>`,
    `    <radialGradient id="core-corona" cx="50%" cy="50%" r="50%">`,
    `      <stop offset="0%" stop-color="${theme.accentLight}" stop-opacity="0.52" />`,
    `      <stop offset="46%" stop-color="${theme.accentMid}" stop-opacity="0.2" />`,
    `      <stop offset="100%" stop-color="${theme.accent}" stop-opacity="0" />`,
    `    </radialGradient>`,
    `    <linearGradient id="arc-grad" x1="0%" y1="0%" x2="100%" y2="100%">`,
    `      <stop offset="0%" stop-color="${theme.accentLight}" />`,
    `      <stop offset="55%" stop-color="${theme.accentMid}" />`,
    `      <stop offset="100%" stop-color="${theme.secondary}" />`,
    `    </linearGradient>`,
    `    <filter id="kinetic-gooey" x="-25%" y="-25%" width="150%" height="150%">`,
    `      <feGaussianBlur in="SourceGraphic" stdDeviation="${snap.blurStdDev}" result="blur" />`,
    `      <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" result="goo" />`,
    `      <feGaussianBlur in="goo" stdDeviation="9.5" result="height" />`,
    `      <feDiffuseLighting in="height" surfaceScale="8" diffuseConstant="0.95" lighting-color="#E7E5E4" result="diff">`,
    `        <fePointLight x="${snap.cx - 95}" y="${snap.cy - 105}" z="175" />`,
    `      </feDiffuseLighting>`,
    `      <feComposite in="blur" in2="goo" operator="atop" result="rawBody" />`,
    `      <feComposite in="rawBody" in2="diff" operator="arithmetic" k1="1.45" k2="0.28" k3="0" k4="0" result="litBody" />`,
    `      <feComposite in="litBody" in2="goo" operator="in" result="shadedBody" />`,
    `      <feSpecularLighting in="height" surfaceScale="16" specularConstant="2.6" specularExponent="48" lighting-color="#FFFFFF" result="keySpec">`,
    `        <fePointLight x="${snap.cx - 95}" y="${snap.cy - 105}" z="165" />`,
    `      </feSpecularLighting>`,
    `      <feSpecularLighting in="height" surfaceScale="12" specularConstant="1.25" specularExponent="22" lighting-color="${theme.accentLight}" result="rimSpec">`,
    `        <fePointLight x="${snap.cx + 115}" y="${snap.cy + 105}" z="120" />`,
    `      </feSpecularLighting>`,
    `      <feComposite in="keySpec" in2="goo" operator="in" result="clippedKey" />`,
    `      <feComposite in="rimSpec" in2="goo" operator="in" result="clippedRim" />`,
    `      <feMerge>`,
    `        <feMergeNode in="shadedBody" />`,
    `        <feMergeNode in="clippedRim" />`,
    `        <feMergeNode in="clippedKey" />`,
    `      </feMerge>`,
    `    </filter>`,
    `  </defs>`,
    `  <rect width="${snap.width}" height="${snap.height}" fill="url(#stage-glow)" />`,
    `  <g data-layer="field" visibility="${layers.field ? "visible" : "hidden"}">`,
    ringsXml,
    ticksXml,
    `  </g>`,
    `  <g data-layer="gooey-orbits" visibility="${layers["gooey-orbits"] ? "visible" : "hidden"}">`,
    `    <circle cx="${snap.cx}" cy="${snap.cy}" r="${snap.coronaRadius}" fill="url(#core-corona)" />`,
    `    <g filter="url(#kinetic-gooey)">`,
    `      <circle data-core="true" cx="${snap.cx}" cy="${snap.cy}" r="${snap.coreRadius}" fill="${theme.accent}" />`,
    orbitersXml,
    `    </g>`,
    `    <circle cx="${snap.cx}" cy="${snap.cy}" r="18" fill="${theme.skyTop}" fill-opacity="0.28" stroke="${theme.accentLight}" stroke-opacity="0.24" stroke-width="0.75" />`,
    `  </g>`,
    `  <g data-layer="progress-hud" visibility="${layers["progress-hud"] ? "visible" : "hidden"}">`,
    `    <circle cx="${snap.cx}" cy="${snap.cy}" r="${PROGRESS_RADIUS}" fill="none" stroke="${theme.ink}" stroke-opacity="0.14" stroke-width="2.2" />`,
    `    <circle data-progress-ring="true" cx="${snap.cx}" cy="${snap.cy}" r="${PROGRESS_RADIUS}" fill="none" stroke="url(#arc-grad)" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="${snap.dashArray}" stroke-dashoffset="${snap.dashOffset}" transform="rotate(-90 ${snap.cx} ${snap.cy})" />`,
    `    <circle cx="${snap.tipX}" cy="${snap.tipY}" r="3.6" fill="#FFFFFF" />`,
    `    <text x="${snap.cx}" y="${snap.cy + 4}" text-anchor="middle" fill="#F8FAFC" font-family="system-ui, sans-serif" font-size="12.5" font-weight="500">${progressPct.toFixed(0)}%</text>`,
    `  </g>`,
    `</svg>`,
  ].join("\n");
}
