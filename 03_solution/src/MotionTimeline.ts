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
export const STAGE_WIDTH = 1200;
export const STAGE_HEIGHT = 740;
export const STAGE_CX = 600;
export const STAGE_CY = 366;
export const PROGRESS_RADIUS = 168;
export const PROGRESS_CIRCUMFERENCE = Number((2 * Math.PI * PROGRESS_RADIUS).toFixed(4));

export const PALETTES: PaletteTheme[] = [
  {
    id: "eclipse",
    label: "Amber Obsidian",
    swatch: "#F97316",
    skyTop: "#0B0A14",
    skyMid: "#171429",
    skyBottom: "#06050B",
    accent: "#EA580C",
    accentMid: "#F97316",
    accentLight: "#FED7AA",
    secondary: "#38BDF8",
    tertiary: "#FDBA74",
    ink: "#E2E8F0",
  },
  {
    id: "tideline",
    label: "Glacier Titanium",
    swatch: "#38BDF8",
    skyTop: "#07111A",
    skyMid: "#0E2336",
    skyBottom: "#040A10",
    accent: "#0284C7",
    accentMid: "#38BDF8",
    accentLight: "#E0F2FE",
    secondary: "#F59E0B",
    tertiary: "#7DD3FC",
    ink: "#E0F2FE",
  },
  {
    id: "solaris",
    label: "Champagne Gold",
    swatch: "#F59E0B",
    skyTop: "#110B07",
    skyMid: "#24170F",
    skyBottom: "#090604",
    accent: "#D97706",
    accentMid: "#F59E0B",
    accentLight: "#FEF3C7",
    secondary: "#FB7185",
    tertiary: "#FDE68A",
    ink: "#FEF3C7",
  },
  {
    id: "violet",
    label: "Amethyst Chrome",
    swatch: "#A855F7",
    skyTop: "#0B0815",
    skyMid: "#1C1333",
    skyBottom: "#06040C",
    accent: "#9333EA",
    accentMid: "#C084FC",
    accentLight: "#F3E8FF",
    secondary: "#2DD4BF",
    tertiary: "#E9D5FF",
    ink: "#F3E8FF",
  },
];

export const PRESETS: PresetConfig[] = [
  {
    id: "atomic-fusion",
    label: "Atomic Fusion",
    subtitle: "MAGNETIC CONFINEMENT · MOLTEN FERROFLUID",
    bg: "#0B0A14",
    bgInner: "#171429",
    accent: "#EA580C",
    accentMid: "#F97316",
    accentLight: "#FED7AA",
    secondary: "#38BDF8",
    tertiary: "#FDBA74",
    stdDeviation: 9,
    coreBaseRadius: 44,
    tiltDegs: [-24, 36, 96],
    phaseLabel: (t) => (t < 1.6 ? "Nucleation" : t < 4.0 ? "Orbit Lock" : t < 6.4 ? "Gooey Merge" : "Plasma Steady"),
  },
  {
    id: "gooey-droplets",
    label: "Gooey Droplets",
    subtitle: "SURFACE TENSION · LIQUID MERCURY COALESCENCE",
    bg: "#120C18",
    bgInner: "#261233",
    accent: "#E11D48",
    accentMid: "#FB7185",
    accentLight: "#FFE4E6",
    secondary: "#F59E0B",
    tertiary: "#FDA4AF",
    stdDeviation: 11,
    coreBaseRadius: 48,
    tiltDegs: [-12, 48, 108],
    phaseLabel: (t) => (t < 2.0 ? "Surface Tension" : t < 4.5 ? "Bridge Pinch" : t < 6.8 ? "Coalesce" : "Droplet Hold"),
  },
  {
    id: "orbit-calibration",
    label: "Orbit Calibration",
    subtitle: "PRECISION GIMBAL · HARMONIC PHASE LOCK",
    bg: "#09131C",
    bgInner: "#0F263B",
    accent: "#0284C7",
    accentMid: "#22D3EE",
    accentLight: "#CFFAFE",
    secondary: "#F97316",
    tertiary: "#7DD3FC",
    stdDeviation: 7,
    coreBaseRadius: 40,
    tiltDegs: [0, 60, 120],
    phaseLabel: (t) => (t < 2.0 ? "Axis Zero" : t < 4.0 ? "Harmonic Sweep" : t < 6.4 ? "Lock Step" : "Calibrated"),
  },
  {
    id: "plasma-vortex",
    label: "Plasma Vortex",
    subtitle: "CENTRIPETAL SPIRAL · CORONA TORUS",
    bg: "#150D12",
    bgInner: "#301221",
    accent: "#C026D3",
    accentMid: "#F43F5E",
    accentLight: "#FCE7F3",
    secondary: "#FB923C",
    tertiary: "#F0ABFC",
    stdDeviation: 10,
    coreBaseRadius: 45,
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
  const basePhase = seededUnit(seed, orbitIndex * 7 + electronIndex) * Math.PI * 2;
  const rotSign = orbitIndex % 2 === 0 ? 1 : -1;

  const sampleAt = (tt: number) => {
    const u = tt / DURATION_SEC;
    if (presetId === "gooey-droplets") {
      const angle = basePhase * 0.4 + orbitIndex * ((Math.PI * 2) / 3) + u * Math.PI * 2 + Math.floor(electronIndex / 2) * 0.52;
      const pairOffset = (electronIndex % 2 === 0 ? -0.16 : 0.16) + 0.1 * Math.sin(u * Math.PI * 4 + orbitIndex);
      const radialWave = 62 + 44 * (0.5 + 0.5 * Math.sin(u * Math.PI * 4 + orbitIndex * 2.1 + electronIndex * 0.7));
      const a = angle + pairOffset;
      return {
        x: Number((cx + Math.cos(a) * radialWave).toFixed(2)),
        y: Number((cy + Math.sin(a) * (radialWave * 0.88)).toFixed(2)),
        theta: a,
        prox: 1 - (radialWave - 62) / 44,
      };
    }

    if (presetId === "orbit-calibration") {
      const theta = (electronIndex / 4) * Math.PI * 2 + basePhase * 0.22 + u * Math.PI * 2 * (orbitIndex === 1 ? -1 : 1);
      const rad = (tiltDeg * Math.PI) / 180;
      const rx = 122 - orbitIndex * 10;
      const ry = 54 + orbitIndex * 6;
      const lx = Math.cos(theta) * rx;
      const ly = Math.sin(theta) * ry;
      return {
        x: Number((cx + lx * Math.cos(rad) - ly * Math.sin(rad)).toFixed(2)),
        y: Number((cy + lx * Math.sin(rad) + ly * Math.cos(rad)).toFixed(2)),
        theta,
        prox: 0.45 + 0.35 * Math.abs(Math.sin(theta)),
      };
    }

    if (presetId === "plasma-vortex") {
      const spiralPhase = basePhase + electronIndex * (Math.PI / 2) + u * Math.PI * 4 * (1 + orbitIndex * 0.22);
      const plunge = 50 + 82 * (0.5 - 0.5 * Math.cos(u * Math.PI * 4 + orbitIndex * 1.4 + electronIndex * 0.9));
      const rad = ((tiltDeg + tt * 10 * rotSign) * Math.PI) / 180;
      const lx = Math.cos(spiralPhase) * plunge;
      const ly = Math.sin(spiralPhase) * plunge * 0.82;
      return {
        x: Number((cx + lx * Math.cos(rad) - ly * Math.sin(rad)).toFixed(2)),
        y: Number((cy + lx * Math.sin(rad) + ly * Math.cos(rad)).toFixed(2)),
        theta: spiralPhase,
        prox: 1 - (plunge - 50) / 82,
      };
    }

    const rx = 104 + orbitIndex * 13;
    const ry = 52 + (orbitIndex % 2) * 14;
    const freq = (orbitIndex + 1) * 0.72 + electronIndex * 0.12;
    const rad = ((tiltDeg + tt * 5.5 * rotSign) * Math.PI) / 180;
    const theta = basePhase + u * Math.PI * 2 * freq;
    const pinch = 0.66 + 0.34 * Math.sin(theta * 2 + tt * 1.2);
    const lx = Math.cos(theta) * rx * pinch;
    const ly = Math.sin(theta) * ry * pinch;
    return {
      x: Number((cx + lx * Math.cos(rad) - ly * Math.sin(rad)).toFixed(2)),
      y: Number((cy + lx * Math.sin(rad) + ly * Math.cos(rad)).toFixed(2)),
      theta,
      prox: Math.max(0, 1 - (pinch - 0.32) / 0.68),
    };
  };

  const head = sampleAt(t);
  const mid = sampleAt(t - 0.16);
  const tail = sampleAt(t - 0.34);
  const trailPath = `M ${tail.x} ${tail.y} Q ${mid.x} ${mid.y} ${head.x} ${head.y}`;

  const baseR =
    presetId === "gooey-droplets"
      ? 18
      : presetId === "orbit-calibration"
        ? 12.5
        : presetId === "plasma-vortex"
          ? 15.5
          : 15.0;
  const r = Number(
    (baseR + head.prox * 5.5 + 2.4 * Math.sin(head.theta + t) + (electronIndex === 0 ? 3.5 : 0)).toFixed(2),
  );

  // Unified harmonized tonal colors so gooey fluid melts luxuriously without flat primary color clashing
  const fill =
    electronIndex === 0
      ? theme.accentLight
      : (orbitIndex + electronIndex) % 2 === 0
        ? theme.accentMid
        : theme.tertiary;

  return { x: head.x, y: head.y, r, fill, trailPath };
}
