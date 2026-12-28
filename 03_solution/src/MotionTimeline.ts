export type PresetId = "atomic-fusion" | "gooey-droplets" | "orbit-calibration" | "plasma-vortex";
export type PaletteId = "eclipse" | "tideline" | "solaris" | "violet";

export interface PaletteTheme {
  id: PaletteId;
  label: string;
  swatch: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  horizonFill: string;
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
  tiltDegs: [number, number, number];
  phaseLabel: (t: number) => string;
}

export const DURATION_SEC = 8.0;
export const STAGE_WIDTH = 1200;
export const STAGE_HEIGHT = 740;
export const STAGE_CX = 600;
export const STAGE_CY = 358;
export const PROGRESS_RADIUS = 168;
export const PROGRESS_CIRCUMFERENCE = Number((2 * Math.PI * PROGRESS_RADIUS).toFixed(4));

export const PALETTES: PaletteTheme[] = [
  {
    id: "eclipse",
    label: "日食曜石",
    swatch: "#F97316",
    skyTop: "#060814",
    skyMid: "#111B33",
    skyBottom: "#090D1C",
    horizonFill: "#1E293B",
    accent: "#F97316",
    accentLight: "#FDE68A",
    secondary: "#38BDF8",
    tertiary: "#A78BFA",
    ink: "#E2E8F0",
  },
  {
    id: "tideline",
    label: "深海日冕",
    swatch: "#22D3EE",
    skyTop: "#05141C",
    skyMid: "#0B2C3B",
    skyBottom: "#041019",
    horizonFill: "#0F4C5C",
    accent: "#22D3EE",
    accentLight: "#CCFBF1",
    secondary: "#FB7185",
    tertiary: "#38BDF8",
    ink: "#E0F2FE",
  },
  {
    id: "solaris",
    label: "金辉熔芯",
    swatch: "#FBBF24",
    skyTop: "#120B08",
    skyMid: "#2A1610",
    skyBottom: "#0C0706",
    horizonFill: "#431407",
    accent: "#F59E0B",
    accentLight: "#FEF3C7",
    secondary: "#FB923C",
    tertiary: "#F43F5E",
    ink: "#FEF3C7",
  },
  {
    id: "violet",
    label: "极光紫晶",
    swatch: "#C084FC",
    skyTop: "#0A0716",
    skyMid: "#1F133D",
    skyBottom: "#080512",
    horizonFill: "#3B0764",
    accent: "#C084FC",
    accentLight: "#F5D0FE",
    secondary: "#2DD4BF",
    tertiary: "#F472B6",
    ink: "#F3E8FF",
  },
];

export const PRESETS: PresetConfig[] = [
  {
    id: "atomic-fusion",
    label: "Atomic Fusion",
    subtitle: "日冕磁约束实验室 · SOLAR CONTAINMENT",
    bg: "#090B16",
    bgInner: "#1C1838",
    accent: "#F97316",
    accentLight: "#FEF08A",
    secondary: "#38BDF8",
    tertiary: "#A78BFA",
    stdDeviation: 9,
    tiltDegs: [-26, 34, 94],
    phaseLabel: (t) => (t < 1.6 ? "Nucleation" : t < 4.0 ? "Orbit Lock" : t < 6.4 ? "Gooey Merge" : "Plasma Steady"),
  },
  {
    id: "gooey-droplets",
    label: "Gooey Droplets",
    subtitle: "表层张力液桥 · FERROFLUID COALESCENCE",
    bg: "#120C18",
    bgInner: "#2E103D",
    accent: "#FB7185",
    accentLight: "#FDE047",
    secondary: "#C084FC",
    tertiary: "#38BDF8",
    stdDeviation: 11,
    tiltDegs: [-14, 46, 106],
    phaseLabel: (t) => (t < 2.0 ? "Surface Tension" : t < 4.5 ? "Bridge Pinch" : t < 6.8 ? "Coalesce" : "Droplet Hold"),
  },
  {
    id: "orbit-calibration",
    label: "Orbit Calibration",
    subtitle: "精密游标相位校准 · VERNIER CALIBRATION",
    bg: "#09131C",
    bgInner: "#0E2A42",
    accent: "#38BDF8",
    accentLight: "#E0F2FE",
    secondary: "#FBBF24",
    tertiary: "#34D399",
    stdDeviation: 7,
    tiltDegs: [0, 60, 120],
    phaseLabel: (t) => (t < 2.0 ? "Axis Zero" : t < 4.0 ? "Harmonic Sweep" : t < 6.4 ? "Lock Step" : "Calibrated"),
  },
  {
    id: "plasma-vortex",
    label: "Plasma Vortex",
    subtitle: "高能磁力螺旋 · HELICAL FLUX STUDY",
    bg: "#150D12",
    bgInner: "#3A1020",
    accent: "#F43F5E",
    accentLight: "#FDE047",
    secondary: "#FB923C",
    tertiary: "#2DD4BF",
    stdDeviation: 10,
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
  const presetBias =
    presetId === "gooey-droplets"
      ? 0.35
      : presetId === "orbit-calibration"
        ? 0.15
        : presetId === "plasma-vortex"
          ? 0.55
          : 0.0;
  const rx = 188 + orbitIndex * 22;
  const ry = 68 + (orbitIndex % 2) * 18;
  const basePhase = seededUnit(seed, orbitIndex * 7 + electronIndex) * Math.PI * 2;
  const freq = (orbitIndex + 1) * 0.85 + electronIndex * 0.22;
  const rad = ((tiltDeg + t * 4.5 * (orbitIndex % 2 === 0 ? 1 : -1)) * Math.PI) / 180;

  const pointAt = (dtOffset: number) => {
    const tt = t + dtOffset;
    const theta = basePhase + (tt / DURATION_SEC) * Math.PI * 2 * freq + presetBias;
    const breathe = 0.72 + 0.32 * Math.sin(theta * 2 + tt * 1.4);
    const lx = Math.cos(theta) * rx * breathe;
    const ly = Math.sin(theta) * ry * breathe;
    return {
      x: Number((cx + lx * Math.cos(rad) - ly * Math.sin(rad)).toFixed(2)),
      y: Number((cy + lx * Math.sin(rad) + ly * Math.cos(rad)).toFixed(2)),
      theta,
    };
  };

  const head = pointAt(0);
  const mid = pointAt(-0.18);
  const tail = pointAt(-0.38);
  const trailPath = `M ${tail.x} ${tail.y} Q ${mid.x} ${mid.y} ${head.x} ${head.y}`;
  const r = Number((7.5 + 4.2 * Math.sin(head.theta + t) + (electronIndex === 0 ? 4.5 : 0)).toFixed(2));
  const fill =
    electronIndex === 0
      ? theme.accentLight
      : (orbitIndex + electronIndex) % 2 === 0
        ? theme.accent
        : theme.secondary;

  return { x: head.x, y: head.y, r, fill, trailPath };
}
