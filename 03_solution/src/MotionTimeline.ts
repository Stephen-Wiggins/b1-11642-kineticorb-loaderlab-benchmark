import { range, tau, random, num } from "./Studio";
export const modes = [
  "atomic-fusion",
  "gooey-droplets",
  "orbit-calibration",
  "plasma-vortex",
];
export const titles = [
  "Atomic Fusion",
  "Gooey Droplets",
  "Orbit Calibration",
  "Plasma Vortex",
];
export const hues = [
  ["#ff8a3f", "#ff4309", "#ffbf65", "#73e5ff", "#ff7332", "#ffd5a4"],
  ["#61dcff", "#116cf5", "#a3fff8", "#65caff", "#a9fff2", "#9aabff"],
  ["#ffce62", "#ff8122", "#fff3a8", "#ffe5a6", "#ff9539", "#fff8c8"],
  ["#d9a2ff", "#9824ff", "#ff91dc", "#d0a1ff", "#ff739e", "#90cdff"],
];
// Project the mechanical axes into the editable SVG. Inverse rotations undo
// the camera and the three local coordinate frames in gyro.glsl.
export function particles(mode: number, t: number, seed: number) {
  const phase =
    (t * tau) / 8 + (seed === 203442 ? 0 : (random(seed) - 0.5) * 3.9);
  function rotate(v: number[], i: number, j: number, a: number) {
    const x = v[i],
      y = v[j];
    v[i] = x * Math.cos(a) - y * Math.sin(a);
    v[j] = x * Math.sin(a) + y * Math.cos(a);
  }
  return range(3).map((i) => {
    const radius = 1.25 - i * 0.293;
    function at(p: number) {
      const v = [radius * Math.sin(p), 0, radius * Math.cos(p)];
      if (mode === 0) {
        rotate(v, 0, 2, [1, -1, 2][i] * phase);
        if (i === 1) rotate(v, 0, 1, 0.94 + 0.68 * Math.sin(phase));
        if (i === 2) rotate(v, 1, 2, -1.1 + 0.78 * Math.cos(phase));
      } else if (mode === 1) {
        rotate(v, 0, 2, (i + 1) * phase);
        rotate(v, 0, 1, 0.32 * Math.sin(2 * phase + i * 2));
      } else if (mode === 2) {
        rotate(v, 0, 2, (i === 1 ? -1 : 1) * phase);
        rotate(v, 1, 2, -0.52 + 0.13 * Math.cos(phase));
        rotate(v, 0, 1, (i * Math.PI) / 3);
      } else {
        rotate(v, 0, 2, (i === 1 ? 3 : -2) * phase);
        rotate(v, 1, 2, -0.33 + 0.22 * Math.cos(3 * phase + i));
        rotate(v, 0, 1, phase + i * 1.0472);
      }
      rotate(v, 1, 2, 0.96 + 0.12 * Math.sin(phase));
      rotate(v, 0, 1, 0.45);
      return { x: num(400 + v[0] * 108), y: num(268 - v[1] * 108), z: v[2] };
    }
    const start = Math.atan2(-at(0).z, at(Math.PI / 2).z);
    const arcs = range(2).map((half) =>
      range(65)
        .map((j) => {
          const p = at(start + (half + j / 64) * Math.PI);
          return (j ? "L" : "M") + p.x + "," + p.y;
        })
        .join(""),
    );
    const beads = range(4).map((j) => {
      const a = (j * tau) / 4,
        pt = at(a),
        r = num((mode === 1 ? 7 : j === 0 ? 4.3 : 2.1) * (1 + 0.17 * pt.z));
      const tail = range(22).map((k) => {
        const v = at(a - 0.018 * k);
        return v.x + "," + v.y;
      });
      return { ...pt, r, id: i * 4 + j, tail: tail.join(" "), end: tail[21] };
    });
    return { arcs, beads };
  });
}
// Warped equal-angle shells describe the molten surface. Projected radii stay positive.
export function shell(u: number, f: number, n = 72) {
  const a = u * tau;
  return range(n)
    .map((k) => {
      const b = (k * tau) / n,
        w = b + 0.74 * Math.sin(f * 4 + a) + 0.32 * Math.cos(2 * b + a);
      const r =
        f *
        (66 +
          4.6 * Math.sin(3 * w + a + f * 2) +
          3.4 * Math.cos(2 * w - a * 2) +
          2.2 * Math.sin(5 * w + a + f * 3) +
          Math.sin(7 * w - a));
      return (
        num(400 + Math.cos(b) * r + (1 - f) * 16 * Math.sin(a + 2 * f)) +
        "," +
        num(268 + Math.sin(b) * r + (1 - f) * 22 * Math.cos(a + f * 4))
      );
    })
    .join(" ");
}
