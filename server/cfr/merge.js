'use strict';
// Merges the strategy sums of several training runs (same bucket edges) and writes the
// compact strategy file the live game reads.
//
//   node cfr/merge.js out.json ck1.json ck2.json ...
const fs = require('fs');
const G = require('../src/bots/hunl-abstract');

const [out, ...files] = process.argv.slice(2);
const sums = new Map();
let iterations = 0;
let edges = null;
let buckets = null;
let metric = 'ehs';
for (const f of files) {
  const d = JSON.parse(fs.readFileSync(f, 'utf8'));
  if (edges && JSON.stringify(edges) !== JSON.stringify(d.edges)) throw new Error(f + ' was trained with different bucket edges');
  edges = d.edges;
  buckets = d.buckets;
  metric = d.metric || 'ehs';
  iterations += d.iter;
  for (const [k, , s] of d.rows) {
    const prev = sums.get(k);
    if (!prev) sums.set(k, Float64Array.from(s));
    else for (let i = 0; i < s.length; i++) prev[i] += s[i];
  }
}

// Group by betting history.
const byHist = new Map();
for (const [k, s] of sums) {
  const [street, card, hist] = [k.slice(0, k.indexOf(':')), k.slice(k.indexOf(':') + 1, k.lastIndexOf(':')), k.slice(k.lastIndexOf(':') + 1)];
  let total = 0;
  for (const v of s) total += v;
  if (total <= 0) continue;
  if (!byHist.has(hist)) byHist.set(hist, { street: Number(street), cards: new Map() });
  byHist.get(hist).cards.set(card, s);
}

const strategy = {};
let blocks = 0;
for (const [hist, { street, cards }] of byHist) {
  const n = G.legal(G.stateFromHist(hist)).length;
  const count = street === 0 ? G.CLASSES.length : buckets[street];
  let str = '';
  for (let i = 0; i < count; i++) {
    const key = street === 0 ? G.CLASSES[i] : String(i);
    const s = cards.get(key);
    if (s && s.length === n) {
      str += G.encodeProbs(Array.from(s));
      blocks++;
    } else str += '.'.repeat(n);
  }
  strategy[hist] = str;
}
fs.writeFileSync(out, JSON.stringify({ version: 2, iterations, stack: G.STACK, edges, buckets, metric, strategy }));
console.log(`merged ${files.length} runs, ${iterations} iterations, ${byHist.size} histories, ${blocks} information sets -> ${out} (${(fs.statSync(out).size / 1e6).toFixed(2)} MB)`);
