export type PresetId = "atomic-fusion" | "gooey-droplets" | "orbit-calibration" | "plasma-vortex";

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
export const PROGRESS_RADIUS = 168;
export const PROGRESS_CIRCUMFERENCE = Number((2 * Math.PI * PROGRESS_RADIUS).toFixed(4));

export const PRESETS: PresetConfig[] = [
  {
    id: "atomic-fusion",
    label: "Atomic Fusion",
    subtitle: "Triple-axis plasma reactor & ferrofluid core",
    bg: "#07060F",
    bgInner: "#1A1230",
    accent: "#F97316",
    accentLight: "#FDBA74",
    secondary: "#22D3EE",
    tertiary: "#A78BFA",
    stdDeviation: 9,
    tiltDegs: [-26, 34, 94],
    phaseLabel: (t) => (t < 1.6 ? "Nucleation" : t < 4.0 ? "Orbit Lock" : t < 6.4 ? "Gooey Merge" : "Plasma Steady"),
  },
  {
    id: "gooey-droplets",
    label: "Gooey Droplets",
    subtitle: "High-viscosity surface-tension coalescence",
    bg: "#0E0714",
    bgInner: "#281134",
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
    subtitle: "Harmonic vernier sweep & precision lock",
    bg: "#061019",
    bgInner: "#0F293D",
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
    subtitle: "Helical solar flare & flux acceleration",
    bg: "#12070C",
    bgInner: "#33101D",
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
  { id: "bm-0", label: "0% Init", t: 0.0, progress: 0 },
  { id: "bm-1", label: "20% Sync", t: 1.6, progress: 20 },
  { id: "bm-2", label: "50% Half-Arc", t: 4.0, progress: 50 },
  { id: "bm-3", label: "80% Merge", t: 6.4, progress: 80 },
  { id: "bm-4", label: "100% Lock", t: 8.0, progress: 100 },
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

export function computeOrbiterPosition(
  cx: number,
  cy: number,
  orbitIndex: number,
  electronIndex: number,
  tiltDeg: number,
  t: number,
  seed: number,
  presetId: PresetId,
): { x: number; y: number; r: number; fill: string; trailPath: string } {
  const presetBias =
    presetId === "gooey-droplets"
      ? 0.35
      : presetId === "orbit-calibration"
        ? 0.15
        : presetId === "plasma-vortex"
          ? 0.55
          : 0.0;
  const rx = 138 + orbitIndex * 10;
  const ry = 54 + (orbitIndex % 2) * 10;
  const basePhase = seededUnit(seed, orbitIndex * 7 + electronIndex) * Math.PI * 2;
  const freq = (orbitIndex + 1) * 0.85 + electronIndex * 0.22;
  const rad = (tiltDeg * Math.PI) / 180;

  const pointAt = (dtOffset: number) => {
    const tt = t + dtOffset;
    const theta = basePhase + (tt / DURATION_SEC) * Math.PI * 2 * freq + presetBias;
    const breathe = 0.72 + 0.36 * Math.sin(theta * 2 + tt * 1.4);
    const lx = Math.cos(theta) * rx * breathe;
    const ly = Math.sin(theta) * ry * breathe;
    return {
      x: Number((cx + lx * Math.cos(rad) - ly * Math.sin(rad)).toFixed(2)),
      y: Number((cy + lx * Math.sin(rad) + ly * Math.cos(rad)).toFixed(2)),
      theta,
    };
  };

  const head = pointAt(0);
  const mid = pointAt(-0.14);
  const tail = pointAt(-0.3);
  const trailPath = `M ${tail.x} ${tail.y} Q ${mid.x} ${mid.y} ${head.x} ${head.y}`;
  const r = Number((7.5 + 4.5 * Math.sin(head.theta + t) + (electronIndex === 0 ? 4.2 : 0)).toFixed(2));
  const preset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];
  const fill =
    electronIndex === 0
      ? preset.accentLight
      : (orbitIndex + electronIndex) % 2 === 0
        ? preset.accent
        : preset.secondary;

  return { x: head.x, y: head.y, r, fill, trailPath };
}
