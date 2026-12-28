export type PresetId = "atomic-fusion" | "gooey-droplets" | "orbit-calibration" | "plasma-vortex";
export type PaletteId = "eclipse" | "tideline" | "solaris" | "violet";

export interface PaletteTheme {
  id: PaletteId;
  label: string;
  swatch: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  glowCore: string;
  accent: string;
  accentLight: string;
  secondary: string;
  tertiary: string;
  ink: string;
}

export interface PresetConfig {
  id: PresetId;
  label: string;
  subtitle: string;
  bg: string;
  bgInner: string;
  accent: string;
  accentLight: string;
  secondary: string;
  tertiary: string;
  stdDeviation: number;
  coreBaseRadius: number;
  tiltDegs: [number, number, number];
  phaseLabel: (t: number) => string;
}

export const DURATION_SEC = 8.0;
export const STAGE_WIDTH = 1200;
export const STAGE_HEIGHT = 740;
export const STAGE_CX = 600;
export const STAGE_CY = 362;
export const PROGRESS_RADIUS = 168;
export const PROGRESS_CIRCUMFERENCE = Number((2 * Math.PI * PROGRESS_RADIUS).toFixed(4));

export const PALETTES: PaletteTheme[] = [
  {
    id: "eclipse",
    label: "日食曜石",
    swatch: "#F97316",
    skyTop: "#0B0A14",
    skyMid: "#141226",
    skyBottom: "#07060D",
    glowCore: "#2A1812",
    accent: "#F97316",
    accentLight: "#FED7AA",
    secondary: "#22D3EE",
    tertiary: "#A78BFA",
    ink: "#E2E8F0",
  },
  {
    id: "tideline",
    label: "深海钴青",
    swatch: "#22D3EE",
    skyTop: "#06121A",
    skyMid: "#0B2433",
    skyBottom: "#040D13",
    glowCore: "#0E2D38",
    accent: "#22D3EE",
    accentLight: "#CFFAFE",
    secondary: "#F97316",
    tertiary: "#38BDF8",
    ink: "#E0F2FE",
  },
  {
    id: "solaris",
    label: "熔金日冕",
    swatch: "#FBBF24",
    skyTop: "#110B07",
    skyMid: "#23150E",
    skyBottom: "#0A0604",
    glowCore: "#361C0E",
    accent: "#F59E0B",
    accentLight: "#FEF3C7",
    secondary: "#FB7185",
    tertiary: "#38BDF8",
    ink: "#FEF3C7",
  },
  {
    id: "violet",
    label: "极光紫晶",
    swatch: "#C084FC",
    skyTop: "#0B0816",
    skyMid: "#1A1233",
    skyBottom: "#07050F",
    glowCore: "#281542",
    accent: "#C084FC",
    accentLight: "#F3E8FF",
    secondary: "#2DD4BF",
    tertiary: "#F472B6",
    ink: "#F3E8FF",
  },
];

export const PRESETS: PresetConfig[] = [
  {
    id: "atomic-fusion",
    label: "Atomic Fusion",
    subtitle: "MAGNETIC CONFINEMENT · KEPLERIAN FERROFLUID",
    bg: "#0B0A14",
    bgInner: "#181530",
    accent: "#F97316",
    accentLight: "#FDE68A",
    secondary: "#22D3EE",
    tertiary: "#A78BFA",
    stdDeviation: 9,
    coreBaseRadius: 42,
    tiltDegs: [-24, 36, 96],
    phaseLabel: (t) => (t < 1.6 ? "Nucleation" : t < 4.0 ? "Orbit Lock" : t < 6.4 ? "Gooey Merge" : "Plasma Steady"),
  },
  {
    id: "gooey-droplets",
    label: "Gooey Droplets",
    subtitle: "MENISCUS COALESCENCE · COUPLED LIQUID BRIDGES",
    bg: "#120C18",
    bgInner: "#271238",
    accent: "#FB7185",
    accentLight: "#FDE047",
    secondary: "#C084FC",
    tertiary: "#22D3EE",
    stdDeviation: 11,
    coreBaseRadius: 46,
    tiltDegs: [-12, 48, 108],
    phaseLabel: (t) => (t < 2.0 ? "Surface Tension" : t < 4.5 ? "Bridge Pinch" : t < 6.8 ? "Coalesce" : "Droplet Hold"),
  },
  {
    id: "orbit-calibration",
    label: "Orbit Calibration",
    subtitle: "VERNIER GIMBAL LOCK · HARMONIC CADENCE",
    bg: "#09131C",
    bgInner: "#0F273B",
    accent: "#22D3EE",
    accentLight: "#E0F2FE",
    secondary: "#F97316",
    tertiary: "#34D399",
    stdDeviation: 7,
    coreBaseRadius: 38,
    tiltDegs: [0, 60, 120],
    phaseLabel: (t) => (t < 2.0 ? "Axis Zero" : t < 4.0 ? "Harmonic Sweep" : t < 6.4 ? "Lock Step" : "Calibrated"),
  },
  {
    id: "plasma-vortex",
    label: "Plasma Vortex",
    subtitle: "ARCHIMEDEAN FLUX · CENTRIPETAL MERGE",
    bg: "#150D12",
    bgInner: "#331222",
    accent: "#F43F5E",
    accentLight: "#FDE68A",
    secondary: "#FB923C",
    tertiary: "#2DD4BF",
    stdDeviation: 10,
    coreBaseRadius: 44,
    tiltDegs: [-36, 24, 84],
    phaseLabel: (t) => (t < 1.8 ? "Ignite" : t < 4.2 ? "Vortex Spin" : t < 6.5 ? "Flux Surge" : "Core Peak"),
  },
];

export const BOOKMARKS = [
  { id: "bm-0", label: "0%", t: 0.0, progress: 0 },
  { id: "bm-1", label: "20%", t: 1.6, progress: 20 },
  { id: "bm-2", label: "50%", t: 4.0, progress: 50 },
  { id: "bm-3", label: "80%", t: 6.4, progress: 80 },
  { id: "bm-4", label: "100%", t: 8.0, progress: 100 },
] as const;

export function clampTime(t: number): number {
  return Number(Math.max(0, Math.min(DURATION_SEC, t)).toFixed(4));
}

export function clampProgress(p: number): number {
  return Number(Math.max(0, Math.min(100, p)).toFixed(2));
}

export function progressDashOffset(progressPct: number): number {
  const p = clampProgress(progressPct);
  return Number((PROGRESS_CIRCUMFERENCE * (1 - p / 100)).toFixed(4));
}

export function seededUnit(seed: number, index: number): number {
  const x = Math.sin(seed * 12.9898 + index * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function resolvePalette(presetId: PresetId, paletteId: PaletteId): PaletteTheme {
  const base = PALETTES.find((p) => p.id === paletteId) ?? PALETTES[0];
  if (presetId === "atomic-fusion" && paletteId === "eclipse") return base;
  const preset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];
  if (paletteId === "eclipse") {
    return {
      ...base,
      skyTop: preset.bg,
      skyMid: preset.bgInner,
      accent: preset.accent,
      accentLight: preset.accentLight,
      secondary: preset.secondary,
      tertiary: preset.tertiary,
    };
  }
  return base;
}

export function computeOrbiterPosition(
  cx: number,
  cy: number,
  orbitIndex: number,
  electronIndex: number,
  tiltDeg: number,
  t: number,
  seed: number,
  presetId: PresetId,
  theme: PaletteTheme,
): { x: number; y: number; r: number; fill: string; trailPath: string } {
  // Position satellites tightly inside & around the core meniscus zone (46..138px)
  // so feGaussianBlur + feColorMatrix visibly forms molten liquid necks & merges.
  const basePhase = seededUnit(seed, orbitIndex * 7 + electronIndex) * Math.PI * 2;
  const rotSign = orbitIndex % 2 === 0 ? 1 : -1;

  const sampleAt = (tt: number) => {
    const u = tt / DURATION_SEC;
    if (presetId === "gooey-droplets") {
      // Paired ferrofluid pearls pinching into and out of the central core
      const angle = basePhase * 0.45 + orbitIndex * ((Math.PI * 2) / 3) + u * Math.PI * 2 + Math.floor(electronIndex / 2) * 0.55;
      const pairOffset = (electronIndex % 2 === 0 ? -0.18 : 0.18) + 0.12 * Math.sin(u * Math.PI * 4 + orbitIndex);
      const radialWave = 64 + 48 * (0.5 + 0.5 * Math.sin(u * Math.PI * 4 + orbitIndex * 2.1 + electronIndex * 0.7));
      const a = angle + pairOffset;
      return {
        x: Number((cx + Math.cos(a) * radialWave).toFixed(2)),
        y: Number((cy + Math.sin(a) * (radialWave * 0.86)).toFixed(2)),
        theta: a,
        prox: 1 - (radialWave - 64) / 48,
      };
    }

    if (presetId === "orbit-calibration") {
      // Crisp symmetric gimbal ellipses aligned strictly to 0/60/120 deg planes
      const theta = (electronIndex / 4) * Math.PI * 2 + basePhase * 0.25 + u * Math.PI * 2 * (orbitIndex === 1 ? -1 : 1);
      const rad = (tiltDeg * Math.PI) / 180;
      const rx = 128 - orbitIndex * 10;
      const ry = 54 + orbitIndex * 6;
      const lx = Math.cos(theta) * rx;
      const ly = Math.sin(theta) * ry;
      return {
        x: Number((cx + lx * Math.cos(rad) - ly * Math.sin(rad)).toFixed(2)),
        y: Number((cy + lx * Math.sin(rad) + ly * Math.cos(rad)).toFixed(2)),
        theta,
        prox: 0.4 + 0.4 * Math.abs(Math.sin(theta)),
      };
    }

    if (presetId === "plasma-vortex") {
      // Centripetal logarithmic vortex plunging repeatedly across the central plasma well
      const spiralPhase = basePhase + electronIndex * (Math.PI / 2) + u * Math.PI * 4 * (1 + orbitIndex * 0.25);
      const plunge = 52 + 86 * (0.5 - 0.5 * Math.cos(u * Math.PI * 4 + orbitIndex * 1.4 + electronIndex * 0.9));
      const rad = ((tiltDeg + tt * 12 * rotSign) * Math.PI) / 180;
      const lx = Math.cos(spiralPhase) * plunge;
      const ly = Math.sin(spiralPhase) * plunge * 0.78;
      return {
        x: Number((cx + lx * Math.cos(rad) - ly * Math.sin(rad)).toFixed(2)),
        y: Number((cy + lx * Math.sin(rad) + ly * Math.cos(rad)).toFixed(2)),
        theta: spiralPhase,
        prox: 1 - (plunge - 52) / 86,
      };
    }

    // Default: "atomic-fusion" — harmonic precessing ferrofluid containment orbits
    const rx = 112 + orbitIndex * 14;
    const ry = 52 + (orbitIndex % 2) * 14;
    const freq = (orbitIndex + 1) * 0.75 + electronIndex * 0.12;
    const rad = ((tiltDeg + tt * 6 * rotSign) * Math.PI) / 180;
    const theta = basePhase + u * Math.PI * 2 * freq;
    const pinch = 0.68 + 0.36 * Math.sin(theta * 2 + tt * 1.25);
    const lx = Math.cos(theta) * rx * pinch;
    const ly = Math.sin(theta) * ry * pinch;
    return {
      x: Number((cx + lx * Math.cos(rad) - ly * Math.sin(rad)).toFixed(2)),
      y: Number((cy + lx * Math.sin(rad) + ly * Math.cos(rad)).toFixed(2)),
      theta,
      prox: Math.max(0, 1 - (pinch - 0.32) / 0.72),
    };
  };

  const head = sampleAt(t);
  const mid = sampleAt(t - 0.16);
  const tail = sampleAt(t - 0.34);
  const trailPath = `M ${tail.x} ${tail.y} Q ${mid.x} ${mid.y} ${head.x} ${head.y}`;

  const baseR =
    presetId === "gooey-droplets"
      ? 16.5
      : presetId === "orbit-calibration"
        ? 11.5
        : presetId === "plasma-vortex"
          ? 14.0
          : 13.5;
  const r = Number(
    (baseR + head.prox * 5.2 + 2.5 * Math.sin(head.theta + t) + (electronIndex === 0 ? 3.5 : 0)).toFixed(2),
  );

  const fill =
    electronIndex === 0
      ? theme.accentLight
      : (orbitIndex + electronIndex) % 2 === 0
        ? theme.accent
        : theme.secondary;

  return { x: head.x, y: head.y, r, fill, trailPath };
}
