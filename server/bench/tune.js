'use strict';
// Searches the strategy settings with the cross-entropy method: each generation samples
// candidates around the current mean, plays them all on the same deals against the
// benchmark opponents (including the live AI itself), and moves the mean toward the best.
//
//   node bench/tune.js --gens 30 --pop 24 --scale 1.5 --state tune-state.json
//
// The state file is rewritten every generation so a run can resume after an interruption.
const fs = require('fs');
const path = require('path');
const { fork } = require('child_process');
const { DEFAULTS } = require('../src/bots/strategy');
const { RANGES } = require('./tune-common');
const { seeded } = require('./rng');

const args = process.argv.slice(2);
const opt = (n, d) => {
  const i = args.indexOf('--' + n);
  return i >= 0 ? args[i + 1] : d;
};
const GENS = Number(opt('gens', 30));
const POP = Number(opt('pop', 24));
const ELITE = Math.max(2, Math.round(POP / 4));
const WORKERS = Number(opt('workers', require('os').cpus().length));
const SCALE = Number(opt('scale', 1)); // more deals per match: less noise, slower
const STATE = opt('state', path.join(__dirname, 'tune-state.json'));
const keys = Object.keys(RANGES);
const norm = (k, v) => (v - RANGES[k][0]) / (RANGES[k][1] - RANGES[k][0]);
const denorm = (k, x) => RANGES[k][0] + Math.max(0, Math.min(1, x)) * (RANGES[k][1] - RANGES[k][0]);

let state = fs.existsSync(STATE)
  ? JSON.parse(fs.readFileSync(STATE, 'utf8'))
  : { gen: 0, mean: keys.map((k) => norm(k, DEFAULTS[k])), sd: keys.map(() => 0.18), history: [] };
const rng = seeded(1000 + state.gen);
const gauss = () => Math.sqrt(-2 * Math.log(rng() || 1e-9)) * Math.cos(2 * Math.PI * rng());

const workers = Array.from({ length: WORKERS }, () => fork(path.join(__dirname, 'tune-worker.js')));
function evaluate(list, seed) {
  return new Promise((resolve) => {
    const results = new Array(list.length);
    let next = 0;
    let done = 0;
    const give = (w) => {
      if (next >= list.length) return;
      const id = next++;
      w.send({ id, params: list[id], seed, scale: SCALE });
    };
    for (const w of workers) {
      w.removeAllListeners('message');
      w.on('message', (m) => {
        results[m.id] = m;
        done++;
        if (done === list.length) resolve(results);
        else give(w);
      });
      give(w);
    }
  });
}

const toParams = (x) => Object.fromEntries(keys.map((k, i) => [k, +denorm(k, x[i]).toFixed(4)]));

(async () => {
  while (state.gen < GENS) {
    const seed = 50000 + state.gen * 977;
    const xs = [state.mean.slice()]; // the current mean always competes
    while (xs.length < POP) xs.push(state.mean.map((m, i) => Math.max(0, Math.min(1, m + state.sd[i] * gauss()))));
    const t0 = Date.now();
    const res = await evaluate(xs.map(toParams), seed);
    const order = res.map((r, i) => ({ i, s: r.score })).sort((a, b) => b.s - a.s);
    const elite = order.slice(0, ELITE).map((o) => xs[o.i]);
    state.mean = keys.map((_, j) => elite.reduce((a, x) => a + x[j], 0) / elite.length);
    state.sd = keys.map((_, j) => {
      const m = state.mean[j];
      const v = elite.reduce((a, x) => a + (x[j] - m) ** 2, 0) / elite.length;
      return Math.max(0.03, 0.7 * Math.sqrt(v) + 0.3 * state.sd[j]);
    });
    state.gen++;
    const best = res[order[0].i];
    state.history.push({ gen: state.gen, best: +best.score.toFixed(1), meanScore: +res[0].score.toFixed(1), parts: res[0].parts });
    state.params = toParams(state.mean);
    fs.writeFileSync(STATE, JSON.stringify(state, null, 1));
    console.log(`gen ${state.gen}: best ${best.score.toFixed(1)}, previous mean ${res[0].score.toFixed(1)} (vs live ${res[0].parts.vsCurrent.toFixed(0)}, tag ${res[0].parts.tag.toFixed(0)}, tag6 ${res[0].parts.tag6.toFixed(0)}), ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  console.log(JSON.stringify(state.params, null, 1));
  for (const w of workers) w.kill();
})();
