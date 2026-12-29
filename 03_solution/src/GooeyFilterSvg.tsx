import { useLanguage } from "./Locale";
import { memo, useEffect, useRef } from "react";
import { range, num, random, tau } from "./Studio";
import { particles, shell, hues } from "./MotionTimeline";
const stops = (colors: string[]) =>
  colors.map((color, i) => (
    <stop key={i} offset={i / (colors.length - 1)} stopColor={color} />
  ));
function glow(id: string, color: string) {
  return (
    <radialGradient id={id}>
      <stop stopColor={color} />
      <stop offset=".45" stopColor={color} stopOpacity=".42" />
      <stop offset="1" stopColor={color} stopOpacity="0" />
    </radialGradient>
  );
}
export function Dust({ seed, t }: { seed: number; t: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!,
      g = c.getContext("2d")!;
    g.clearRect(0, 0, c.width, c.height);
    for (let i = 0; i < 320; i++) {
      let a = random(seed + i) * tau + 0.15 * Math.sin((tau * t) / 8 + i),
        r = 145 + random(i * 2 + 2) * 520;
      g.fillStyle = i % 2 ? "#b1daff" : "#ff9c63";
      g.globalAlpha = 0.09 + 0.5 * random(3 * i + 8);
      g.fillRect(
        800 + 1.6 * r * Math.cos(a),
        540 + r * Math.sin(a),
        i % 7 ? 1.3 : 2,
        1.6,
      );
    }
  }, [seed, t]);
  return <canvas ref={ref} aria-hidden="true" width="1600" height="1080" />;
}
const Gauge = memo(function Gauge() {
  return (
    <g>
      {range(180).map((i) => (
        <path
          key={i}
          d={"M400 89v-" + (i % 15 === 0 ? 10 : i % 5 === 0 ? 6 : 3)}
          stroke={i % 15 === 0 ? "#DDE9FA" : "#9aa6bf"}
          opacity={i % 15 === 0 ? 0.8 : i % 5 === 0 ? 0.54 : 0.34}
          strokeWidth={i % 15 === 0 ? 1.1 : 0.6}
          transform={"rotate(" + i * 2 + " 400 268)"}
        />
      ))}
      <circle
        cx="400"
        cy="268"
        r="168"
        fill="none"
        stroke="#778093"
        strokeOpacity=".31"
        strokeWidth="1.4"
      />
    </g>
  );
});
const Field = memo(function Field({ seed }: { seed: number }) {
  return (
    <g>
      <circle cx="400" cy="268" r="262" fill="url(#atmos)" opacity=".23" />
      {[121, 217, 246].map((r, i) => (
        <circle
          key={r}
          cx="400"
          cy="268"
          r={r}
          stroke="#ccd4ea"
          strokeWidth=".5"
          strokeDasharray={i === 1 ? "1 6" : "none"}
          opacity={i === 1 ? 0.27 : 0.085}
          fill="none"
        />
      ))}
      {range(170).map((i) => {
        const a = random(seed + 34 * i) * tau,
          r = 68 + random(26 * i + 15) * 166;
        return (
          <circle
            key={i}
            cx={num(400 + r * Math.cos(a))}
            cy={num(268 + r * Math.sin(a))}
            r={i % 7 ? 0.45 : 0.85}
            fill={i % 3 ? "#ffae79" : "#def8ff"}
            opacity={0.18 + random(i + 4) * 0.75}
          />
        );
      })}
    </g>
  );
});
function Special({ mode, a, skin }: { mode: number; a: number; skin: string }) {
  if (mode === 1)
    return (
      <g>
        <polygon
          points={skin}
          fill="url(#water)"
          stroke="#dcfaff"
          strokeWidth="1.3"
        />
        <g clipPath="url(#mask)">
          {range(7).map((i) => (
            <polygon
              key={i}
              points={shell(a / tau + i * 0.021, 0.84 + i * 0.025)}
              fill="none"
              stroke="#acffff"
              strokeWidth=".52"
              opacity=".7"
            />
          ))}
          <g transform={"rotate(" + num(Math.sin(a) * 45) + " 400 268)"}>
            <ellipse
              cx="380"
              cy="234"
              rx="32"
              ry="12"
              transform="rotate(-35 380 234)"
              fill="url(#star)"
              opacity=".95"
            />
            <path
              d="M363 241 Q374 215 407 215 Q389 219 363 241"
              fill="#ddfeff"
            />
            <path
              d="M375 308Q422 337 449 287Q428 346 375 308"
              fill="#82ffff"
              opacity=".9"
            />
          </g>
          {range(8).map((i) => (
            <circle
              key={i}
              cx={400 + Math.cos(a + i * 2.4) * (19 + i * 4)}
              cy={268 + Math.sin(a * 2 + i * 2.4) * (19 + i * 4)}
              r={2 + (i % 3) * 2}
              fill="url(#water)"
              stroke="#cffbff"
              strokeWidth=".4"
            />
          ))}
        </g>
      </g>
    );
  if (mode === 2)
    return (
      <g>
        <circle
          cx="400"
          cy="268"
          r="62"
          fill="#170e0a"
          stroke="url(#body)"
          strokeWidth="4"
        />
        {range(6).map((i) => (
          <g
            key={i}
            transform={
              "rotate(" + num(i * 60 + (180 * a) / Math.PI) + " 400 268)"
            }
          >
            <path
              d="M400 211 A57 57 0 0 1 447.8 237 L421 294 L409 278 Z"
              fill="url(#blade)"
              stroke="#e9b050"
              strokeWidth=".6"
            />
          </g>
        ))}
        <circle
          cx="400"
          cy="268"
          r="52"
          fill="none"
          stroke="#fff1c1"
          strokeDasharray="1 3.09"
          strokeWidth="4"
        />
        <circle
          cx="400"
          cy="268"
          r={23 + 5 * Math.cos(3 * a)}
          fill="#24150a"
          stroke="#ffd474"
          strokeWidth="1.6"
        />
        <path d="M365 268H435M400 233V303" stroke="#ffdaa4" strokeWidth=".5" />
        <circle cx="400" cy="268" r="10" fill="url(#b2)" />
      </g>
    );
  return (
    <g transform={"rotate(" + num((a * 360) / Math.PI) + " 400 268)"}>
      {range(80).map((i) => (
        <path
          key={i}
          transform={"rotate(" + i * 4.5 + " 400 268)"}
          d={
            "M400 254 Q445 232 381 " +
            num(193 + 16 * Math.cos((i * tau) / 16 + a)) +
            " Q424 190 444 223"
          }
          fill="none"
          stroke={i % 2 ? "url(#violet)" : "#d587ff"}
          strokeOpacity={i % 2 ? 0.94 : 0.58}
          strokeWidth={i % 2 ? 2.6 : 0.58}
        />
      ))}
      <circle
        cx="400"
        cy="268"
        r="15"
        fill="#160821"
        stroke="#ffd6ff"
        strokeWidth="1.5"
      />
    </g>
  );
}
export function Instrument({
  mode,
  t,
  seed,
  layers,
  percent,
  reduced,
}: {
  mode: number;
  t: number;
  seed: number;
  layers: boolean[];
  percent: number;
  reduced: boolean;
}) {
  const { cn } = useLanguage();
  const u = t / 8,
    theme = hues[mode],
    a = u * tau;
  const tracks = particles(mode, t, seed),
    loop = 2 * Math.PI * 168;
  const skin = shell(u + random(seed), 1),
    gradient = "url(#pilot)";
  function depth(front: boolean) {
    const order = front ? [2, 1, 0] : [0, 1, 2];
    return order.map((i) => {
      const { arcs, beads } = tracks[i],
        arc = arcs[front ? 0 : 1];
      return (
        <g key={i}>
          <path d={arc} fill="none" stroke="#090f15" strokeWidth="23" />
          <path
            d={arc}
            fill="none"
            stroke={i === 1 ? "url(#brass)" : "url(#steel)"}
            strokeWidth="21"
          />
          <path d={arc} fill="none" stroke="#1a2026" strokeWidth="14" />
          <path
            d={arc}
            fill="none"
            stroke="#868e9c"
            strokeWidth="12"
            strokeDasharray=".55 3.4"
          />
          <path d={arc} fill="none" stroke="#13181e" strokeWidth="5" />
          {beads
            .filter((b) => b.z > 0 === front)
            .map((b) => (
              <g key={b.id}>
                <linearGradient
                  id={"tail" + b.id}
                  gradientUnits="userSpaceOnUse"
                  x1={b.x}
                  y1={b.y}
                  x2={b.end.split(",")[0]}
                  y2={b.end.split(",")[1]}
                >
                  <stop stopColor={theme[3 + i]} />
                  <stop offset="1" stopColor={theme[3 + i]} stopOpacity="0" />
                </linearGradient>
                <polyline
                  fill="none"
                  points={b.tail}
                  stroke={"url(#tail" + b.id + ")"}
                  strokeWidth={b.r * 0.24}
                  opacity=".95"
                />
                <circle
                  cx={b.x}
                  cy={b.y}
                  r={b.r * 3}
                  fill={"url(#a" + i + ")"}
                  opacity=".63"
                />
                <circle
                  data-orbiter-id={b.id}
                  cx={b.x}
                  cy={b.y}
                  r={b.r}
                  fill={"url(#b" + i + ")"}
                  stroke={theme[3 + i]}
                  strokeWidth=".5"
                />
                <ellipse
                  cx={b.x - b.r * 0.34}
                  cy={b.y - b.r * 0.48}
                  rx={b.r * 0.22}
                  ry={b.r * 0.115}
                  fill="white"
                  transform={
                    "rotate(-32 " +
                    (b.x - b.r * 0.34) +
                    " " +
                    (b.y - b.r * 0.48) +
                    ")"
                  }
                />
              </g>
            ))}
        </g>
      );
    });
  }
  return (
    <svg
      className="art"
      data-testid="main-svg"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 800 540"
      role="img"
      aria-label={
        cn
          ? "熔融核心、三条椭圆轨道和进度弧"
          : "Molten nucleus, three elliptical paths and a progress arc"
      }
    >
      <defs>
        <linearGradient id="steel" x1=".06" y1=".25" x2=".94" y2=".68">
          {stops([
            "#708091",
            "#f9f7ef",
            "#43505f",
            "#788697",
            "#fbffff",
            "#536270",
            "#b7c8ce",
          ])}
        </linearGradient>
        <linearGradient id="brass" x1=".08" y1=".09" x2=".77" y2=".91">
          {stops([
            "#934626",
            "#ffdc7f",
            "#d38c31",
            "#713311",
            "#edb861",
            "#ffe9ae",
            "#a05621",
          ])}
        </linearGradient>
        <radialGradient id="pilot" cx=".35" cy=".28" r=".75">
          {stops([
            "#fff7c8",
            "#ffb535",
            "#ed6311",
            "#953007",
            "#753006",
            "#ff8014",
            "#ffb749",
          ])}
        </radialGradient>
        <linearGradient id="blade" x1="0" x2=".55" y1="0" y2="1">
          {stops(["#ffffbc", "#ffc042", "#643612", "#2e1608"])}
        </linearGradient>
        <linearGradient id="violet" x1="0" x2="1" y1="0" y2="1">
          {stops(["#ffc2ef", "#ad55ff", "#48249c", "#faa4f8", "#fff7ff"])}
        </linearGradient>
        <radialGradient id="water" cx=".34" cy=".28" r=".76">
          {stops([
            "#c3fafe",
            "#679cdd",
            "#1845a0",
            "#06134c",
            "#0a3378",
            "#1787f5",
            "#8bfcff",
          ])}
        </radialGradient>
        {glow("atmos", theme[1])}
        {glow("shine", theme[0])}
        {glow("star", "#fff8de")}
        {tracks.map((_, i) => (
          <g key={i}>
            {glow("a" + i, theme[3 + i])}
            <radialGradient id={"b" + i} cx=".34" cy=".28" r=".75">
              {stops([
                "#ffffff",
                theme[3 + i],
                theme[3 + i],
                mode === 1
                  ? "#136195"
                  : mode === 3
                    ? "#66369b"
                    : i === 0 && mode === 0
                      ? "#136195"
                      : "#b44210",
                "#241825",
                "#131321",
                theme[3 + i],
              ])}
            </radialGradient>
          </g>
        ))}
        <linearGradient id="body" x1=".12" y1="0" x2=".87" y2="1">
          {stops([
            "#fff9d2",
            theme[2],
            theme[1],
            "#561015",
            "#180c19",
            theme[1],
            theme[2],
            "#ffffff",
          ])}
        </linearGradient>
        <linearGradient
          id="ribbon"
          gradientTransform={"rotate(" + (20 + 24 * Math.cos(a)) + " .5 .5)"}
        >
          {stops([
            theme[1],
            theme[2],
            "#fffdfa",
            theme[0],
            theme[1],
            "#520c18",
            "#250e1a",
            theme[1],
            theme[2],
          ])}
        </linearGradient>
        <radialGradient id="edge" r=".5">
          <stop offset=".48" stopColor="#000" stopOpacity="0" />
          <stop offset=".82" stopColor="#140612" stopOpacity=".48" />
          <stop offset=".955" stopColor={theme[1]} stopOpacity=".37" />
          <stop offset="1" stopColor={theme[2]} />
        </radialGradient>
        <clipPath id="mask">
          <circle cx="400" cy="268" r={mode === 2 ? 48 : 56} />
        </clipPath>
        <filter
          id="kinetic-gooey"
          x="-25%"
          y="-25%"
          width="150%"
          height="150%"
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur
            stdDeviation={reduced ? 4 : [9, 11, 7, 10][mode]}
            result="blur"
          />
          <feColorMatrix
            in="blur"
            type="matrix"
            values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 22 -9"
          />
        </filter>
      </defs>
      <rect
        width="800"
        height="540"
        fill={["#090a11", "#07111b", "#100e0b", "#0e0918"][mode]}
        opacity="1"
        data-background="stage"
      />
      <g data-layer="field" visibility={layers[0] ? "visible" : "hidden"}>
        <Field seed={seed} />
      </g>
      <g
        data-layer="gooey-orbits"
        visibility={layers[1] ? "visible" : "hidden"}
      >
        <circle cx="400" cy="268" r="137" fill="url(#atmos)" opacity=".5" />
        <g
          filter="url(#kinetic-gooey)"
          fill={mode === 1 ? "url(#water)" : theme[0]}
          opacity={mode === 1 ? 0.82 : 0.44}
        >
          <circle cx="400" cy="268" r={mode === 2 ? 48 : 56} />
          {tracks.flatMap((tr) =>
            tr.beads.map((b) => (
              <circle key={b.id} cx={b.x} cy={b.y} r={b.r + 2} />
            )),
          )}
        </g>
        {depth(false)}
        {mode === 0 ? (
          <g>
            <circle
              cx="400"
              cy="268"
              r="46"
              fill={gradient}
              stroke="#ffa335"
              strokeWidth="1.1"
            />
            <path
              d="M371 252Q378 229 399 229L392 248Q379 251 371 259Z"
              fill="#fff4ca"
              opacity=".77"
            />
            <path
              d="M409 230Q421 231 427 244L422 253L409 249Z"
              fill="#fff4ca"
              opacity=".67"
            />
            <path
              d="M361 286Q399 328 439 285"
              stroke="#ffcd70"
              fill="none"
              strokeWidth="1.1"
            />
          </g>
        ) : (
          <g transform="translate(400 268) scale(.66) translate(-400 -268)">
            <Special mode={mode} a={a} skin={skin} />
          </g>
        )}
        {depth(true)}
      </g>
      <g
        data-layer="progress-hud"
        visibility={layers[2] ? "visible" : "hidden"}
      >
        <Gauge />
        <circle
          data-testid="progress-ring"
          cx="400"
          cy="268"
          r="168"
          fill="none"
          stroke={theme[0]}
          strokeWidth="2.5"
          strokeDasharray={loop}
          strokeDashoffset={loop * (1 - percent / 100)}
          transform="rotate(-90 400 268)"
        />
        <g transform={"rotate(" + percent * 3.6 + " 400 268)"}>
          <circle cx="400" cy="100" r="16" fill="url(#shine)" />
          <circle cx="400" cy="100" r="3.5" fill="white" />
        </g>
      </g>
    </svg>
  );
}
