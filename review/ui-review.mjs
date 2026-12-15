// Review bot: drives the site in headless Chromium at phone, tablet and desktop sizes (upright and sideways), plays a few
// hands against the built-in AI seats, takes a screenshot of every screen, runs the checks in
// audit.js on each one, and writes review-output/<label>/report.md plus report.json.
//
//   BASE_URL=http://localhost:3000 node review/ui-review.mjs [label]
//
// The game server must be reachable from the site (see review/README.md for running both locally).
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const BASE_URL = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const LABEL = process.argv[2] || process.env.REVIEW_LABEL || "latest";
const OUT = path.resolve(process.env.REVIEW_OUT || path.join(here, "..", "review-output"), LABEL);
const HANDS = Number(process.env.REVIEW_HANDS || 3);

const VIEWPORTS = [
  { name: "phone", width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  { name: "phone-landscape", width: 844, height: 390, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  { name: "tablet", width: 768, height: 1024, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  { name: "tablet-landscape", width: 1024, height: 768, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  { name: "desktop", width: 1440, height: 900, isMobile: false, hasTouch: false, deviceScaleFactor: 1 },
];

// Points off per finding, by severity. A screen starts at 100.
const WEIGHT = { high: 10, medium: 4, low: 1 };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function capture(page, vp, shots, name, note) {
  await page.addScriptTag({ path: path.join(here, "audit.js") });
  await sleep(150);
  const findings = await page.evaluate((o) => window.__review.audit(o), { phone: vp.hasTouch });
  const cls = await page.evaluate(() => {
    const v = window.__reviewCLS || 0;
    window.__reviewCLS = 0;
    return v;
  });
  if (cls > 0.1) findings.push({ check: "layout-shift", severity: cls > 0.25 ? "high" : "medium", message: `Layout shift score ${cls.toFixed(3)} (good is under 0.1)`, selector: "" });
  const file = `${vp.name}-${String(shots.length + 1).padStart(2, "0")}-${name}.png`;
  await page.screenshot({ path: path.join(OUT, file) });
  const score = Math.max(0, 100 - findings.reduce((s, f) => s + (WEIGHT[f.severity] || 0), 0));
  shots.push({ viewport: vp.name, name, note, file, score, cls: Number(cls.toFixed(3)), findings });
  console.log(`  ${file}: score ${score}, ${findings.length} findings`);
}

// Accessible-name lookups so the bot keeps working when the markup changes.
const btn = (page, name) => page.getByRole("button", { name });

async function visibleNow(locator) {
  try {
    return await locator.first().isVisible();
  } catch {
    return false;
  }
}

async function handNumber(page) {
  const t = await page
    .locator("[data-testid=hand-number], h3")
    .filter({ hasText: /^Hand \d+/ })
    .first()
    .textContent({ timeout: 500 })
    .catch(() => "");
  const m = /Hand (\d+)/.exec(t || "");
  return m ? Number(m[1]) : 0;
}

async function runViewport(browser, vp) {
  console.log(`${vp.name} ${vp.width}x${vp.height}`);
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    isMobile: vp.isMobile,
    hasTouch: vp.hasTouch,
    deviceScaleFactor: vp.deviceScaleFactor,
    reducedMotion: "no-preference",
  });
  await context.addInitScript(() => {
    window.__reviewCLS = 0;
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) if (!e.hadRecentInput) window.__reviewCLS += e.value;
      }).observe({ type: "layout-shift", buffered: true });
    } catch {}
  });
  const page = await context.newPage();
  const consoleErrors = [];
  page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text().slice(0, 300)));
  page.on("pageerror", (e) => consoleErrors.push(`Uncaught: ${String(e.message || e).slice(0, 300)}`));
  const shots = [];
  const steps = [];
  const step = (s) => {
    steps.push(s);
    console.log(`  - ${s}`);
  };

  try {
    await page.goto(BASE_URL, { waitUntil: "networkidle" });
    await capture(page, vp, shots, "lobby", "The lobby on first visit");

    await page.getByLabel(/your name/i).first().fill(`Bot ${vp.name}`);
    await btn(page, /create table/i).click();
    await page.waitForURL(/\/t\/[A-Z0-9]{6}/, { timeout: 20000 });
    step(`Created table ${page.url().split("/t/")[1]}`);
    await btn(page, /sit here|take seat|^sit$/i).first().waitFor({ timeout: 20000 });
    await sleep(600);
    await capture(page, vp, shots, "table-empty", "A new table before anyone sits");

    await btn(page, /sit here|take seat|^sit$/i).first().click();
    await btn(page, /sit down/i).waitFor({ timeout: 5000 });
    await capture(page, vp, shots, "buy-in", "Choosing a buy-in for a seat");
    await btn(page, /sit down/i).click();
    step("Sat down");
    for (let i = 0; i < 2; i++) {
      await btn(page, /add ai/i).first().click();
      await sleep(400);
    }
    step("Added two AI players");
    await sleep(400);
    await capture(page, vp, shots, "seated", "Seated with two AI players, before dealing");
    await btn(page, /start dealing|deal/i).first().click();
    step("Started dealing");

    // Play HANDS hands: check or call, raise once with a preset, screenshot the first decision
    // of each street and each showdown.
    const seenStreets = new Set();
    let raised = false;
    let showdowns = 0;
    const deadline = Date.now() + 150000;
    const actions = page.getByRole("group", { name: "Your action" });
    while (Date.now() < deadline) {
      const hand = await handNumber(page);
      if (hand > HANDS) break;
      if (await visibleNow(actions)) {
        const boardCount = await page.locator("[data-testid=board] img, .board img").count();
        const street = boardCount === 0 ? "preflop" : boardCount === 3 ? "flop" : boardCount === 4 ? "turn" : "river";
        const key = `${hand}-${street}`;
        if (!seenStreets.has(street)) {
          await sleep(500);
          await capture(page, vp, shots, `my-turn-${street}`, `Your turn, ${street}`);
        }
        seenStreets.add(street);
        if (!raised && hand >= 2) {
          const preset = btn(page, /½ pot|half pot|^pot$/i).first();
          if (await visibleNow(preset)) {
            await preset.click();
            await sleep(200);
            await capture(page, vp, shots, "raise-sizing", "Picking a raise size");
            const raise = btn(page, /^(raise|bet|all-in)/i).first();
            await raise.click();
            raised = true;
            step(`Hand ${hand}: raised with a preset`);
            await sleep(700);
            continue;
          }
        }
        const check = btn(page, /^check/i).first();
        const call = btn(page, /^call/i).first();
        if (await visibleNow(check)) await check.click();
        else if (await visibleNow(call)) await call.click();
        else await btn(page, /^fold/i).first().click();
        step(`Hand ${hand} ${street} (${key}): acted`);
        await sleep(700);
        continue;
      }
      const result = page.locator("[role=status]").filter({ hasText: /wins|split/i });
      if (showdowns < 2 && (await visibleNow(result))) {
        await capture(page, vp, shots, `hand-result-${showdowns + 1}`, "End of a hand");
        showdowns++;
        await result.first().waitFor({ state: "hidden", timeout: 15000 }).catch(() => {});
        continue;
      }
      await sleep(300);
    }
    step(`Played to hand ${await handNumber(page)}`);
  } catch (e) {
    step(`Stopped early: ${String(e.message || e).split("\n")[0]}`);
    await page.screenshot({ path: path.join(OUT, `${vp.name}-error.png`) }).catch(() => {});
  }
  await context.close();
  return { viewport: vp, shots, steps, consoleErrors };
}

function report(runs) {
  const lines = [`# UI review: ${LABEL}`, "", `Site: ${BASE_URL}. ${new Date().toISOString()}.`, ""];
  const all = runs.flatMap((r) => r.shots);
  const avg = all.length ? Math.round(all.reduce((s, x) => s + x.score, 0) / all.length) : 0;
  const count = (sev) => all.reduce((s, x) => s + x.findings.filter((f) => f.severity === sev).length, 0);
  lines.push(`**Average screen score: ${avg}/100** across ${all.length} screens. Findings: ${count("high")} high, ${count("medium")} medium, ${count("low")} low.`, "");
  for (const r of runs) {
    lines.push(`## ${r.viewport.name} (${r.viewport.width}x${r.viewport.height})`, "");
    lines.push("| Screen | Score | High | Medium | Low | Layout shift |", "|---|---|---|---|---|---|");
    for (const s of r.shots) {
      const n = (sev) => s.findings.filter((f) => f.severity === sev).length;
      lines.push(`| ${s.note} (\`${s.file}\`) | ${s.score} | ${n("high")} | ${n("medium")} | ${n("low")} | ${s.cls} |`);
    }
    lines.push("");
    if (r.consoleErrors.length) {
      lines.push(`Console errors (${r.consoleErrors.length}):`, "");
      for (const e of [...new Set(r.consoleErrors)].slice(0, 10)) lines.push(`- \`${e.replace(/`/g, "'")}\``);
      lines.push("");
    } else lines.push("No console errors.", "");
    // Group findings across screens so a problem on every screen shows once with a count.
    const grouped = new Map();
    for (const s of r.shots)
      for (const f of s.findings) {
        const k = `${f.severity}|${f.check}|${f.selector}|${f.message.replace(/\d+(\.\d+)?/g, "#")}`;
        const g = grouped.get(k) || { ...f, screens: new Set() };
        g.screens.add(s.name);
        grouped.set(k, g);
      }
    const order = { high: 0, medium: 1, low: 2 };
    const list = [...grouped.values()].sort((a, b) => order[a.severity] - order[b.severity] || a.check.localeCompare(b.check));
    if (list.length) {
      lines.push("| Severity | Check | Element | Finding | Screens |", "|---|---|---|---|---|");
      for (const g of list.slice(0, 60))
        lines.push(`| ${g.severity} | ${g.check} | ${g.selector.replace(/\|/g, "/")} | ${g.message.replace(/\|/g, "/")} | ${g.screens.size} |`);
      if (list.length > 60) lines.push(`| | | | ${list.length - 60} more in report.json | |`);
      lines.push("");
    }
    lines.push("Steps:", "", ...r.steps.map((s) => `- ${s}`), "");
  }
  return { markdown: lines.join("\n"), avg };
}

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
const runs = [];
for (const vp of VIEWPORTS) runs.push(await runViewport(browser, vp));
await browser.close();
const { markdown, avg } = report(runs);
await writeFile(path.join(OUT, "report.md"), markdown);
await writeFile(path.join(OUT, "report.json"), JSON.stringify({ label: LABEL, baseUrl: BASE_URL, average: avg, runs }, null, 2));
console.log(`\nAverage score ${avg}/100. Report: ${path.join(OUT, "report.md")}`);
if (process.env.REVIEW_MIN_SCORE && avg < Number(process.env.REVIEW_MIN_SCORE)) process.exit(1);
