'use strict';
// Kuhn poker: three cards (J, Q, K), one card each, ante 1, one bet of 1.
// Its equilibrium value is known exactly: the first player loses 1/18 per game. Solving it
// is the smallest proof that the CFR code is right.
const { Table } = require('./regret');

const ACTIONS = 2; // 0 = pass/check/fold, 1 = bet/call

function terminal(h) {
  return h === 'pp' || h === 'bp' || h === 'bb' || h === 'pbp' || h === 'pbb';
}

// Payoff to the player to act at h's start of the game (player 0), given cards.
function payoff(h, c0, c1) {
  const better = c0 > c1 ? 1 : -1;
  if (h === 'pp') return better;
  if (h === 'bp') return 1; // player 1 folded
  if (h === 'pbp') return -1; // player 0 folded
  return 2 * better; // bb or pbb: showdown for 2
}

function cfr(table, h, c, p0, p1, iter) {
  if (terminal(h)) return payoff(h, c[0], c[1]);
  const player = h.length % 2;
  const node = table.get(c[player] + h, ACTIONS);
  const s = node.strategy();
  const util = [0, 0];
  let nodeUtil = 0;
  for (let a = 0; a < ACTIONS; a++) {
    const next = h + (a === 0 ? 'p' : 'b');
    util[a] = player === 0 ? cfr(table, next, c, p0 * s[a], p1, iter) : cfr(table, next, c, p0, p1 * s[a], iter);
    nodeUtil += s[a] * util[a];
  }
  // Utilities are from player 0's view; flip for player 1.
  const sign = player === 0 ? 1 : -1;
  const myReach = player === 0 ? p0 : p1;
  const oppReach = player === 0 ? p1 : p0;
  for (let a = 0; a < ACTIONS; a++) {
    node.addDelta(a, sign * oppReach * (util[a] - nodeUtil));
    node.stratSum[a] += iter * myReach * s[a]; // linear averaging (CFR+)
  }
  return nodeUtil;
}

function train(iterations) {
  const table = new Table();
  const deals = [];
  for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (a !== b) deals.push([a, b]);
  for (let t = 1; t <= iterations; t++) {
    for (const d of deals) cfr(table, '', d, 1, 1, t);
    table.commit(); // CFR+: floor regrets once per full pass, not per deal
  }
  return table;
}

// Expected value for player 0 when both play the average strategies.
function value(table) {
  const avg = new Map();
  for (const [k, s] of table.map) avg.set(k, s.average());
  function ev(h, c) {
    if (terminal(h)) return payoff(h, c[0], c[1]);
    const player = h.length % 2;
    const s = avg.get(c[player] + h);
    return s[0] * ev(h + 'p', c) + s[1] * ev(h + 'b', c);
  }
  let total = 0;
  let n = 0;
  for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (a !== b) { total += ev('', [a, b]); n++; }
  return total / n;
}

module.exports = { train, value };
