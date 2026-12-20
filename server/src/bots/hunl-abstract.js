'use strict';
// The simplified heads-up no-limit game that the CFR player is trained on, shared by the
// trainer (server/cfr) and the live player (bots/cfrplayer.js).
//
// Betting: amounts in big blinds, 100 big blind stacks. At each turn a player may fold
// (when facing a bet), check or call, raise half the pot, raise the pot, or move all in, with
// at most three raises a street. Raises are "pot-sized" in the usual sense: call first, then
// add that fraction of the pot.
//
// Cards: before the flop the 169 starting-hand classes (suits only matter for suited or not).
// After the flop each hand is put in one of a few buckets by its expected strength against
// a random hand (EHS), with bucket edges chosen so each bucket is equally common.
const { scoreIds } = require('../fasteval');

const STACK = 100;
const ACTIONS = ['f', 'c', 'h', 'p', 'a']; // fold, check/call, half pot, pot, all in
const FRACTION = { h: 0.5, p: 1 };
const MAX_RAISES = 3;

function initial(stack = STACK) {
  // Player 0 is the button and small blind; player 1 the big blind.
  return { street: 0, contrib: [0.5, 1], stack, toAct: 0, hist: '', streetHist: '', raises: 0, lastRaise: 1, done: false, folded: -1, allIn: false };
}

function toCall(s) {
  return s.contrib[1 - s.toAct] - s.contrib[s.toAct];
}

// Total contribution a raise of this kind would make, or null if it isn't a distinct legal raise.
function raiseTo(s, a) {
  const me = s.toAct;
  const opp = s.contrib[1 - me];
  const max = s.stack;
  if (a === 'a') return max;
  const pot = s.contrib[0] + s.contrib[1];
  const call = opp - s.contrib[me];
  let to = opp + FRACTION[a] * (pot + call);
  to = Math.max(to, opp + s.lastRaise); // minimum raise
  return to;
}

function legal(s) {
  const out = [];
  const tc = toCall(s);
  if (tc > 0) out.push('f');
  out.push('c');
  const opp = s.contrib[1 - s.toAct];
  // No raising when someone is all in, at the cap, or when only a call is possible.
  if (!s.allIn && s.raises < MAX_RAISES && opp < s.stack) {
    let lastTo = -1;
    for (const a of ['h', 'p']) {
      const to = raiseTo(s, a);
      // A raise that commits more than about half the remaining stack is played as all in.
      if (to >= s.stack * 0.6 + s.contrib[s.toAct] * 0.4) continue;
      if (to <= lastTo + 1e-9) continue;
      out.push(a);
      lastTo = to;
    }
    out.push('a');
  }
  return out;
}

// Applies an action and returns the new state. Streets close on a call (other than the
// small blind's preflop limp) or on the second check.
function step(s, a) {
  const n = { ...s, contrib: s.contrib.slice() };
  const me = s.toAct;
  const tc = toCall(s);
  n.hist = s.hist + a;
  n.streetHist = s.streetHist + a;
  if (a === 'f') {
    n.done = true;
    n.folded = me;
    return n;
  }
  if (a === 'c') {
    n.contrib[me] = s.contrib[1 - me];
    const limp = s.street === 0 && s.streetHist === '' && tc > 0;
    const closes = (tc > 0 && !limp) || (tc === 0 && s.streetHist.length >= 1);
    if (!closes) {
      n.toAct = 1 - me;
      return n;
    }
    if (n.allIn || s.street === 3) {
      n.done = true;
      return n;
    }
    // Next street: the big blind acts first after the flop.
    n.street = s.street + 1;
    n.hist += '/';
    n.streetHist = '';
    n.raises = 0;
    n.lastRaise = 1;
    n.toAct = 1;
    return n;
  }
  const to = raiseTo(s, a);
  n.lastRaise = Math.max(1, to - s.contrib[1 - me]);
  n.contrib[me] = to;
  n.raises = s.raises + 1;
  if (to >= s.stack) n.allIn = true;
  n.toAct = 1 - me;
  return n;
}

// ---------- cards ----------

const RANKS = '23456789TJQKA';

// The 169 starting-hand classes in a fixed order (pairs, suited, offsuit by rank).
const CLASSES = [];
for (let i = 12; i >= 0; i--)
  for (let j = 12; j >= 0; j--) {
    if (i === j) CLASSES.push(RANKS[i] + RANKS[j]);
    else if (i > j) CLASSES.push(RANKS[i] + RANKS[j] + 's');
    else CLASSES.push(RANKS[j] + RANKS[i] + 'o');
  }
const CLASS_INDEX = Object.fromEntries(CLASSES.map((c, i) => [c, i]));

// Strategy file format (version 2): for each betting history, one string holding every
// card class's action probabilities, one character per action (0..61 in base 62 digits,
// summing to about 61); "." marks a class the training never reached.
const DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const QUANT = 61;

function stateFromHist(hist, stack = STACK) {
  let s = initial(stack);
  for (const ch of hist) {
    if (ch === '/') continue;
    s = step(s, ch);
  }
  return s;
}

function encodeProbs(probs) {
  let sum = 0;
  for (const p of probs) sum += p;
  return probs.map((p) => DIGITS[Math.round((QUANT * p) / sum)]).join('');
}

function decodeBlock(str, index, n) {
  const block = str.substr(index * n, n);
  if (!block || block[0] === '.') return null;
  return Array.from(block, (ch) => DIGITS.indexOf(ch));
}

function preflopClass(a, b) {
  let ra = a >> 2;
  let rb = b >> 2;
  if (rb > ra) [ra, rb] = [rb, ra];
  if (ra === rb) return RANKS[ra] + RANKS[rb];
  return RANKS[ra] + RANKS[rb] + ((a & 3) === (b & 3) ? 's' : 'o');
}

// Expected hand strength: share of pots won against one random hand, over random runouts.
function ehs(hole, board, samples, rng) {
  const used = new Uint8Array(52);
  used[hole[0]] = 1;
  used[hole[1]] = 1;
  for (const c of board) used[c] = 1;
  const stub = [];
  for (let id = 0; id < 52; id++) if (!used[id]) stub.push(id);
  const need = 2 + (5 - board.length);
  const buf = new Array(7);
  for (let i = 0; i < board.length; i++) buf[2 + i] = board[i];
  let won = 0;
  const d = stub.slice();
  for (let s = 0; s < samples; s++) {
    for (let i = 0; i < need; i++) {
      const j = i + Math.floor(rng() * (d.length - i));
      const t = d[i];
      d[i] = d[j];
      d[j] = t;
    }
    for (let k = 0; k < 5 - board.length; k++) buf[2 + board.length + k] = d[2 + k];
    buf[0] = hole[0];
    buf[1] = hole[1];
    const mine = scoreIds(buf, 7);
    buf[0] = d[0];
    buf[1] = d[1];
    const theirs = scoreIds(buf, 7);
    won += mine > theirs ? 1 : mine === theirs ? 0.5 : 0;
  }
  return won / samples;
}

// Expected squared hand strength over the runouts (Johanson et al., 2013): like EHS, but a
// draw that either hits big or misses scores higher than a steady medium hand with the same
// average, which is how they should be played. Equal to EHS squared on the river.
function ehs2(hole, board, runouts, opps, rng) {
  if (board.length === 5) {
    const hs = ehs(hole, board, runouts * opps, rng);
    return hs * hs;
  }
  const used = new Uint8Array(52);
  used[hole[0]] = 1;
  used[hole[1]] = 1;
  for (const c of board) used[c] = 1;
  const stub = [];
  for (let id = 0; id < 52; id++) if (!used[id]) stub.push(id);
  const add = 5 - board.length;
  const buf = new Array(7);
  for (let i = 0; i < board.length; i++) buf[2 + i] = board[i];
  const d = stub.slice();
  let total = 0;
  for (let r = 0; r < runouts; r++) {
    // Deal the rest of the board, then sample opponent hands from what is left.
    for (let i = 0; i < add; i++) {
      const j = i + Math.floor(rng() * (d.length - i));
      const t = d[i];
      d[i] = d[j];
      d[j] = t;
    }
    for (let k = 0; k < add; k++) buf[2 + board.length + k] = d[k];
    buf[0] = hole[0];
    buf[1] = hole[1];
    const mine = scoreIds(buf, 7);
    let won = 0;
    for (let o = 0; o < opps; o++) {
      const i1 = add + Math.floor(rng() * (d.length - add));
      let i2 = add + Math.floor(rng() * (d.length - add - 1));
      if (i2 >= i1) i2++;
      buf[0] = d[i1];
      buf[1] = d[i2];
      const theirs = scoreIds(buf, 7);
      won += mine > theirs ? 1 : mine === theirs ? 0.5 : 0;
    }
    const hs = won / opps;
    total += hs * hs;
  }
  return total / runouts;
}

// The bucketing metric a strategy file was trained with.
function strength(metric, hole, board, rng, budget = 300) {
  if (metric === 'ehs2') return ehs2(hole, board, Math.round(budget / 10), 10, rng);
  return ehs(hole, board, budget, rng);
}

function bucketOf(value, edges) {
  let b = 0;
  while (b < edges.length && value > edges[b]) b++;
  return b;
}

function infoKey(street, cardKey, hist) {
  return street + ':' + cardKey + ':' + hist;
}

module.exports = { STACK, ACTIONS, MAX_RAISES, CLASSES, CLASS_INDEX, initial, legal, step, toCall, raiseTo, preflopClass, ehs, ehs2, strength, bucketOf, infoKey, stateFromHist, encodeProbs, decodeBlock };
