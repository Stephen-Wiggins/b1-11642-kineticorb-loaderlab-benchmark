export type PresetId = "atomic-fusion" | "gooey-droplets" | "orbit-calibration" | "plasma-vortex";
export type PaletteId = "eclipse" | "tideline" | "solaris" | "violet";

export interface PaletteTheme {
  id: PaletteId;
  label: string;
  swatch: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  accent: string;
  accentMid: string;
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
  accentMid: string;
  accentLight: string;
  secondary: string;
  tertiary: string;
  stdDeviation: number;
  coreBaseRadius: number;
  tiltDegs: [number, number, number];
  phaseLabel: (t: number) => string;
}

export const DURATION_SEC = 8.0;
export const STAGE_WIDTH = 1080;
export const STAGE_HEIGHT = 760;
export const STAGE_CX = 540;
export const STAGE_CY = 368;
export const PROGRESS_RADIUS = 168;
export const PROGRESS_CIRCUMFERENCE = Number((2 * Math.PI * PROGRESS_RADIUS).toFixed(4));

export const PALETTES: PaletteTheme[] = [
  {
    id: "eclipse",
    label: "Titanium Ember",
    swatch: "#F97316",
    skyTop: "#0B0C12",
    skyMid: "#131521",
    skyBottom: "#06070B",
    accent: "#EA580C",
    accentMid: "#F97316",
    accentLight: "#FDE68A",
    secondary: "#E2E8F0",
    tertiary: "#FDBA74",
    ink: "#E2E8F0",
  },
  {
    id: "tideline",
    label: "Ice Mercury",
    swatch: "#38BDF8",
    skyTop: "#071018",
    skyMid: "#0E1D2D",
    skyBottom: "#04080D",
    accent: "#0284C7",
    accentMid: "#38BDF8",
    accentLight: "#E0F2FE",
    secondary: "#F8FAFC",
    tertiary: "#7DD3FC",
    ink: "#E0F2FE",
  },
  {
    id: "solaris",
    label: "Champagne Alloy",
    swatch: "#F59E0B",
    skyTop: "#0F0C08",
    skyMid: "#1D160E",
    skyBottom: "#070604",
    accent: "#D97706",
    accentMid: "#F59E0B",
    accentLight: "#FEF3C7",
    secondary: "#FFFBEB",
    tertiary: "#FDE68A",
    ink: "#FEF3C7",
  },
  {
    id: "violet",
    label: "Iris Chrome",
    swatch: "#A855F7",
    skyTop: "#0B0914",
    skyMid: "#18132B",
    skyBottom: "#06050B",
    accent: "#9333EA",
    accentMid: "#C084FC",
    accentLight: "#F3E8FF",
    secondary: "#E2E8F0",
    tertiary: "#D8B4FE",
    ink: "#F3E8FF",
  },
];

export const PRESETS: PresetConfig[] = [
  {
    id: "atomic-fusion",
    label: "Atomic Fusion",
    subtitle: "SYMMETRIC QUADRATURE · MOLTEN FERROFLUID",
    bg: "#0B0C12",
    bgInner: "#131521",
    accent: "#EA580C",
    accentMid: "#F97316",
    accentLight: "#FDE68A",
    secondary: "#E2E8F0",
    tertiary: "#FDBA74",
    stdDeviation: 9,
    coreBaseRadius: 42,
    tiltDegs: [-24, 36, 96],
    phaseLabel: (t) => (t < 1.6 ? "Nucleation" : t < 4.0 ? "Orbit Lock" : t < 6.4 ? "Gooey Merge" : "Plasma Steady"),
  },
  {
    id: "gooey-droplets",
    label: "Gooey Droplets",
    subtitle: "MENISCUS BREATHING · LIQUID PEARL CROWN",
    bg: "#120C18",
    bgInner: "#21132D",
    accent: "#E11D48",
    accentMid: "#FB7185",
    accentLight: "#FFE4E6",
    secondary: "#F8FAFC",
    tertiary: "#FDA4AF",
    stdDeviation: 11,
    coreBaseRadius: 46,
    tiltDegs: [-12, 48, 108],
    phaseLabel: (t) => (t < 2.0 ? "Surface Tension" : t < 4.5 ? "Bridge Pinch" : t < 6.8 ? "Coalesce" : "Droplet Hold"),
  },
  {
    id: "orbit-calibration",
    label: "Orbit Calibration",
    subtitle: "GIMBAL QUADRATURE · HARMONIC CADENCE",
    bg: "#09131C",
    bgInner: "#0F2334",
    accent: "#0284C7",
    accentMid: "#38BDF8",
    accentLight: "#E0F2FE",
    secondary: "#F8FAFC",
    tertiary: "#7DD3FC",
    stdDeviation: 7,
    coreBaseRadius: 38,
    tiltDegs: [0, 60, 120],
    phaseLabel: (t) => (t < 2.0 ? "Axis Zero" : t < 4.0 ? "Harmonic Sweep" : t < 6.4 ? "Lock Step" : "Calibrated"),
  },
  {
    id: "plasma-vortex",
    label: "Plasma Vortex",
    subtitle: "CENTRIPETAL HELIX · CORONA TORUS",
    bg: "#150D12",
    bgInner: "#291421",
    accent: "#C026D3",
    accentMid: "#F43F5E",
    accentLight: "#FCE7F3",
    secondary: "#F8FAFC",
    tertiary: "#F0ABFC",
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
      accentMid: preset.accentMid,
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
  // Phase-locked symmetrical orbital choreography:
  // Ring 0 (orbitIndex=0): 4 inner lobes forming clean symmetric clover meniscus around core
  // Ring 1 (orbitIndex=1): 4 mid counter-rotating droplets catching meniscus wakes
  // Ring 2 (orbitIndex=2): 4 outer sleek satellites gliding cleanly inside the R=168 chronograph
  const seedShift = (seededUnit(seed, 3) - 0.5) * 0.85;
  const u = t / DURATION_SEC;

  const sampleAt = (tt: number) => {
    const ut = tt / DURATION_SEC;
    const baseAngle = (electronIndex / 4) * Math.PI * 2 + seedShift;

    if (presetId === "gooey-droplets") {
      const rot = ut * Math.PI * 2 * (orbitIndex === 1 ? -1 : 1) + orbitIndex * 0.52;
      const a = baseAngle + rot;
      const wave = 0.5 + 0.5 * Math.sin(ut * Math.PI * 4 + orbitIndex * 2.09);
      const rOrbit = orbitIndex === 0 ? 48 + wave * 34 : orbitIndex === 1 ? 82 + (1 - wave) * 28 : 124;
      return {
        x: Number((cx + Math.cos(a) * rOrbit).toFixed(2)),
        y: Number((cy + Math.sin(a) * rOrbit).toFixed(2)),
        a,
        prox: 1 - Math.min(1, (rOrbit - 48) / 80),
      };
    }

    if (presetId === "orbit-calibration") {
      const rad = (tiltDeg * Math.PI) / 180;
      const theta = baseAngle + ut * Math.PI * 2 * (orbitIndex === 1 ? -1 : 1);
      const rx = orbitIndex === 0 ? 64 : orbitIndex === 1 ? 98 : 132;
      const ry = orbitIndex === 0 ? 64 : orbitIndex === 1 ? 58 : 74;
      const lx = Math.cos(theta) * rx;
      const ly = Math.sin(theta) * ry;
      return {
        x: Number((cx + lx * Math.cos(rad) - ly * Math.sin(rad)).toFixed(2)),
        y: Number((cy + lx * Math.sin(rad) + ly * Math.cos(rad)).toFixed(2)),
        a: theta,
        prox: 0.45,
      };
    }

    if (presetId === "plasma-vortex") {
      const a = baseAngle + orbitIndex * 0.78 + ut * Math.PI * 4 * (1 + orbitIndex * 0.25);
      const plunge = orbitIndex === 0 ? 46 + 34 * (0.5 - 0.5 * Math.cos(ut * Math.PI * 4)) : orbitIndex === 1 ? 76 + 32 * (0.5 + 0.5 * Math.sin(ut * Math.PI * 4)) : 128;
      return {
        x: Number((cx + Math.cos(a) * plunge).toFixed(2)),
        y: Number((cy + Math.sin(a) * plunge).toFixed(2)),
        a,
        prox: 1 - Math.min(1, (plunge - 46) / 82),
      };
    }

    // Default: "atomic-fusion" — balanced quadrature ferrofluid flower + outer elliptical bezel ring
    const spin = ut * Math.PI * 2 * (orbitIndex === 1 ? -1 : 1);
    const a = baseAngle + spin + orbitIndex * (Math.PI / 4);
    const harmonic = 0.5 + 0.5 * Math.sin(ut * Math.PI * 4 + orbitIndex * 1.57);
    const rx = orbitIndex === 0 ? 48 + harmonic * 28 : orbitIndex === 1 ? 76 + (1 - harmonic) * 32 : 126;
    const ry = orbitIndex === 2 ? 126 : rx;
    return {
      x: Number((cx + Math.cos(a) * rx).toFixed(2)),
      y: Number((cy + Math.sin(a) * ry).toFixed(2)),
      a,
      prox: 1 - Math.min(1, (rx - 48) / 80),
    };
  };

  const head = sampleAt(t);
  const mid = sampleAt(t - 0.14);
  const tail = sampleAt(t - 0.28);
  const trailPath = `M ${tail.x} ${tail.y} Q ${mid.x} ${mid.y} ${head.x} ${head.y}`;

  const baseR = orbitIndex === 0 ? 19 : orbitIndex === 1 ? 13.5 : 8.5;
  const r = Number((baseR + head.prox * 4.5 + 1.4 * Math.sin(u * Math.PI * 4 + orbitIndex)).toFixed(2));

  // Cohesive unified metallic ember gradient scale
  const fill =
    orbitIndex === 0
      ? theme.accentMid
      : orbitIndex === 1
        ? theme.tertiary
        : theme.accentLight;

  return { x: head.x, y: head.y, r, fill, trailPath };
}
