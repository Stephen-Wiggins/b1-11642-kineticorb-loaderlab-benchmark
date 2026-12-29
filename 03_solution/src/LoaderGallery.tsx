import { Languages, useLanguage } from "./Locale";
import { Material, savePlate } from "./Material";
import { useEffect, useState } from "react";
import { Icon, Switch, save, useClock, range } from "./Studio";
import { Instrument, Dust } from "./GooeyFilterSvg";
import { hues, modes, titles as englishTitles } from "./MotionTimeline";
function Emblem({ index }: { index: number }) {
  return (
    <svg viewBox="0 0 48 48" width="44" height="44" fill="none">
      <defs>
        <radialGradient id={"gem" + index} cx=".32" cy=".26" r=".83">
          <stop stopColor="white" />
          <stop offset=".32" stopColor={hues[index][0]} />
          <stop offset=".8" stopColor={hues[index][1]} />
          <stop offset="1" stopColor="#341e31" />
        </radialGradient>
      </defs>
      <g stroke={hues[index][0]} strokeWidth="1.2">
        {index === 0 &&
          [-24, 36, 96].map((d) => (
            <ellipse
              key={d}
              cx="24"
              cy="24"
              rx="20"
              ry="8"
              transform={"rotate(" + d + " 24 24)"}
            />
          ))}
        {index === 2 &&
          [9, 14, 19].map((r) => <circle key={r} cx="24" cy="24" r={r} />)}
        {index === 3 &&
          range(6).map((i) => (
            <path
              key={i}
              d="M24 24Q39 26 34 13Q31 6 21 4"
              transform={"rotate(" + i * 60 + " 24 24)"}
            />
          ))}
      </g>
      <g fill={"url(#gem" + index + ")"}>
        <circle cx="24" cy="24" r={index === 1 ? 10 : 6} />
        {index === 1 && (
          <>
            <circle cx="11" cy="14" r="5" />
            <circle cx="36" cy="34" r="7" />
            <circle cx="38" cy="11" r="3" />
          </>
        )}{" "}
        {index === 2 && <circle cx="38" cy="24" r="3" />}
      </g>
    </svg>
  );
}
const times = [0, 1.6, 4, 6.4, 8];

export function Gallery() {
  const { cn } = useLanguage();
  const tr = (zh: string, en: string) => (cn ? zh : en);
  const getExportLabel = (material: boolean) =>
    tr("导出 ", "Export ") + (material ? "PNG" : "SVG");
  const [material, setMaterial] = useState(true),
    [unavailable, setUnavailable] = useState(false);
  const fail = () => {
    setMaterial(false);
    setUnavailable(true);
  };
  const c = useClock(),
    [mode, select] = useState(0),
    [seed, reseed] = useState(203442),
    [layers, show] = useState([true, true, true]);
  const [override, set] = useState<number | null>(null),
    [focus, fullscreen] = useState(false),
    [info, inspect] = useState(-1);
  const titles = cn
    ? ["原子聚变", "液滴融合", "轨道校准", "等离子涡旋"]
    : englishTitles;
  const names = cn
    ? ["粒子场", "核心与轨道", "进度环"]
    : ["Particle field", "Core & orbits", "Progress ring"];
  const percent = override ?? c.t * 12.5;
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        inspect(-1);
        fullscreen(false);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  function jump(t: number) {
    c.seek(t);
    set(null);
  }
  return (
    <div className={focus ? "app expand" : "app"}>
      <header>
        <div className="brand">
          <svg
            aria-hidden
            width="36"
            height="36"
            viewBox="0 0 36 36"
            fill="none"
            stroke="#ff873e"
            strokeWidth="2.5"
          >
            <circle cx="18" cy="18" r="11" />
            <ellipse
              cx="18"
              cy="18"
              rx="18"
              ry="5.5"
              transform="rotate(-38 18 18)"
            />
            <circle fill="#ff873e" cx="18" cy="18" r="2" />
          </svg>
          KineticOrb
        </div>
        <span className="product">{tr("加载动效实验室", "Loader Lab")}</span>
        <Languages />
        <div
          className="renderer"
          role="group"
          aria-label={tr("渲染模式", "Rendering mode")}
        >
          <button
            data-testid="material-btn"
            aria-pressed={material}
            onClick={() => setMaterial(true)}
            disabled={unavailable}
            title={
              unavailable
                ? tr("当前环境不支持 WebGL 2", "WebGL 2 unavailable")
                : tr("三维材质渲染", "3D material render")
            }
          >
            3D
          </button>
          <button
            data-testid="vector-btn"
            aria-pressed={!material}
            onClick={() => setMaterial(false)}
            title={tr("可编辑矢量图", "Editable vector study")}
          >
            SVG
          </button>
        </div>
        <Switch
          label={tr("减弱动效", "Reduced motion")}
          active={c.reduced}
          onClick={() => c.reduce(!c.reduced)}
        />
        <button
          className="export"
          aria-label={getExportLabel(material)}
          title={getExportLabel(material)}
          data-testid={material ? "export-png-btn" : "export-svg-btn"}
          onClick={() =>
            (material ? savePlate : save)(
              modes[mode] + "-" + seed + "-" + c.t.toFixed(2),
            )
          }
        >
          <Icon name="download" size={16} />
          {getExportLabel(material)}
        </button>
      </header>
      <aside>
        <section>
          <h2>{tr("动效预设", "Presets")}</h2>
          <div className="presets">
            {titles.map((title, i) => (
              <button
                key={i}
                className="preset"
                aria-pressed={mode === i}
                data-testid={"preset-" + modes[i]}
                onClick={() => select(i)}
              >
                {material ? (
                  <span className="serial">0{i + 1}</span>
                ) : (
                  <Emblem index={i} />
                )}
                {title}
                <i />
              </button>
            ))}
          </div>
        </section>
        <section>
          <h2>
            {tr("图层", "Layers")}{" "}
            <span>{layers.filter(Boolean).length} / 3</span>
          </h2>
          {names.map((n, i) => (
            <button
              key={i}
              data-testid={"layer-" + i}
              className="layer"
              aria-pressed={layers[i]}
              onClick={() => show(layers.map((x, k) => (k === i ? !x : x)))}
            >
              <span className={"symbol s" + i} />
              {n}
              <Icon name={layers[i] ? "eye" : "hide"} />
            </button>
          ))}
        </section>
        <section>
          <h2>{tr("随机种子", "Seed")}</h2>
          <div className="seeds">
            {[203442, 108, 42].map((n) => (
              <button
                aria-pressed={seed === n}
                key={n}
                data-testid={"seed-" + n}
                onClick={() => reseed(n)}
              >
                {n}
              </button>
            ))}
          </div>
        </section>
      </aside>
      <main
        className={material ? "lit" : ""}
        style={{
          background: ["#090a11", "#07111b", "#100e0b", "#0e0918"][mode],
        }}
      >
        {material && (
          <Material {...{ mode, seed, t: c.t, layers, percent, fail }} />
        )}
        <Instrument
          {...{ mode, seed, layers, percent, t: c.t, reduced: c.reduced }}
        />
        {!material && layers[0] && <Dust seed={seed} t={c.t} />}
        <div className="heading">
          <small>
            <b />{" "}
            {c.playing
              ? tr("实时预览", "Live preview")
              : c.reduced
                ? tr("静态预览", "Still preview")
                : tr("已暂停", "Paused")}
          </small>
          <h1>{titles[mode]}</h1>
        </div>
        <button
          className="focus"
          title={
            focus
              ? tr("退出专注模式", "Exit focus")
              : tr("专注模式", "Focus view")
          }
          aria-label={
            focus
              ? tr("退出专注模式", "Exit focus")
              : tr("专注模式", "Focus view")
          }
          onClick={() => fullscreen(!focus)}
        >
          <Icon name={focus ? "close" : "focus"} />
        </button>
        <div className="progress">
          <div>
            <output data-testid="hud-progress">
              {Math.round(percent)}
              <em>%</em>
            </output>
            <label>
              <input
                data-testid="sync-progress-toggle"
                type="checkbox"
                checked={override === null}
                onChange={(e) => set(e.target.checked ? null : percent)}
              />
              {tr("同步", "Sync")}
            </label>
          </div>
          <input
            aria-label={tr("进度", "Progress")}
            data-testid="progress-slider"
            value={percent}
            onChange={(e) => set(+e.target.value)}
            type="range"
            min="0"
            max="100"
            step=".1"
            style={{
              background:
                "linear-gradient(to right,#ff893e " +
                percent +
                "%,#38404e " +
                percent +
                "%)",
            }}
          />
        </div>
        <div className="probes">
          {info >= 0 && (
            <div className="note" role="status">
              {info === 0
                ? material
                  ? [
                      tr(
                        "三轴万向环 · 青铜转子 · 琥珀核心",
                        "Three-axis gimbal · bronze rotor · amber core",
                      ),
                      tr(
                        "镍银环 · 钴蓝液态核心",
                        "Nickel rings · liquid cobalt core",
                      ),
                      tr("校准轴 · 哑光金", "Calibrated axes · satin gold"),
                      tr(
                        "反向旋转轴 · 等离子环",
                        "Counter-rotating axes · plasma torus",
                      ),
                    ][mode]
                  : tr(
                      "12 个粒子 · 3 个轨道平面 · 融合模糊 ",
                      "12 particles · 3 orbital planes · ",
                    ) +
                    (c.reduced ? 4 : [9, 11, 7, 10][mode]) +
                    tr(" 像素", " px fusion blur")
                : material
                  ? percent.toFixed(1) +
                    "% · " +
                    ((360 * percent) / 100).toFixed(1) +
                    "°"
                  : tr("半径 168 · 剩余弧长 ", "R 168 · ") +
                    (2 * Math.PI * 168 * (1 - percent / 100)).toFixed(3) +
                    tr(" 像素", " px remaining")}
            </div>
          )}
          {[tr("核心", "Nucleus"), tr("圆弧", "Arc")].map((item, i) => (
            <button
              key={i}
              data-testid={"hs" + (i + 1)}
              aria-pressed={info === i}
              onClick={() => inspect(info === i ? -1 : i)}
            >
              <Icon name={info === i ? "close" : "plus"} size={14} />
              {item}
            </button>
          ))}
        </div>
      </main>
      <footer>
        <div className="transport">
          <button
            aria-label={tr("重置", "Reset")}
            data-testid="reset-btn"
            onClick={() => jump(0)}
          >
            <Icon name="reset" size={19} />
          </button>
          <button
            aria-label={c.playing ? tr("暂停", "Pause") : tr("播放", "Play")}
            data-testid="play-btn"
            className="play"
            onClick={c.toggle}
            disabled={c.reduced}
          >
            <Icon name={c.playing ? "pause" : "play"} size={21} />
          </button>
          <button
            aria-label={tr("前进 0.1 秒", "Step forward")}
            onClick={() => c.step(1)}
          >
            <Icon name="next" size={20} />
          </button>
        </div>
        <output data-testid="hud-time">
          {c.t.toFixed(2)}
          <span> / 8.00 s</span>
        </output>
        <div className="track">
          <input
            aria-label={tr("时间", "Time")}
            data-testid="time-slider"
            type="range"
            value={c.t}
            min="0"
            max="8"
            step=".01"
            onChange={(e) => c.seek(+e.target.value)}
            style={{
              background:
                "linear-gradient(to right,#ff893e " +
                c.t * 12.5 +
                "%,#38404e " +
                c.t * 12.5 +
                "%)",
            }}
          />
          <div>
            {times.map((t, i) => (
              <button
                key={i}
                data-testid={"bm-" + i}
                onClick={() => jump(t)}
                style={{ left: t * 12.5 + "%" }}
              >
                {t.toFixed(1)}s
              </button>
            ))}
          </div>
        </div>
        <button
          aria-label={tr("播放速度 ", "Playback speed ") + c.speed + "×"}
          data-testid="speed-btn"
          onClick={() => c.rate(c.speed === 1 ? 2 : 1)}
        >
          {c.speed}×
        </button>
      </footer>
    </div>
  );
}
