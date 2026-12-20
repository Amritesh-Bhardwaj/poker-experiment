'use strict';
// The heads-up CFR player: plays the strategy trained by server/cfr/hunl-train.js.
//
// The live game allows any bet size, while the trained game only knows half pot, pot and
// all in. So the hand so far is replayed into the trained game, mapping each real bet to
// the nearest trained sizes with randomized "pseudo-harmonic" translation (Ganzfried and
// Sandholm, 2013), which is hard to exploit by betting between the sizes. The chosen
// trained action is then turned back into a real bet of the same fraction of the real pot.
//
// It only plays when its strategy fits: two players dealt in, no-limit, and both stacks
// near the 100 big blinds it was trained with. Otherwise (or on any surprise) it returns
// null and the regular strategy plays.
const G = require('./hunl-abstract');
const { cardId } = require('../fasteval');

let DATA = null;
function data() {
  if (DATA === null) {
    try {
      DATA = require('./cfr-strategy.json');
    } catch {
      DATA = false;
    }
  }
  return DATA;
}

const kindOf = (a) => (a.startsWith('raise') || a.startsWith('bet') ? 'raise' : a.startsWith('call') ? 'call' : a.startsWith('check') ? 'check' : a.startsWith('fold') ? 'fold' : 'post');

// Probability of mapping a bet of pot-fraction x to the smaller neighbour A rather than B.
function pseudoHarmonic(x, A, B) {
  return ((B - x) * (1 + A)) / ((B - A) * (1 + x));
}

// Fraction of the pot (after calling) that raising to `to` adds, in the trained game's terms.
function abstractFraction(s, a) {
  const me = s.toAct;
  const opp = s.contrib[1 - me];
  const pot = s.contrib[0] + s.contrib[1];
  const call = opp - s.contrib[me];
  const to = a === 'a' ? s.stack : G.raiseTo(s, a);
  return (to - opp) / (pot + call);
}

function translateRaise(s, realFraction, realAllIn, rng) {
  const options = G.legal(s).filter((a) => a === 'h' || a === 'p' || a === 'a');
  if (!options.length) return 'c';
  if (realAllIn && options.includes('a')) return 'a';
  const fr = options.map((a) => ({ a, f: abstractFraction(s, a) })).sort((x, y) => x.f - y.f);
  if (realFraction <= fr[0].f) return fr[0].a;
  if (realFraction >= fr[fr.length - 1].f) return fr[fr.length - 1].a;
  for (let i = 0; i < fr.length - 1; i++) {
    const A = fr[i].f;
    const B = fr[i + 1].f;
    if (realFraction >= A && realFraction <= B) return rng() < pseudoHarmonic(realFraction, A, B) ? fr[i].a : fr[i + 1].a;
  }
  return fr[fr.length - 1].a;
}

// Replays the hand into the trained game. Returns { s, real } or null if it doesn't fit.
function replay(spot, rng) {
  const bb = spot.bigBlind;
  const hero = spot.seat;
  const villain = spot.dealt.find((x) => x !== hero);
  const idx = (seat) => (seat === spot.sbSeat ? 0 : 1);
  if (spot.sbSeat !== spot.button) return null; // heads-up: the button posts the small blind
  // Chips each player has put in, in total and this street.
  const total = { [hero]: 0, [villain]: 0 };
  let streetBet = { [hero]: 0, [villain]: 0 };
  let street = 'preflop';
  const villainSpot = spot.opponentSeats.find((o) => o.seat === villain);
  if (!villainSpot) return null;
  let realActions = [];
  for (const e of spot.actions) {
    if (e.street !== street) {
      street = e.street;
      streetBet = { [hero]: 0, [villain]: 0 };
    }
    const k = kindOf(e.action);
    let added = 0;
    if (k === 'post' || k === 'call') added = e.amount;
    else if (k === 'raise') added = e.amount - streetBet[e.seat];
    total[e.seat] += added;
    streetBet[e.seat] += added;
    if (k !== 'post') realActions.push({ seat: e.seat, kind: k, to: e.amount, total: total[e.seat], street: e.street, streetBetBefore: streetBet[e.seat] - added, oppStreetBet: streetBet[e.seat === hero ? villain : hero], oppTotal: total[e.seat === hero ? villain : hero] - 0, added });
  }
  // Starting stacks, in big blinds.
  const heroStart = (spot.stack + total[hero]) / bb;
  const villainStart = (villainSpot.stack + total[villain]) / bb;
  const eff = Math.min(heroStart, villainStart);
  const D = data();
  if (eff < 0.7 * D.stack || eff > 1.4 * D.stack) return null;

  let s = G.initial(D.stack);
  // Re-run the real actions, tracking the real pot to measure each raise as a pot fraction.
  const realTotal = { [hero]: 0, [villain]: 0 };
  const realStreet = { [hero]: 0, [villain]: 0 };
  realTotal[spot.sbSeat] = 0.5 * bb;
  realTotal[spot.bbSeat] = 1 * bb;
  realStreet[spot.sbSeat] = 0.5 * bb;
  realStreet[spot.bbSeat] = 1 * bb;
  let curStreet = 'preflop';
  for (const ra of realActions) {
    if (s.done) return null;
    if (ra.street !== curStreet) {
      curStreet = ra.street;
      realStreet[hero] = 0;
      realStreet[villain] = 0;
      if (s.street !== ['preflop', 'flop', 'turn', 'river'].indexOf(curStreet)) return null;
    }
    if (idx(ra.seat) !== s.toAct) return null;
    const other = ra.seat === hero ? villain : hero;
    let a;
    if (ra.kind === 'fold') a = 'f';
    else if (ra.kind === 'check' || ra.kind === 'call') a = 'c';
    else {
      const pot = realTotal[hero] + realTotal[villain];
      const call = realStreet[other] - realStreet[ra.seat];
      const raiseBy = ra.to - realStreet[other];
      const fraction = raiseBy / (pot + call);
      const start = ra.seat === hero ? heroStart : villainStart;
      const allIn = ra.total / bb >= Math.min(start, eff) - 1e-6;
      a = translateRaise(s, fraction, allIn, rng);
    }
    if (!G.legal(s).includes(a)) {
      if (a === 'f' || a === 'c') return null;
      a = G.legal(s).includes('a') ? 'a' : 'c';
    }
    // Keep the real chip counts in step.
    if (ra.kind === 'call') {
      realTotal[ra.seat] += ra.added;
      realStreet[ra.seat] += ra.added;
    } else if (ra.kind === 'raise') {
      realTotal[ra.seat] += ra.added;
      realStreet[ra.seat] = ra.to;
    }
    s = G.step(s, a);
  }
  if (s.done || s.toAct !== idx(hero)) return null;
  if (s.street !== ['preflop', 'flop', 'turn', 'river'].indexOf(spot.street)) return null;
  return { s };
}

function decide(spot, rng) {
  const D = data();
  if (!D || spot.structure !== 'nl' || !spot.dealt || spot.dealt.length !== 2) return null;
  const r = replay(spot, rng);
  if (!r) return null;
  const { s } = r;
  const hole = spot.hole.map(cardId);
  const acts = G.legal(s);
  const row = D.strategy[s.hist];
  if (!row) return null;
  let index;
  if (s.street === 0) index = G.CLASS_INDEX[G.preflopClass(hole[0], hole[1])];
  else index = G.bucketOf(G.strength(D.metric || 'ehs', hole, spot.board.map(cardId), rng, 300), D.edges[s.street]);
  const probs = G.decodeBlock(row, index, acts.length);
  if (!probs) return null;
  let total = 0;
  for (const p of probs) total += p;
  if (total <= 0) return null;
  let x = rng() * total;
  let i = 0;
  for (; i < acts.length - 1; i++) {
    x -= probs[i];
    if (x <= 0) break;
  }
  const a = acts[i];
  const { legal, pot, toCall, currentBet } = spot;
  if (a === 'f') return legal.canCheck ? { type: 'check', source: 'cfr' } : { type: 'fold', source: 'cfr' };
  if (a === 'c') return legal.canCheck ? { type: 'check', source: 'cfr' } : { type: 'call', source: 'cfr' };
  if (!legal.canRaise) return { type: legal.canCheck ? 'check' : 'call', source: 'cfr' };
  if (a === 'a') return { type: 'raise', amount: legal.maxRaiseTo, source: 'cfr' };
  const frac = a === 'h' ? 0.5 : 1;
  const unit = Math.max(1, Math.round(spot.bigBlind / 2));
  let to = Math.round((currentBet + frac * (pot + toCall)) / unit) * unit;
  // A trained raise that is mostly the stack is played as all in, as in training.
  if (to - (spot.streetBet || 0) >= 0.6 * (spot.stack + (spot.streetBet || 0))) to = legal.maxRaiseTo;
  return { type: 'raise', amount: Math.min(legal.maxRaiseTo, Math.max(legal.minRaiseTo, to)), source: 'cfr' };
}

module.exports = { decide, replay, pseudoHarmonic, translateRaise };
