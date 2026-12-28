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
}

export interface KineticOrbSnapshot {
  cx: number;
  cy: number;
  width: number;
  height: number;
  coreRadius: number;
  blurStdDev: number;
  dashArray: number;
  dashOffset: number;
  orbitEllipses: Array<{ rx: number; ry: number; tiltDeg: number; color: string }>;
  orbiters: OrbNode[];
  fieldRings: number[];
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
  const cy = 268;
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
      });
    }
  }

  const corePulse = reducedMotion ? 0 : 4.2 * Math.sin(effectiveT * 2.4);
  const coreRadius = Number((30 + corePulse + (progressPct / 100) * 6).toFixed(2));

  return {
    cx,
    cy,
    width: 800,
    height: 540,
    coreRadius,
    blurStdDev,
    dashArray: PROGRESS_CIRCUMFERENCE,
    dashOffset: progressDashOffset(progressPct),
    orbitEllipses: preset.tiltDegs.map((tiltDeg, idx) => ({
      rx: 136 + idx * 8,
      ry: 54 + (idx % 2) * 8,
      tiltDeg,
      color: idx % 2 === 0 ? preset.secondary : preset.accent,
    })),
    orbiters,
    fieldRings: [96, 132, 168, 208],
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
        `    <circle cx="${snap.cx}" cy="${snap.cy}" r="${r}" fill="none" stroke="#2D2B4C" stroke-width="1" stroke-dasharray="5 6" />`,
    )
    .join("\n");

  const ellipsesXml = snap.orbitEllipses
    .map(
      (el) =>
        `    <ellipse cx="${snap.cx}" cy="${snap.cy}" rx="${el.rx}" ry="${el.ry}" transform="rotate(${el.tiltDeg} ${snap.cx} ${snap.cy})" fill="none" stroke="${el.color}" stroke-opacity="0.38" stroke-width="1.5" />`,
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
    `    <filter id="kinetic-gooey" x="-25%" y="-25%" width="150%" height="150%">`,
    `      <feGaussianBlur in="SourceGraphic" stdDeviation="${snap.blurStdDev}" result="blur" />`,
    `      <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" result="goo" />`,
    `      <feComposite in="SourceGraphic" in2="goo" operator="atop" />`,
    `    </filter>`,
    `  </defs>`,
    `  <rect width="${snap.width}" height="${snap.height}" fill="${preset.bg}" />`,
    `  <g data-layer="field" visibility="${layers.field ? "visible" : "hidden"}">`,
    ringsXml,
    ellipsesXml,
    `  </g>`,
    `  <g data-layer="gooey-orbits" visibility="${layers["gooey-orbits"] ? "visible" : "hidden"}">`,
    `    <g filter="url(#kinetic-gooey)">`,
    `      <circle data-core="true" cx="${snap.cx}" cy="${snap.cy}" r="${snap.coreRadius}" fill="${preset.accent}" />`,
    orbitersXml,
    `    </g>`,
    `  </g>`,
    `  <g data-layer="progress-hud" visibility="${layers["progress-hud"] ? "visible" : "hidden"}">`,
    `    <circle cx="${snap.cx}" cy="${snap.cy}" r="${PROGRESS_RADIUS}" fill="none" stroke="#282644" stroke-width="8" />`,
    `    <circle data-progress-ring="true" cx="${snap.cx}" cy="${snap.cy}" r="${PROGRESS_RADIUS}" fill="none" stroke="${preset.accent}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${snap.dashArray}" stroke-dashoffset="${snap.dashOffset}" transform="rotate(-90 ${snap.cx} ${snap.cy})" />`,
    `    <text x="${snap.cx}" y="490" text-anchor="middle" fill="#E2E8F0" font-family="monospace" font-size="14">KineticOrb #11642 | preset=${preset.id} | t=${t.toFixed(1)}s | progress=${progressPct.toFixed(0)}% | seed=${seed}</text>`,
    `  </g>`,
    `</svg>`,
  ].join("\n");
}
