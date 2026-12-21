'use strict';
// Plays one candidate's evaluation matches for bench/tune.js. Receives { id, params, seed }
// and replies { id, score, parts }.
const { match } = require('./harness');
const { callingStation, randomBot, maniac, tag, jammer } = require('./baselines');
const strategy = require('../src/bots/strategy');
const { spotFill } = require('./tune-common');
const v1 = { name: 'v1', ...require('./equity-v1') };
const current = { name: 'current', decide: (s, r) => strategy.decide(spotFill(s), r) };

// Weights: the live AI and the tight-aggressive bot matter most; the easy opponents only a
// little (they are beaten by a lot anyway, and big numbers there shouldn't drive the search).
const PLAN = [
  { key: 'vsCurrent', villain: current, deals: 300, players: 2, w: 1 },
  { key: 'tag', villain: tag, deals: 250, players: 2, w: 1 },
  { key: 'tag6', villain: tag, deals: 50, players: 6, w: 1 },
  { key: 'v1', villain: v1, deals: 150, players: 2, w: 0.3 },
  { key: 'station', villain: callingStation, deals: 100, players: 2, w: 0.05 },
  { key: 'random', villain: randomBot, deals: 100, players: 2, w: 0.05 },
  { key: 'maniac', villain: maniac, deals: 100, players: 2, w: 0.05 },
  { key: 'jammer', villain: jammer, deals: 100, players: 2, w: 0.05 },
];

process.on('message', ({ id, params, seed, scale = 1 }) => {
  const hero = { name: 'candidate', decide: (s, r) => strategy.decide(spotFill(s), r, params) };
  const parts = {};
  let score = 0;
  for (const p of PLAN) {
    const r = match(hero, p.villain, { deals: Math.max(10, Math.round(p.deals * scale)), players: p.players, seed: seed + p.deals });
    parts[p.key] = r.bb100;
    score += p.w * Math.max(-2000, Math.min(2000, r.bb100));
  }
  process.send({ id, score, parts });
});
