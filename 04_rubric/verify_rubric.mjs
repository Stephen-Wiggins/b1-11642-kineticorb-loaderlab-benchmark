import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawn, execSync } from "node:child_process";
import { createRequire } from "node:module";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const SOL_DIR = path.join(ROOT, "03_solution");
const require = createRequire(path.join(SOL_DIR, "package.json"));
const { chromium } = require("playwright");
const MAC_CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

function sha256(fp) {
  return crypto.createHash("sha256").update(fs.readFileSync(fp)).digest("hex");
}

function lum(rgb) {
  const m = rgb.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!m) return 0;
  const c = [Number(m[1]), Number(m[2]), Number(m[3])].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

function cr(a, b) {
  const l1 = lum(a);
  const l2 = lum(b);
  return Number(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2));
}

async function waitServer(url) {
  const st = Date.now();
  while (Date.now() - st < 15000) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("Preview server timeout");
}

function getArg(flag) {
  const idx = process.argv.indexOf(flag);
  return idx !== -1 && process.argv[idx + 1] ? process.argv[idx + 1] : null;
}

async function setSlider(page, selector, val) {
  await page.$eval(
    selector,
    (el, v) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, String(v));
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
    },
    val,
  );
}

async function run() {
  const strict = process.argv.includes("--strict");
  const reportArg = getArg("--report");
  const results = [];
  const rec = (id, ok, detail) => results.push({ id, status: ok ? "PASS" : "FAIL", detail });

  const specPath = path.join(ROOT, "02_inputs/spec_11642_kineticorb_loa.json");
  const bpPath = path.join(ROOT, "02_inputs/blueprint_11642.svg");
  const sumsText = fs.readFileSync(path.join(ROOT, "02_inputs/SHA256SUMS"), "utf8");
  const q10Ok =
    fs.existsSync(specPath) &&
    fs.existsSync(bpPath) &&
    sumsText.includes(sha256(specPath)) &&
    sumsText.includes(sha256(bpPath));
  rec("Q-10", q10Ok, `inputsChecksumMatch=${q10Ok}`);

  let buildOk = false;
  try {
    execSync("npm run typecheck && npm run build", { cwd: SOL_DIR, stdio: "pipe" });
    buildOk = fs.existsSync(path.join(SOL_DIR, "dist/index.html"));
  } catch {}
  rec("Q-09", buildOk, `tscAndViteBuildExit0=${buildOk}`);

  const proc = spawn("npm", ["run", "preview"], { cwd: SOL_DIR, stdio: "ignore", detached: true });
  const baseUrl = "http://127.0.0.1:4191";
  let browser;
  try {
    await waitServer(baseUrl);
    browser = await chromium.launch(
      fs.existsSync(MAC_CHROME)
        ? { executablePath: MAC_CHROME, headless: true, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }
        : { headless: true, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] },
    );
    const ssDir = path.join(ROOT, "04_rubric/screenshots");
    fs.mkdirSync(ssDir, { recursive: true });
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
    const page = await ctx.newPage();
    const consoleErr = [];
    const pageErr = [];
    page.on("console", (m) => {
      if (m.type() === "error") consoleErr.push(m.text());
    });
    page.on("pageerror", (e) => pageErr.push(String(e)));

    await page.goto(baseUrl, { waitUntil: "networkidle" });
    await page.waitForSelector('[data-testid="main-svg"]');

    const hdrBg = await page.$eval('[data-testid="hdr"]', (el) => getComputedStyle(el).backgroundColor);
    rec("V-01", hdrBg === "rgb(18, 17, 29)", `hdrBg=${hdrBg}`);
    const deskSW = await page.evaluate(() => document.documentElement.scrollWidth);
    const stageTopBorder = await page.$eval('[data-testid="stage-card"]', (el) => getComputedStyle(el).borderTopColor);
    rec("V-08", stageTopBorder === "rgb(249, 115, 22)", `borderTop=${stageTopBorder}`);

    const hudT = await page.textContent('[data-testid="hud-time"]');
    const hudL = await page.textContent('[data-testid="hud-layers"]');
    const hudP = await page.textContent('[data-testid="hud-progress"]');
    rec("V-02", Boolean(hudT && hudL === "Layers: 3 / 3" && hudP === "Progress: 25%" || hudP === "Progress: 50%"), `hud=${hudT}/${hudL}/${hudP}`);

    const filterAttrs = await page.$eval('[data-testid="gooey-filter"]', (el) => ({
      x: el.getAttribute("x"),
      y: el.getAttribute("y"),
      w: el.getAttribute("width"),
      h: el.getAttribute("height"),
    }));
    const filterOk = filterAttrs.x === "-25%" && filterAttrs.y === "-25%" && filterAttrs.w === "150%" && filterAttrs.h === "150%";
    rec("V-03", (await page.locator('[data-testid="main-svg"]').isVisible()) && filterOk, `filter=${JSON.stringify(filterAttrs)}`);

    const orbCount = await page.locator("[data-orbiter-id]").count();
    rec("V-04", orbCount === 12, `orbiters=${orbCount}`);
    rec("Q-02", orbCount === 12, `orbiters=${orbCount}`);
    rec("V-05", (await page.locator(".hotspot-dot").count()) === 2, "hotspots=2");
    rec("V-09", (await page.locator(".btn-grid button[data-testid^='bm-']").count()) === 5, "bookmarks=5");

    const hdrSt = await page.$eval('[data-testid="hdr"]', (el) => ({
      fg: getComputedStyle(el).color,
      bg: getComputedStyle(el).backgroundColor,
    }));
    const bodySt = await page.evaluate(() => ({
      fg: getComputedStyle(document.body).color,
      bg: getComputedStyle(document.body).backgroundColor,
    }));
    const hdrCR = cr(hdrSt.fg, hdrSt.bg);
    const bodyCR = cr(bodySt.fg, bodySt.bg);
    rec("V-12", hdrCR >= 4.5 && bodyCR >= 4.5, `hdr=${hdrCR}:1, body=${bodyCR}:1`);
    await page.screenshot({ path: path.join(ssDir, "01_stage_mid.png"), fullPage: true });

    // Check 1280x720 desktop fit too
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.waitForTimeout(80);
    const d1280SW = await page.evaluate(() => document.documentElement.scrollWidth);
    rec("V-10", deskSW <= 1440 && d1280SW <= 1280, `1440=${deskSW}, 1280=${d1280SW}`);
    await page.setViewportSize({ width: 1440, height: 900 });

    // F-14: Time-sampled orbital movement 0 -> 2 -> 4 -> 8 and bit-exact 2.0s rewind
    await setSlider(page, '[data-testid="time-slider"]', 0.0);
    const o0 = await page.getAttribute('[data-orbiter-id="O1"]', "cx");
    await setSlider(page, '[data-testid="time-slider"]', 2.0);
    const o2 = await page.getAttribute('[data-orbiter-id="O1"]', "cx");
    await setSlider(page, '[data-testid="time-slider"]', 4.0);
    const o4 = await page.getAttribute('[data-orbiter-id="O1"]', "cx");
    await setSlider(page, '[data-testid="time-slider"]', 8.0);
    const o8 = await page.getAttribute('[data-orbiter-id="O1"]', "cx");
    await setSlider(page, '[data-testid="time-slider"]', 2.0);
    const o2Again = await page.getAttribute('[data-orbiter-id="O1"]', "cx");
    rec("F-14", o0 !== o2 && o2 !== o4 && o4 !== o8 && o2 === o2Again, `cx:${o0}->${o2}->${o4}->${o8}, exact=${o2 === o2Again}`);

    // F-13: Seed 203442 vs Seed 108 and preset switch changes orbiter coordinates & background
    await page.click('[data-testid="seed-108"]');
    const oSeed108 = await page.getAttribute('[data-orbiter-id="O1"]', "cx");
    await page.click('[data-testid="seed-203442"]');
    await page.click('[data-testid="preset-gooey-droplets"]');
    const bgGooey = await page.$eval('[data-testid="stage-card"]', (el) => getComputedStyle(el).backgroundColor);
    await page.click('[data-testid="preset-atomic-fusion"]');
    rec("F-13", oSeed108 !== o2 && bgGooey !== "rgb(11, 10, 20)", `s203442=${o2}, s108=${oSeed108}, bg=${bgGooey}`);

    // Q-05: 0% -> 50% (exact half circumference) -> 100% progress arc math
    const expectedC = 2 * Math.PI * 168;
    await setSlider(page, '[data-testid="progress-slider"]', 0);
    const off0 = Number(await page.getAttribute('[data-testid="progress-ring"]', "stroke-dashoffset"));
    await setSlider(page, '[data-testid="progress-slider"]', 50);
    const off50 = Number(await page.getAttribute('[data-testid="progress-ring"]', "stroke-dashoffset"));
    await page.screenshot({ path: path.join(ssDir, "02_progress_50pct.png"), fullPage: true });
    await setSlider(page, '[data-testid="progress-slider"]', 100);
    const off100 = Number(await page.getAttribute('[data-testid="progress-ring"]', "stroke-dashoffset"));
    const arcExact = Math.abs(off0 - expectedC) < 0.01 && Math.abs(off50 - expectedC / 2) < 0.01 && Math.abs(off100) < 0.01;
    rec("Q-05", arcExact, `C=${expectedC.toFixed(4)}, off0=${off0}, off50=${off50}, off100=${off100}`);

    // F-04, F-05, Q-03, Q-04: Bookmarks first & last
    await page.click('[data-testid="bm-0"]');
    const pFirst = await page.textContent('[data-testid="hud-phase"]');
    await page.click('[data-testid="bm-4"]');
    const pLast = await page.textContent('[data-testid="hud-phase"]');
    const pctEnd = await page.textContent('[data-testid="center-pct"]');
    rec("Q-03", pFirst === "Phase: Nucleation", `first=${pFirst}`);
    rec("Q-04", pLast === "Phase: Plasma Steady" && pctEnd === "100%", `last=${pLast}, pct=${pctEnd}`);
    rec("F-04", pLast === "Phase: Plasma Steady", `bmLast=${pLast}`);
    rec("F-05", pFirst !== pLast, `${pFirst}->${pLast}`);
    await page.screenshot({ path: path.join(ssDir, "05_stage_finale.png"), fullPage: true });

    // F-01 Play, F-02 Reset, F-03 Controlled Clock 1x vs 2x
    const pageClk = await ctx.newPage();
    await pageClk.clock.install({ time: 0 });
    await pageClk.clock.pauseAt(0);
    await pageClk.goto(baseUrl, { waitUntil: "domcontentloaded" });
    await pageClk.waitForSelector('[data-testid="hud-time"]');
    await pageClk.click('[data-testid="reset-btn"]');
    const resetT = await pageClk.textContent('[data-testid="hud-time"]');
    rec("F-02", resetT === "t=0.0s / 8.0s", `afterReset=${resetT}`);

    await pageClk.click('[data-testid="play-btn"]');
    await pageClk.clock.runFor(600);
    await pageClk.click('[data-testid="play-btn"]');
    const t1x = Number((await pageClk.textContent('[data-testid="hud-time"]')).match(/t=([0-9.]+)s/)?.[1] || 0);

    await pageClk.click('[data-testid="reset-btn"]');
    await pageClk.click('[data-testid="speed-btn"]');
    const spdTxt = await pageClk.textContent('[data-testid="speed-btn"]');
    await pageClk.click('[data-testid="play-btn"]');
    await pageClk.clock.runFor(600);
    await pageClk.click('[data-testid="play-btn"]');
    const t2x = Number((await pageClk.textContent('[data-testid="hud-time"]')).match(/t=([0-9.]+)s/)?.[1] || 0);
    await pageClk.close();

    rec("F-01", t1x > 0 && Math.abs(t1x - 0.6) < 0.08, `clk600ms_1x=${t1x}s`);
    rec("F-03", Boolean(spdTxt && spdTxt.includes("2x")) && Math.abs(t2x - t1x * 2) < 0.08, `speed=${spdTxt}, 1x=${t1x}s, 2x=${t2x}s`);

    // F-06 & F-07: Hotspots
    await page.click('[data-testid="hs1"]');
    const i1 = await page.textContent('[data-testid="inspector-text"]');
    await page.click('[data-testid="hs2"]');
    const i2 = await page.textContent('[data-testid="inspector-text"]');
    rec("F-06", Boolean(i1 && i1.includes("SVG Gooey Filter")), `hs1=${i1}`);
    rec("F-07", Boolean(i2 && i2.includes("Progress Ring")), `hs2=${i2}`);

    // F-08, F-09, F-10, V-07, Q-06: 3 Layer toggles
    const lyrNames = ["field", "gooey-orbits", "progress-hud"];
    await page.click(`[data-testid="layer-${lyrNames[0]}"]`);
    const v0 = await page.getAttribute(`g[data-layer="${lyrNames[0]}"]`, "visibility");
    await page.click(`[data-testid="layer-${lyrNames[1]}"]`);
    const v1 = await page.getAttribute(`g[data-layer="${lyrNames[1]}"]`, "visibility");
    await page.click(`[data-testid="layer-${lyrNames[2]}"]`);
    const v2 = await page.getAttribute(`g[data-layer="${lyrNames[2]}"]`, "visibility");
    const hud0 = await page.textContent('[data-testid="hud-layers"]');
    rec("F-08", v0 === "hidden", `l0Hidden=${v0 === "hidden"}`);
    rec("F-09", v1 === "hidden", `l1Hidden=${v1 === "hidden"}`);
    rec("F-10", v2 === "hidden", `l2Hidden=${v2 === "hidden"}`);
    rec("V-07", v0 === "hidden" && v1 === "hidden" && v2 === "hidden", "all 3 layers hidden cleanly");
    rec("Q-06", hud0 === "Layers: 0 / 3", `hud=${hud0}`);

    for (const l of lyrNames) await page.click(`[data-testid="layer-${l}"]`);
    await page.click('[data-testid="bm-2"]');

    // F-11 & Q-07: Export .svg XML DOMParser exact verification
    await page.click('[data-testid="layer-field"]');
    const liveOrbiters = await page.$$eval("[data-orbiter-id]", (els) =>
      els.map((e) => ({
        id: e.getAttribute("data-orbiter-id"),
        cx: e.getAttribute("cx"),
        cy: e.getAttribute("cy"),
        fill: e.getAttribute("fill"),
      })),
    );
    const [dl] = await Promise.all([page.waitForEvent("download"), page.click('[data-testid="export-svg-btn"]')]);
    const svgText = fs.readFileSync(await dl.path(), "utf-8");
    const parsed = await page.evaluate(
      ({ xml, live }) => {
        const doc = new DOMParser().parseFromString(xml, "image/svg+xml");
        const err = doc.querySelector("parsererror");
        const gVis = Object.fromEntries(
          Array.from(doc.querySelectorAll("g[data-layer]")).map((g) => [
            g.getAttribute("data-layer"),
            g.getAttribute("visibility"),
          ]),
        );
        const ex = Array.from(doc.querySelectorAll("[data-orbiter-id]")).map((e) => ({
          id: e.getAttribute("data-orbiter-id"),
          cx: e.getAttribute("cx"),
          cy: e.getAttribute("cy"),
          fill: e.getAttribute("fill"),
        }));
        const filterEl = doc.querySelector("filter#kinetic-gooey");
        const nodesExact =
          ex.length === live.length &&
          live.every((o, i) => o.id === ex[i].id && o.cx === ex[i].cx && o.cy === ex[i].cy && o.fill === ex[i].fill);
        return {
          err: Boolean(err),
          hasFilter: Boolean(filterEl),
          layersOk: gVis.field === "hidden" && gVis["gooey-orbits"] === "visible" && gVis["progress-hud"] === "visible",
          nodesExact,
        };
      },
      { xml: svgText, live: liveOrbiters },
    );
    await page.click('[data-testid="layer-field"]');
    rec("F-11", !parsed.err && parsed.hasFilter && parsed.layersOk && parsed.nodesExact, `file=${dl.suggestedFilename()}, exact=${parsed.nodesExact}`);
    rec("Q-07", !parsed.err && parsed.hasFilter && parsed.layersOk && parsed.nodesExact, `bytes=${svgText.length}, exact=${parsed.nodesExact}`);

    // V-06 & F-12: Reduced motion pauses & disables Play
    await page.click('[data-testid="reduced-btn"]');
    const redTxt = await page.textContent('[data-testid="reduced-btn"]');
    const playDis = await page.isDisabled('[data-testid="play-btn"]');
    rec("V-06", Boolean(redTxt && redTxt.includes("ON")), `reduced=${redTxt}`);
    rec("F-12", playDis, `playDisabled=${playDis}`);
    await page.screenshot({ path: path.join(ssDir, "03_reduced_motion.png"), fullPage: true });

    // V-11 & Q-08: 390px mobile zero overflow
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(100);
    const mobSW = await page.evaluate(() => document.documentElement.scrollWidth);
    rec("V-11", mobSW <= 390, `mobSW=${mobSW}/390`);
    rec("Q-08", deskSW <= 1440 && d1280SW <= 1280 && mobSW <= 390, `desk1440=${deskSW}, desk1280=${d1280SW}, mob=${mobSW}`);
    await page.screenshot({ path: path.join(ssDir, "04_mobile_390.png"), fullPage: true });

    rec("Q-01", consoleErr.length === 0 && pageErr.length === 0, `consoleErr=${consoleErr.length}, pageErr=${pageErr.length}`);

    const passed = results.filter((r) => r.status === "PASS").length;
    const summary = {
      benchmark: "B1-11642 KineticOrb LoaderLab",
      total: results.length,
      passed,
      failed: results.length - passed,
      all_passed: passed === 36,
      results,
    };
    const jsonOut = JSON.stringify(summary, null, 2);
    console.log(jsonOut);
    if (reportArg) {
      fs.writeFileSync(path.resolve(ROOT, reportArg), jsonOut + "\n", "utf8");
    }
    if ((strict || true) && passed !== 36) process.exit(1);
  } finally {
    if (browser) await browser.close();
    try {
      process.kill(-proc.pid);
    } catch {}
  }
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
