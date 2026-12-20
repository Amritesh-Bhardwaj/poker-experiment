'use strict';
// Bot-vs-bot benchmark for the AI player. Prints a Markdown report.
//
//   node bench/run.js                 default suite (about a minute or two)
//   node bench/run.js --deals 3000    more deals, tighter error bars
//   node bench/run.js --json out.json --md out.md
//   node bench/run.js --max-mean-ms 4  exit with an error if thinking gets slower than that
//
// "current" is the AI player in src/bots/equity.js (what the live game uses).
// "v1" is a frozen copy of the AI player from before the December 2026 rewrite.
const fs = require('fs');
const { match, timingSummary } = require('./harness');
const { callingStation, randomBot, maniac, tag, jammer } = require('./baselines');

const args = process.argv.slice(2);
const opt = (name, dflt) => {
  const i = args.indexOf('--' + name);
  return i >= 0 ? args[i + 1] : dflt;
};
const deals = Number(opt('deals', 600));
const seed = Number(opt('seed', 2026));
const heroes = (opt('heroes', 'current,v1')).split(',');

const current = { name: 'current AI', ...require('../src/bots/equity') };
const v1 = { name: 'v1 AI (before)', ...require('./equity-v1') };
// "cfr": heads-up hands from the trained CFR strategy (src/bots/cfr-strategy.json), the
// regular strategy everywhere else. Used to judge a training run before switching it on.
const cfrPlayer = require('../src/bots/cfrplayer');
const cfr = {
  name: 'CFR player',
  decide(spot, rng) {
    return (spot.dealt.length === 2 && cfrPlayer.decide(spot, rng)) || current.decide(spot, rng);
  },
};
const HEROES = { current, v1, cfr };
const LABEL = { current: 'This version', v1: 'Before (v1)', cfr: 'CFR player' };

const suite = [
  { label: 'Heads-up vs calling station', villain: callingStation, players: 2 },
  { label: 'Heads-up vs random', villain: randomBot, players: 2 },
  { label: 'Heads-up vs maniac', villain: maniac, players: 2 },
  { label: 'Heads-up vs tight-aggressive rules', villain: tag, players: 2 },
  { label: 'Heads-up vs all-in jammer', villain: jammer, players: 2 },
  { label: '6-handed vs 5 calling stations', villain: callingStation, players: 6, dealsScale: 1 / 3 },
  { label: '6-handed vs 5 tight-aggressive', villain: tag, players: 6, dealsScale: 1 / 3 },
  { label: '6-handed vs 5 maniacs', villain: maniac, players: 6, dealsScale: 1 / 3 },
  { label: 'Fixed-limit heads-up vs tight-aggressive', villain: tag, players: 2, structure: 'fl' },
];

const fmt = (r) => `${r.bb100 >= 0 ? '+' : ''}${r.bb100.toFixed(1)} ± ${r.ci95.toFixed(1)}`;
const results = { deals, seed, rows: [], headToHead: null, timing: {} };
const started = Date.now();

for (const row of suite) {
  const out = { label: row.label };
  for (const h of heroes) {
    const r = match(HEROES[h], row.villain, {
      deals: Math.max(20, Math.round(deals * (row.dealsScale || 1))),
      players: row.players,
      structure: row.structure || 'nl',
      seed,
    });
    out[h] = r;
  }
  results.rows.push(out);
  process.stderr.write('.');
}

if (heroes.includes('current') && heroes.includes('v1')) {
  results.headToHead = match(current, v1, { deals, players: 2, seed: seed + 1 });
  results.headToHead6 = match(current, v1, { deals: Math.round(deals / 3), players: 6, seed: seed + 2 });
}
if (heroes.includes('cfr') && heroes.includes('current')) {
  results.cfrVsCurrent = match(cfr, current, { deals, players: 2, seed: seed + 5 });
}

for (const h of heroes) {
  const timing = { bot: HEROES[h], samples: [] };
  match(HEROES[h], tag, { deals: 60, players: 6, seed: seed + 3, timing });
  match(HEROES[h], callingStation, { deals: 120, players: 2, seed: seed + 4, timing });
  results.timing[h] = timingSummary(timing.samples);
}
results.seconds = (Date.now() - started) / 1000;
process.stderr.write('\n');

const lines = [];
lines.push('### AI player benchmark');
lines.push('');
lines.push(`Big blinds won per 100 hands by the AI player (± is a 95% confidence range). ${deals} heads-up deals, each played twice with seats swapped; 6-handed deals are played six times so the AI sits in every seat. Stacks are 100 big blinds.`);
lines.push('');
lines.push('| Match | ' + heroes.map((h) => LABEL[h]).join(' | ') + ' |');
lines.push('|---|' + heroes.map(() => '---:').join('|') + '|');
for (const r of results.rows) lines.push(`| ${r.label} | ${heroes.map((h) => fmt(r[h])).join(' | ')} |`);
if (results.headToHead) {
  lines.push('');
  lines.push(`**This version vs before (v1), heads-up:** ${fmt(results.headToHead)} bb/100 over ${results.headToHead.hands} hands.`);
  lines.push(`**This version vs five copies of v1, 6-handed:** ${fmt(results.headToHead6)} bb/100 over ${results.headToHead6.hands} hands.`);
}
if (results.cfrVsCurrent) {
  lines.push(`**CFR player vs this version, heads-up:** ${fmt(results.cfrVsCurrent)} bb/100 over ${results.cfrVsCurrent.hands} hands.`);
}
lines.push('');
lines.push('**Thinking time per decision** (Cloudflare Workers free plan allows about 10 ms of CPU per request):');
for (const h of heroes) {
  const t = results.timing[h];
  lines.push(`- ${h === 'v1' ? 'Before (v1), measured with the fast scorer' : LABEL[h]}: mean ${t.mean.toFixed(2)} ms, 95th percentile ${t.p95.toFixed(2)} ms, max ${t.max.toFixed(2)} ms over ${t.decisions} decisions.`);
}
const illegal = results.rows.reduce((a, r) => a + heroes.reduce((b, h) => b + r[h].illegal, 0), 0);
lines.push('');
lines.push(`Illegal moves corrected by the engine: ${illegal}. Run took ${results.seconds.toFixed(0)} s.`);
const md = lines.join('\n') + '\n';

process.stdout.write(md);
if (opt('json')) fs.writeFileSync(opt('json'), JSON.stringify(results, null, 2));
if (opt('md')) fs.writeFileSync(opt('md'), md);

// Gates for CI. Slow thinking is an error (it would blow the free plan's CPU budget);
// losing to the old version is a warning, since a deliberate trade-off can cause it.
const maxMean = Number(opt('max-mean-ms', 0));
if (maxMean && results.timing.current && results.timing.current.mean > maxMean) {
  console.error(`::error::The AI player takes ${results.timing.current.mean.toFixed(2)} ms per decision on average, over the ${maxMean} ms limit.`);
  process.exitCode = 1;
}
if (results.headToHead && results.headToHead.bb100 < 0) {
  console.error(`::warning::This version loses to the old AI player heads-up (${fmt(results.headToHead)} bb/100).`);
}
