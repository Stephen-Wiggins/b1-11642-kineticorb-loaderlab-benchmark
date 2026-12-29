import { useLanguage } from "./Locale";
import { useLayoutEffect, useRef } from "react";
import vertex from "./screen.glsl?raw";
import light from "./light.glsl?raw";
import trace from "./trace.glsl?raw";
import model from "./gyro.glsl?raw";
import { tau, random } from "./Studio";
const additional = "";
export type Frame = {
  mode: number;
  t: number;
  seed: number;
  layers: boolean[];
  percent: number;
  fail: () => void;
};
function create(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    preserveDrawingBuffer: true,
    depth: false,
  });
  if (!gl) throw new Error("WebGL 2 unavailable");
  const program = gl.createProgram()!;
  for (const [type, text] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, [light, model, additional, trace].join("\n")],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw new Error(
        gl.getShaderInfoLog(shader) || "Shader compilation failed",
      );
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw new Error(gl.getProgramInfoLog(program) || "Link failed");
  const table = new Map<string, WebGLUniformLocation | null>();
  const u = (k: string) => {
    if (!table.has(k)) table.set(k, gl.getUniformLocation(program, k));
    return table.get(k)!;
  };
  const dbg = gl.getExtension("WEBGL_debug_renderer_info");
  const rendererName = String(
    (dbg && gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) ||
      gl.getParameter(gl.RENDERER) ||
      "",
  );
  const soft = /SwiftShader|llvmpipe|Software/i.test(rendererName);
  return {
    destroy: () => gl.deleteProgram(program),
    paint: (state: Frame, w: number, h: number) => {
      const { mode, t, seed, layers, percent } = state;
      const ratio = soft
        ? Math.min(Math.max(devicePixelRatio, 0.55), 0.55)
        : Math.min(
            Math.max(devicePixelRatio, 1.72),
            2.5,
            Math.sqrt(2540000 / Math.max(1, w * h)),
          );
      const W = Math.max(1, Math.round(w * ratio)),
        H = Math.max(1, Math.round(h * ratio));
      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W;
        canvas.height = H;
      }
      gl.useProgram(program);
      gl.uniform1f(u("phase"), (tau * t) / 8);
      gl.uniform1f(
        u("variation"),
        seed === 203442 ? 0 : (random(seed) - 0.5) * 3.9,
      );
      gl.uniform1f(u("amount"), percent / 100);
      gl.uniform3f(u("layers"), +layers[0], +layers[1], +layers[2]);
      gl.viewport(0, 0, W, H);
      gl.uniform2f(u("size"), W, H);
      gl.uniform1i(u("preset"), mode);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
export function Material(props: Frame) {
  const { cn } = useLanguage();
  const node = useRef<HTMLCanvasElement>(null),
    current = useRef(props),
    paint = useRef<() => void>(() => {});
  current.current = props;
  useLayoutEffect(() => {
    const canvas = node.current!;
    let frame: ReturnType<typeof create> | undefined;
    let w = canvas.clientWidth,
      h = canvas.clientHeight;
    const onLoss = (e: Event) => {
      e.preventDefault();
      current.current.fail();
    };
    try {
      frame = create(canvas);
    } catch (e) {
      console.warn(e);
      current.current.fail();
      return;
    }
    const resize = new ResizeObserver(([entry]) => {
      w = entry.contentRect.width;
      h = entry.contentRect.height;
      paint.current();
    });
    canvas.addEventListener("webglcontextlost", onLoss);
    paint.current = () => {
      if (w && h) frame?.paint(current.current, w, h);
    };
    resize.observe(canvas);
    return () => {
      resize.disconnect();
      canvas.removeEventListener("webglcontextlost", onLoss);
      frame?.destroy();
    };
  }, []);
  useLayoutEffect(() => paint.current());
  return (
    <canvas
      ref={node}
      className="material"
      data-testid="material"
      role="img"
      aria-label={cn ? "三轴金属陀螺仪" : "Three-axis metal gyroscope"}
    />
  );
}
export function savePlate(name: string) {
  const plate = document.querySelector<HTMLCanvasElement>("canvas.material");
  if (!plate) return;
  // Freeze the frame on click, including when animation frames have stopped.
  const pixels = atob(plate.toDataURL("image/png").split(",")[1]);
  const bytes = new Uint8Array(pixels.length);
  for (let i = 0; i < pixels.length; i++) bytes[i] = pixels.charCodeAt(i);
  const blob = new Blob([bytes], { type: "image/png" });
  const a = document.createElement("a");
  a.download = name + ".png";
  a.href = URL.createObjectURL(blob);
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
