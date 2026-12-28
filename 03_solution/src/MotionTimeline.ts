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
  lightTint: string;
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
export const STAGE_WIDTH = 760;
export const STAGE_HEIGHT = 580;
export const STAGE_CX = 380;
export const STAGE_CY = 282;
export const PROGRESS_RADIUS = 168;
export const PROGRESS_CIRCUMFERENCE = Number((2 * Math.PI * PROGRESS_RADIUS).toFixed(4));

export const PALETTES: PaletteTheme[] = [
  {
    id: "eclipse",
    label: "Molten Gunmetal",
    swatch: "#8B532C",
    skyTop: "#0B0C12",
    skyMid: "#171825",
    skyBottom: "#06070B",
    accent: "#282524",
    accentMid: "#3B312B",
    accentLight: "#FDE8CF",
    secondary: "#E2E8F0",
    tertiary: "#4E3B30",
    ink: "#E2E8F0",
    lightTint: "#FFFFFF",
  },
  {
    id: "tideline",
    label: "Liquid Titanium",
    swatch: "#38BDF8",
    skyTop: "#071018",
    skyMid: "#102133",
    skyBottom: "#04080D",
    accent: "#0369A1",
    accentMid: "#0EA5E9",
    accentLight: "#BAE6FD",
    secondary: "#F8FAFC",
    tertiary: "#38BDF8",
    ink: "#E0F2FE",
    lightTint: "#F0F9FF",
  },
  {
    id: "solaris",
    label: "Brushed Gold",
    swatch: "#F59E0B",
    skyTop: "#0F0C08",
    skyMid: "#21190F",
    skyBottom: "#070604",
    accent: "#B45309",
    accentMid: "#D97706",
    accentLight: "#FDE68A",
    secondary: "#FFFBEB",
    tertiary: "#F59E0B",
    ink: "#FEF3C7",
    lightTint: "#FFFBEB",
  },
  {
    id: "violet",
    label: "Iridescent Plum",
    swatch: "#A855F7",
    skyTop: "#0B0914",
    skyMid: "#1B1432",
    skyBottom: "#06050B",
    accent: "#7E22CE",
    accentMid: "#9333EA",
    accentLight: "#E9D5FF",
    secondary: "#E2E8F0",
    tertiary: "#C084FC",
    ink: "#F3E8FF",
    lightTint: "#FAF5FF",
  },
];

export const PRESETS: PresetConfig[] = [
  {
    id: "atomic-fusion",
    label: "Atomic Fusion",
    subtitle: "MAGNETIC TORUS · COALESCING FERROFLUID",
    bg: "#0B0C12",
    bgInner: "#171825",
    accent: "#282524",
    accentMid: "#3B312B",
    accentLight: "#FDE8CF",
    secondary: "#E2E8F0",
    tertiary: "#4E3B30",
    stdDeviation: 10.5,
    coreBaseRadius: 46,
    tiltDegs: [-24, 36, 96],
    phaseLabel: (t) => (t < 1.6 ? "Nucleation" : t < 4.0 ? "Orbit Lock" : t < 6.4 ? "Gooey Merge" : "Plasma Steady"),
  },
  {
    id: "gooey-droplets",
    label: "Gooey Droplets",
    subtitle: "SURFACE TENSION · LIQUID ALLOY BRIDGES",
    bg: "#120C18",
    bgInner: "#231430",
    accent: "#3B1422",
    accentMid: "#6D233D",
    accentLight: "#FBCFE8",
    secondary: "#F8FAFC",
    tertiary: "#9B3654",
    stdDeviation: 11,
    coreBaseRadius: 54,
    tiltDegs: [-12, 48, 108],
    phaseLabel: (t) => (t < 2.0 ? "Surface Tension" : t < 4.5 ? "Bridge Pinch" : t < 6.8 ? "Coalesce" : "Droplet Hold"),
  },
  {
    id: "orbit-calibration",
    label: "Orbit Calibration",
    subtitle: "GIMBAL QUADRATURE · HARMONIC CADENCE",
    bg: "#09131C",
    bgInner: "#102538",
    accent: "#172B40",
    accentMid: "#2A547A",
    accentLight: "#DBEAFE",
    secondary: "#F8FAFC",
    tertiary: "#437EB0",
    stdDeviation: 8.5,
    coreBaseRadius: 48,
    tiltDegs: [0, 60, 120],
    phaseLabel: (t) => (t < 2.0 ? "Axis Zero" : t < 4.0 ? "Harmonic Sweep" : t < 6.4 ? "Lock Step" : "Calibrated"),
  },
  {
    id: "plasma-vortex",
    label: "Plasma Vortex",
    subtitle: "SPIRAL CONTAINMENT · HIGH-FLUX CORE",
    bg: "#150D12",
    bgInner: "#2B1422",
    accent: "#2E1640",
    accentMid: "#552873",
    accentLight: "#F3E8FF",
    secondary: "#F8FAFC",
    tertiary: "#8144AB",
    stdDeviation: 10.5,
    coreBaseRadius: 52,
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
  // All 12 orbiters remain coupled inside the continuous liquid metal surface-tension envelope (34..74px)
  // so no isolated spheres drift detached like stray satellite marbles.
  const seedShift = (seededUnit(seed, 3) - 0.5) * 0.9;
  const u = t / DURATION_SEC;

  const sampleAt = (tt: number) => {
    const ut = tt / DURATION_SEC;
    const baseAngle = (electronIndex / 4) * Math.PI * 2 + seedShift + orbitIndex * 0.58;

    if (presetId === "gooey-droplets") {
      const a = baseAngle + ut * Math.PI * 2 * (orbitIndex === 1 ? -1 : 1);
      const wave = 0.5 + 0.5 * Math.sin(ut * Math.PI * 4 + orbitIndex * 2.09 + electronIndex * 1.1);
      const rOrbit = orbitIndex === 0 ? 40 + wave * 28 : orbitIndex === 1 ? 52 + (1 - wave) * 28 : 60 + wave * 28;
      return {
        x: Number((cx + Math.cos(a) * rOrbit).toFixed(2)),
        y: Number((cy + Math.sin(a) * rOrbit).toFixed(2)),
        a,
        prox: 1 - Math.min(1, (rOrbit - 40) / 50),
      };
    }

    if (presetId === "orbit-calibration") {
      const rad = (tiltDeg * Math.PI) / 180;
      const theta = baseAngle + ut * Math.PI * 2 * (orbitIndex === 1 ? -1 : 1);
      const rx = 56 + orbitIndex * 13;
      const ry = 42 + orbitIndex * 9;
      const lx = Math.cos(theta) * rx;
      const ly = Math.sin(theta) * ry;
      return {
        x: Number((cx + lx * Math.cos(rad) - ly * Math.sin(rad)).toFixed(2)),
        y: Number((cy + lx * Math.sin(rad) + ly * Math.cos(rad)).toFixed(2)),
        a: theta,
        prox: 0.55,
      };
    }

    if (presetId === "plasma-vortex") {
      const a = baseAngle + orbitIndex * 0.35 + ut * Math.PI * 4 * (1 + orbitIndex * 0.25);
      const plunge = 38 + 46 * (0.5 - 0.5 * Math.cos(ut * Math.PI * 4 + orbitIndex * 1.1 + electronIndex * 0.7));
      return {
        x: Number((cx + Math.cos(a) * plunge).toFixed(2)),
        y: Number((cy + Math.sin(a) * plunge).toFixed(2)),
        a,
        prox: 1 - Math.min(1, (plunge - 38) / 48),
      };
    }

    // Default "atomic-fusion": staggered multi-phase streams creating organic asymmetrical ferrofluid surging
    const spin = ut * Math.PI * 2 * (orbitIndex === 1 ? -1.15 : 1 + orbitIndex * 0.15);
    const a = baseAngle + spin;
    const harmonic = 0.5 + 0.5 * Math.sin(ut * Math.PI * 4 + orbitIndex * 1.7 + electronIndex * 1.35);
    const rx = orbitIndex === 0 ? 40 + harmonic * 28 : orbitIndex === 1 ? 50 + (1 - harmonic) * 28 : 58 + harmonic * 28;
    const ry = orbitIndex === 2 ? rx * 0.92 : rx;
    return {
      x: Number((cx + Math.cos(a) * rx).toFixed(2)),
      y: Number((cy + Math.sin(a) * ry).toFixed(2)),
      a,
      prox: 1 - Math.min(1, (rx - 40) / 50),
    };
  };

  const head = sampleAt(t);
  const mid = sampleAt(t - 0.19);
  const tail = sampleAt(t - 0.38);
  const trailPath = `M ${tail.x} ${tail.y} Q ${mid.x} ${mid.y} ${head.x} ${head.y}`;

  const baseR = orbitIndex === 0 ? 22 : orbitIndex === 1 ? 18 : 15;
  const r = Number((baseR + head.prox * 4 + 1.2 * Math.sin(u * Math.PI * 4 + orbitIndex)).toFixed(2));

  // Rich liquid gunmetal-bronze tone hierarchy so feSpecularLighting chrome highlights pop sharply
  const fill =
    orbitIndex === 0
      ? theme.accentMid
      : orbitIndex === 1
        ? theme.tertiary
        : theme.accent;

  return { x: head.x, y: head.y, r, fill, trailPath };
}
