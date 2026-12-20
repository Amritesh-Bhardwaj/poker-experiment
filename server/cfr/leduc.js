'use strict';
// Leduc Hold'em, the standard small test game for poker AI: six cards (J, Q, K in two
// suits), one private card each, one public card after the first round, ante 1, bets of 2
// then 4, at most a bet and a raise per round. A pair with the public card wins, otherwise
// the higher card. Small enough (936 information sets) to compute an exact best response,
// so we can measure how exploitable a trained strategy is.
const { Table } = require('./regret');

const rank = (c) => c >> 1;
const BET = [2, 4];

// Legal actions at a point in a round: 'f' fold, 'k' check, 'c' call, 'b' bet or raise.
function actions(acts) {
  const bets = (acts.match(/b/g) || []).length;
  const facing = acts.endsWith('b');
  const out = [];
  if (facing) out.push('f', 'c');
  else out.push('k');
  if (bets < 2) out.push('b');
  return out;
}

function roundOver(acts) {
  return acts === 'kk' || (acts.length >= 2 && acts.endsWith('c'));
}

// Player 0's payoff at showdown.
function showdown(c0, c1, board, pot0) {
  const r0 = rank(c0);
  const r1 = rank(c1);
  const rb = rank(board);
  const s0 = r0 === rb ? 10 + r0 : r0;
  const s1 = r1 === rb ? 10 + r1 : r1;
  return s0 > s1 ? pot0 : s0 < s1 ? -pot0 : 0;
}

// Walks the game for one deal. Calls visit(state) hooks via the solver functions below.
// state: { round, acts, hist, contrib: [a, b], board }
function apply(state, a) {
  const toAct = state.acts.length % 2;
  const contrib = state.contrib.slice();
  if (a === 'c') contrib[toAct] = contrib[1 - toAct];
  if (a === 'b') contrib[toAct] = contrib[1 - toAct] + BET[state.round];
  return { round: state.round, acts: state.acts + a, hist: state.hist + a, contrib, board: state.board, folded: a === 'f' ? toAct : -1 };
}

const key = (card, board, hist) => rank(card) + '|' + (board >= 0 ? rank(board) : '') + '|' + hist;

// One CFR+ iteration over every deal, all chance outcomes enumerated. Players update in
// turn ("alternating updates"), which converges much faster than updating both at once.
function iterate(table, t) {
  for (let up = 0; up < 2; up++) {
    for (let c0 = 0; c0 < 6; c0++)
      for (let c1 = 0; c1 < 6; c1++) {
        if (c0 === c1) continue;
        walk(table, { round: 0, acts: '', hist: '', contrib: [1, 1], board: -1, folded: -1 }, [c0, c1], 1, 1, t, up);
      }
    table.commit();
  }
}

function walk(table, st, cards, p0, p1, t, up) {
  if (st.folded >= 0) return st.folded === 0 ? -st.contrib[0] : st.contrib[1];
  if (roundOver(st.acts)) {
    if (st.round === 1) return showdown(cards[0], cards[1], st.board, st.contrib[0]);
    let total = 0;
    let n = 0;
    for (let b = 0; b < 6; b++) {
      if (b === cards[0] || b === cards[1]) continue;
      total += walk(table, { round: 1, acts: '', hist: st.hist + '/', contrib: st.contrib, board: b, folded: -1 }, cards, p0, p1, t, up);
      n++;
    }
    return total / n;
  }
  const player = st.acts.length % 2;
  const acts = actions(st.acts);
  const node = table.get(key(cards[player], st.board, st.hist), acts.length);
  const s = node.strategy();
  const util = new Float64Array(acts.length);
  let nodeUtil = 0;
  for (let i = 0; i < acts.length; i++) {
    const next = apply(st, acts[i]);
    util[i] = player === 0 ? walk(table, next, cards, p0 * s[i], p1, t, up) : walk(table, next, cards, p0, p1 * s[i], t, up);
    nodeUtil += s[i] * util[i];
  }
  if (player !== up) return nodeUtil;
  const sign = player === 0 ? 1 : -1;
  const my = player === 0 ? p0 : p1;
  const opp = player === 0 ? p1 : p0;
  for (let i = 0; i < acts.length; i++) {
    node.addDelta(i, sign * opp * (util[i] - nodeUtil));
    node.stratSum[i] += t * my * s[i];
  }
  return nodeUtil;
}

function train(iterations, table = new Table()) {
  for (let t = 1; t <= iterations; t++) iterate(table, t);
  return table;
}

// strategyOf(card, board, hist, legalActions) -> probabilities, for any strategy to measure.
function fromTable(table) {
  const avg = new Map();
  for (const [k, s] of table.map) avg.set(k, s.average());
  return (card, board, hist, acts) => avg.get(key(card, board, hist)) || acts.map(() => 1 / acts.length);
}

// Exact best response value for player `br` against `strategyOf`, in chips per game.
// Works on the public tree with a vector over the best responder's possible cards.
function bestResponse(strategyOf, br) {
  function rec(st, oppReach) {
    const val = new Float64Array(6);
    if (st.folded >= 0) {
      // Payoff to br: they win the other's contribution, or lose their own.
      const winner = 1 - st.folded;
      const amt = winner === br ? st.contrib[1 - br] : -st.contrib[br];
      for (let c = 0; c < 6; c++) {
        if (c === st.board) continue;
        for (let o = 0; o < 6; o++) if (o !== c && o !== st.board) val[c] += oppReach[o] * amt;
      }
      return val;
    }
    if (roundOver(st.acts)) {
      if (st.round === 1) {
        for (let c = 0; c < 6; c++) {
          if (c === st.board) continue;
          for (let o = 0; o < 6; o++) {
            if (o === c || o === st.board || !oppReach[o]) continue;
            const v0 = br === 0 ? showdown(c, o, st.board, st.contrib[0]) : -showdown(o, c, st.board, st.contrib[0]);
            val[c] += oppReach[o] * v0;
          }
        }
        return val;
      }
      for (let b = 0; b < 6; b++) {
        const reach = oppReach.slice();
        reach[b] = 0;
        const child = rec({ round: 1, acts: '', hist: st.hist + '/', contrib: st.contrib, board: b, folded: -1 }, reach);
        // Given both private cards, 4 board cards remain, each with probability 1/4.
        for (let c = 0; c < 6; c++) if (c !== b) val[c] += child[c] / 4;
      }
      return val;
    }
    const player = st.acts.length % 2;
    const acts = actions(st.acts);
    if (player === br) {
      val.fill(-Infinity);
      for (const a of acts) {
        const child = rec(apply(st, a), oppReach);
        for (let c = 0; c < 6; c++) if (child[c] > val[c]) val[c] = child[c];
      }
      for (let c = 0; c < 6; c++) if (val[c] === -Infinity) val[c] = 0;
      return val;
    }
    const probs = [];
    for (let o = 0; o < 6; o++) probs.push(o === st.board ? null : strategyOf(o, st.board, st.hist, acts));
    for (let i = 0; i < acts.length; i++) {
      const reach = new Float64Array(6);
      for (let o = 0; o < 6; o++) if (probs[o]) reach[o] = oppReach[o] * probs[o][i];
      const child = rec(apply(st, acts[i]), reach);
      for (let c = 0; c < 6; c++) val[c] += child[c];
    }
    return val;
  }
  const v = rec({ round: 0, acts: '', hist: '', contrib: [1, 1], board: -1, folded: -1 }, new Float64Array(6).fill(1));
  let total = 0;
  for (let c = 0; c < 6; c++) total += v[c];
  return total / 30; // 6 x 5 ordered deals
}

// How much a perfect opponent wins on average against this strategy (0 at equilibrium).
function exploitability(strategyOf) {
  return (bestResponse(strategyOf, 0) + bestResponse(strategyOf, 1)) / 2;
}

module.exports = { train, fromTable, bestResponse, exploitability, actions };
