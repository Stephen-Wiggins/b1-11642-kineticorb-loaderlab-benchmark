export type PresetId = "atomic-fusion" | "gooey-droplets" | "orbit-calibration" | "plasma-vortex";

export interface PresetConfig {
  id: PresetId;
  label: string;
  bg: string;
  accent: string;
  secondary: string;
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
    bg: "#0B0A14",
    accent: "#F97316",
    secondary: "#22D3EE",
    stdDeviation: 9,
    tiltDegs: [-24, 36, 96],
    phaseLabel: (t) => (t < 1.6 ? "Nucleation" : t < 4.0 ? "Orbit Lock" : t < 6.4 ? "Gooey Merge" : "Plasma Steady"),
  },
  {
    id: "gooey-droplets",
    label: "Gooey Droplets",
    bg: "#120C18",
    accent: "#FB923C",
    secondary: "#E879F9",
    stdDeviation: 11,
    tiltDegs: [-12, 48, 108],
    phaseLabel: (t) => (t < 2.0 ? "Surface Tension" : t < 4.5 ? "Bridge Pinch" : t < 6.8 ? "Coalesce" : "Droplet Hold"),
  },
  {
    id: "orbit-calibration",
    label: "Orbit Calibration",
    bg: "#09131C",
    accent: "#38BDF8",
    secondary: "#F59E0B",
    stdDeviation: 7,
    tiltDegs: [0, 60, 120],
    phaseLabel: (t) => (t < 2.0 ? "Axis Zero" : t < 4.0 ? "Harmonic Sweep" : t < 6.4 ? "Lock Step" : "Calibrated"),
  },
  {
    id: "plasma-vortex",
    label: "Plasma Vortex",
    bg: "#150D12",
    accent: "#F43F5E",
    secondary: "#FACC15",
    stdDeviation: 10,
    tiltDegs: [-35, 25, 85],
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
): { x: number; y: number; r: number; fill: string } {
  const presetBias = presetId === "gooey-droplets" ? 0.35 : presetId === "orbit-calibration" ? 0.15 : presetId === "plasma-vortex" ? 0.55 : 0.0;
  const rx = 136 + orbitIndex * 8;
  const ry = 54 + (orbitIndex % 2) * 8;
  const basePhase = seededUnit(seed, orbitIndex * 7 + electronIndex) * Math.PI * 2;
  const freq = (orbitIndex + 1) * 0.85 + electronIndex * 0.22;
  const theta = basePhase + (t / DURATION_SEC) * Math.PI * 2 * freq + presetBias;
  const wobble = 1 + 0.14 * Math.sin(theta * 2 + t * 1.4);

  const lx = Math.cos(theta) * rx * wobble;
  const ly = Math.sin(theta) * ry * wobble;
  const rad = (tiltDeg * Math.PI) / 180;
  const x = Number((cx + lx * Math.cos(rad) - ly * Math.sin(rad)).toFixed(2));
  const y = Number((cy + lx * Math.sin(rad) + ly * Math.cos(rad)).toFixed(2));

  const r = Number((10 + 3.2 * Math.sin(theta + t) + (electronIndex === 0 ? 3 : 0)).toFixed(2));
  const preset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];
  const fill = (orbitIndex + electronIndex) % 2 === 0 ? preset.accent : preset.secondary;
  return { x, y, r, fill };
}
