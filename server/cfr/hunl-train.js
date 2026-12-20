'use strict';
// Trains the heads-up CFR player with external-sampling Monte Carlo CFR (MCCFR) on the
// simplified game in src/bots/hunl-abstract.js, then writes the average strategy to
// src/bots/cfr-strategy.json for the live game.
//
//   node cfr/hunl-train.js --minutes 60 [--seed 1] [--edges-from cfr/edges.json] [--resume ck.json]
//   node cfr/hunl-train.js --edges-only cfr/edges.json   (bucket edges shared by parallel runs)
//
// Each iteration deals random cards, then for one player (alternating) explores every
// action at that player's turns and samples one action at the opponent's turns. Regrets
// are discounted early on (Linear CFR, as in Pluribus), and the strategy average is
// weighted by iteration so early noise fades.
const fs = require('fs');
const path = require('path');
const G = require('../src/bots/hunl-abstract');
const { seeded } = require('../bench/rng');
const { scoreIds } = require('../src/fasteval');

const args = process.argv.slice(2);
const opt = (n, d) => {
  const i = args.indexOf('--' + n);
  return i >= 0 ? args[i + 1] : d;
};
const MINUTES = Number(opt('minutes', 10));
const SEED = Number(opt('seed', 1));
const OUT = opt('out', path.join(__dirname, '../src/bots/cfr-strategy.json'));
const CKPT = opt('checkpoint', path.join(__dirname, 'checkpoint.json'));
const BUCKETS = [0, Number(opt('flop', 16)), Number(opt('turn', 16)), Number(opt('river', 16))];
const EHS_SAMPLES = Number(opt('ehs', 150));
const METRIC = opt('metric', 'ehs2');
const rng = seeded(SEED);

// ---------- bucket edges from the EHS distribution ----------
function edgesFor(street, n, deals = 12000) {
  const cards = street === 1 ? 3 : street === 2 ? 4 : 5;
  const vals = [];
  const deck = Array.from({ length: 52 }, (_, i) => i);
  for (let k = 0; k < deals; k++) {
    for (let i = 0; i < 2 + cards; i++) {
      const j = i + Math.floor(rng() * (52 - i));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    vals.push(G.strength(METRIC, [deck[0], deck[1]], deck.slice(2, 2 + cards), rng, 300));
  }
  vals.sort((a, b) => a - b);
  const edges = [];
  for (let b = 1; b < n; b++) edges.push(+vals[Math.floor((b * vals.length) / n)].toFixed(4));
  return edges;
}

// ---------- regret tables ----------
const table = new Map(); // key -> { r: Float64Array, s: Float64Array }
function node(key, n) {
  let x = table.get(key);
  if (!x) {
    x = { r: new Float64Array(n), s: new Float64Array(n) };
    table.set(key, x);
  }
  return x;
}
function current(x, out) {
  let sum = 0;
  for (let i = 0; i < x.r.length; i++) sum += x.r[i] > 0 ? x.r[i] : 0;
  for (let i = 0; i < x.r.length; i++) out[i] = sum > 0 ? (x.r[i] > 0 ? x.r[i] / sum : 0) : 1 / x.r.length;
  return out;
}

// ---------- one deal ----------
let EDGES = null;
function cardKeys(hole, board) {
  const keys = [G.preflopClass(hole[0], hole[1])];
  for (let st = 1; st <= 3; st++) {
    const b = board.slice(0, st === 1 ? 3 : st === 2 ? 4 : 5);
    keys.push(String(G.bucketOf(G.strength(METRIC, hole, b, rng, EHS_SAMPLES), EDGES[st])));
  }
  return keys;
}

function showdownWinner(h0, h1, board) {
  const a = scoreIds([h0[0], h0[1], ...board], 7);
  const b = scoreIds([h1[0], h1[1], ...board], 7);
  return a > b ? 0 : a < b ? 1 : -1;
}

function utility(s, p, winner) {
  if (s.folded >= 0) return s.folded === p ? -s.contrib[p] : s.contrib[1 - p];
  if (winner === -1) return 0;
  return winner === p ? s.contrib[1 - p] : -s.contrib[p];
}

function traverse(s, p, keys, winner, t) {
  if (s.done) return utility(s, p, winner);
  const me = s.toAct;
  const acts = G.legal(s);
  const x = node(G.infoKey(s.street, keys[me][s.street], s.hist), acts.length);
  const strat = current(x, new Float64Array(acts.length));
  if (me === p) {
    const vals = new Float64Array(acts.length);
    let v = 0;
    for (let i = 0; i < acts.length; i++) {
      vals[i] = traverse(G.step(s, acts[i]), p, keys, winner, t);
      v += strat[i] * vals[i];
    }
    for (let i = 0; i < acts.length; i++) x.r[i] += vals[i] - v;
    return v;
  }
  // Opponent: add to their average strategy, then sample one action.
  for (let i = 0; i < acts.length; i++) x.s[i] += t * strat[i];
  let r = rng();
  let i = 0;
  for (; i < acts.length - 1; i++) {
    r -= strat[i];
    if (r <= 0) break;
  }
  return traverse(G.step(s, acts[i]), p, keys, winner, t);
}

function discount(factor) {
  for (const x of table.values()) {
    for (let i = 0; i < x.r.length; i++) {
      x.r[i] *= factor;
      x.s[i] *= factor;
    }
  }
}

// ---------- save ----------
function saveCheckpoint(iter) {
  const rows = [];
  for (const [k, x] of table) rows.push([k, Array.from(x.r, (v) => +v.toFixed(3)), Array.from(x.s, (v) => +v.toPrecision(5))]);
  fs.writeFileSync(CKPT, JSON.stringify({ iter, edges: EDGES, buckets: BUCKETS, metric: METRIC, rows }));
}

function loadCheckpoint(file) {
  const d = JSON.parse(fs.readFileSync(file, 'utf8'));
  EDGES = d.edges;
  for (const [k, r, s] of d.rows) table.set(k, { r: Float64Array.from(r), s: Float64Array.from(s) });
  return d.iter;
}

// The live player only needs the average strategy, as whole percentages.
function exportStrategy(iter) {
  const strat = {};
  let kept = 0;
  for (const [k, x] of table) {
    let sum = 0;
    for (const v of x.s) sum += v;
    if (sum <= 0) continue;
    const probs = Array.from(x.s, (v) => Math.round((100 * v) / sum));
    strat[k] = probs;
    kept++;
  }
  fs.writeFileSync(OUT, JSON.stringify({ version: 1, iterations: iter, stack: G.STACK, edges: EDGES, buckets: BUCKETS, metric: METRIC, strategy: strat }));
  return kept;
}

// ---------- main ----------
let iter = 0;
if (opt('resume')) iter = loadCheckpoint(opt('resume'));
// Several runs that will be merged must share the same bucket edges.
if (!EDGES && opt('edges-from')) {
  const e = JSON.parse(fs.readFileSync(opt('edges-from'), 'utf8'));
  if ((e.metric || 'ehs') !== METRIC) throw new Error('edges file was made with metric ' + e.metric);
  EDGES = e.edges;
}
if (opt('edges-only')) {
  // Just compute bucket edges for this metric and bucket count, for runs that will be merged.
  EDGES = [null, edgesFor(1, BUCKETS[1], 20000), edgesFor(2, BUCKETS[2], 20000), edgesFor(3, BUCKETS[3], 20000)];
  fs.writeFileSync(opt('edges-only'), JSON.stringify({ metric: METRIC, buckets: BUCKETS, edges: EDGES }));
  console.log('wrote edges', JSON.stringify(EDGES));
  process.exit(0);
}
if (!EDGES) {
  EDGES = [null, edgesFor(1, BUCKETS[1]), edgesFor(2, BUCKETS[2]), edgesFor(3, BUCKETS[3])];
  console.log('bucket edges', JSON.stringify(EDGES));
}
const deck = Array.from({ length: 52 }, (_, i) => i);
const started = Date.now();
const deadline = started + MINUTES * 60000;
let lastLog = started;
let lastSave = started;
while (Date.now() < deadline) {
  iter++;
  for (let i = 0; i < 9; i++) {
    const j = i + Math.floor(rng() * (52 - i));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const h0 = [deck[0], deck[1]];
  const h1 = [deck[2], deck[3]];
  const board = deck.slice(4, 9);
  const keys = [cardKeys(h0, board), cardKeys(h1, board)];
  const winner = showdownWinner(h0, h1, board);
  traverse(G.initial(), iter % 2, keys, winner, iter);
  // Linear CFR: early iterations count less, so their noise washes out.
  if (iter % 20000 === 0 && iter <= 2000000) discount(iter / 20000 / (iter / 20000 + 1));
  const now = Date.now();
  if (now - lastLog > 60000) {
    console.log(`${((now - started) / 60000).toFixed(1)} min, ${iter} iterations, ${table.size} information sets, ${Math.round(iter / ((now - started) / 1000))}/s`);
    lastLog = now;
  }
  if (now - lastSave > 10 * 60000) {
    saveCheckpoint(iter);
    lastSave = now;
  }
}
saveCheckpoint(iter);
const kept = exportStrategy(iter);
console.log(`done: ${iter} iterations, ${table.size} information sets, ${kept} exported to ${OUT}`);
