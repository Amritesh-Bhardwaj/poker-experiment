'use strict';
// The AI player's strategy (v2, December 2026).
//
// What it does differently from v1, which compared its odds against random hands:
// - Preflop it plays from a hand chart that widens with position (fewer players left to
//   act means more hands), raises instead of limping, and 3-bets strong hands.
// - It works out each opponent's likely hands from what they did: a player who 3-bet
//   preflop and raised the flop is not holding a random hand. Its odds are measured
//   against those ranges, not against any two cards.
// - Calls are priced properly: odds against the range, adjusted for position, versus
//   the price of the call, with a little extra for draws when stacks are deep.
// - Bets are sized for value (bigger with stronger hands and on the river), with some
//   semi-bluffs, continuation bets and river bluffs so it is not trivially readable.
// - Short stacks switch to push-or-fold.
//
// Everything runs on a fast integer hand scorer, so a decision costs a few milliseconds of
// CPU, which fits Cloudflare Workers' free plan.
const { cryptoRandom } = require('../cards');
const { scoreIds, cardId } = require('../fasteval');
const { PREFLOP_PCT } = require('./preflop-table');
const { analyze, connect, boardInfo } = require('./features');
const { PRIOR } = require('./stats');

const clamp01 = (x) => Math.max(0, Math.min(1, x));

const RANKS = '23456789TJQKA';

// Preflop strength for any two card ids, looked up in O(1).
const PCT = new Float32Array(52 * 52);
for (let a = 0; a < 52; a++)
  for (let b = 0; b < 52; b++) {
    if (a === b) continue;
    let ra = a >> 2;
    let rb = b >> 2;
    const suited = (a & 3) === (b & 3);
    if (rb > ra) [ra, rb] = [rb, ra];
    const cls = ra === rb ? RANKS[ra] + RANKS[rb] : RANKS[ra] + RANKS[rb] + (suited ? 's' : 'o');
    PCT[a * 52 + b] = PREFLOP_PCT[cls];
  }

// ---------- positions ----------

// Dealt seats in preflop acting order: left of the big blind first, big blind last.
function preflopOrder(spot) {
  const n = spot.maxSeats;
  const dealt = new Set(spot.dealt);
  const out = [];
  for (let k = 1; k <= n; k++) {
    const s = (spot.bbSeat + k) % n;
    if (dealt.has(s)) out.push(s);
  }
  return out;
}

// Dealt seats in postflop acting order: left of the button first, button last.
function postflopOrder(spot) {
  const n = spot.maxSeats;
  const dealt = new Set(spot.dealt);
  const out = [];
  for (let k = 1; k <= n; k++) {
    const s = (spot.button + k) % n;
    if (dealt.has(s)) out.push(s);
  }
  return out;
}

// Share of hands a player opens with, by how many players are still to act behind them.
function openRange(behind, dealtCount) {
  if (dealtCount === 2) return 0.8; // heads-up button
  if (behind <= 1) return 0.5; // small blind against the big blind
  if (behind === 2) return 0.45; // button
  if (behind === 3) return 0.3; // cutoff
  if (behind === 4) return 0.22;
  if (behind === 5) return 0.17;
  return 0.13;
}

// ---------- reading the action ----------

function kindOf(action) {
  if (action.startsWith('raise')) return 'raise';
  if (action.startsWith('bet')) return 'bet';
  if (action.startsWith('call')) return 'call';
  if (action.startsWith('check')) return 'check';
  if (action.startsWith('fold')) return 'fold';
  return 'post';
}

const STREET_LEN = { flop: 3, turn: 4, river: 5 };

// For each live opponent: the share of starting hands they are likely to hold, and how
// their postflop actions should filter those hands.
function readOpponents(spot) {
  const order = preflopOrder(spot);
  const dealtCount = order.length;
  const models = new Map();
  for (const o of spot.opponentSeats) {
    const st = o.stats || PRIOR;
    models.set(o.seat, {
      seat: o.seat,
      range: 1,
      streets: [],
      stats: st,
      // How indiscriminately this player raises (0 = only good hands, 1 = anything)...
      raiseLoose: Math.max(clamp01((st.pfr - 0.25) / 0.55), clamp01((st.raiseShownPct - 0.15) / 0.35)),
      // ...and calls before the flop.
      callLoose: Math.max(clamp01((st.vpip - 0.4) / 0.5), clamp01((st.callShownPct - 0.35) / 0.3)),
      // After the flop: bets and raises with anything, calls with anything.
      aggLoose: Math.max(clamp01((st.agg - 0.45) / 0.45), clamp01((st.bluffShown - 0.3) / 0.45)),
      stickyLoose: Math.max(clamp01((st.callVsBet - 0.55) / 0.4), clamp01((st.weakCallShown - 0.3) / 0.45)),
    });
  }
  const widen = (r, loose) => 1 - (1 - r) * (1 - loose);

  let raises = 0;
  let lastRaiser = -1;
  for (const a of spot.actions) {
    if (a.street !== 'preflop') continue;
    const k = kindOf(a.action);
    const m = models.get(a.seat);
    if (k === 'raise' || k === 'bet') {
      if (m) {
        const behind = order.length - 1 - order.indexOf(a.seat);
        let r = raises === 0 ? Math.max(openRange(behind, dealtCount), m.stats.pfr) : raises === 1 ? 0.07 : 0.03;
        r = widen(r, m.raiseLoose);
        m.range = Math.min(m.range, r);
        m.raisedPre = true;
      }
      raises++;
      lastRaiser = a.seat;
    } else if (k === 'call' && m) {
      let r;
      if (raises === 0) r = a.seat === spot.sbSeat ? 0.7 : 0.5; // limp
      else if (raises === 1) r = a.seat === spot.bbSeat ? 0.5 : 0.3;
      else r = 0.1;
      m.range = Math.min(m.range, widen(r, m.callLoose));
    }
  }

  // Postflop: the strongest thing each opponent did on each street.
  const rank = { check: 0, call: 1, bet: 2, raise: 3 };
  for (const a of spot.actions) {
    const len = STREET_LEN[a.street];
    if (!len) continue;
    const m = models.get(a.seat);
    if (!m) continue;
    let k = kindOf(a.action);
    if (!(k in rank)) continue;
    let st = m.streets.find((x) => x.len === len);
    if (!st) {
      st = { len, kind: k };
      m.streets.push(st);
    } else if (rank[k] > rank[st.kind]) st.kind = k;
  }
  for (const m of models.values()) {
    for (const st of m.streets) {
      const loose = st.kind === 'bet' || st.kind === 'raise' ? m.aggLoose : st.kind === 'call' ? m.stickyLoose : 0;
      st.accept = ACCEPT[st.kind].map((p) => p + (1 - p) * loose);
    }
  }
  return { models: [...models.values()], lastRaiser, raises };
}

// Chance an opponent keeps playing this way with a hand of each connect level.
const ACCEPT = {
  check: [1, 1, 1, 0.6],
  call: [0.25, 0.7, 1, 1],
  bet: [0.3, 0.55, 1, 1],
  raise: [0.1, 0.2, 0.5, 1],
};

// ---------- equity against ranges ----------

// Monte Carlo share of the pot won against each opponent's likely hands.
function equityVsRanges(hole, board, models, sims, rng) {
  const holeIds = hole.map(cardId);
  const boardIds = board.map(cardId);
  const used = new Uint8Array(52);
  for (const id of holeIds) used[id] = 1;
  for (const id of boardIds) used[id] = 1;
  const stub = [];
  for (let id = 0; id < 52; id++) if (!used[id]) stub.push(id);
  const filters = models.map((m) => m.streets.map((st) => ({ bi: boardInfo(boardIds, st.len), accept: st.accept || ACCEPT[st.kind] })));

  const opp = models.length;
  const need = 5 - boardIds.length;
  const buf = new Array(7);
  const taken = new Uint8Array(52);
  const oppHands = new Array(opp * 2);
  let won = 0;

  for (let s = 0; s < sims; s++) {
    taken.fill(0);
    // Opponent hands, drawn from their ranges by rejection sampling.
    for (let o = 0; o < opp; o++) {
      const range = models[o].range;
      const fl = filters[o];
      let a = -1;
      let b = -1;
      for (let tries = 0; tries < 80; tries++) {
        const i = Math.floor(rng() * stub.length);
        let j = Math.floor(rng() * (stub.length - 1));
        if (j >= i) j++;
        a = stub[i];
        b = stub[j];
        if (taken[a] || taken[b]) continue;
        const p = PCT[a * 52 + b];
        // Soft edge: hands just outside the range still turn up sometimes.
        if (p > range && (p > range * 1.5 || rng() > 0.25)) continue;
        let keep = 1;
        for (const f of fl) keep *= f.accept[connect(a, b, f.bi)];
        if (keep < 1 && rng() > keep) continue;
        break;
      }
      if (taken[a] || taken[b]) {
        // Out of tries with a clash: take any two free cards.
        for (const id of stub) if (!taken[id] && id !== a) { a = id; break; }
        for (const id of stub) if (!taken[id] && id !== a) { b = id; break; }
      }
      taken[a] = 1;
      taken[b] = 1;
      oppHands[o * 2] = a;
      oppHands[o * 2 + 1] = b;
    }
    // Rest of the board.
    let k = 0;
    for (let tries = 0; k < need && tries < 400; tries++) {
      const c = stub[Math.floor(rng() * stub.length)];
      if (taken[c]) continue;
      taken[c] = 1;
      buf[2 + boardIds.length + k] = c;
      k++;
    }
    for (let i = 0; i < boardIds.length; i++) buf[2 + i] = boardIds[i];
    buf[0] = holeIds[0];
    buf[1] = holeIds[1];
    const mine = scoreIds(buf, 7);
    let best = -1;
    let ties = 0;
    for (let o = 0; o < opp; o++) {
      buf[0] = oppHands[o * 2];
      buf[1] = oppHands[o * 2 + 1];
      const sc = scoreIds(buf, 7);
      if (sc > best) { best = sc; ties = 0; }
      if (sc === best) ties++;
    }
    if (mine > best) won += 1;
    else if (mine === best) won += 1 / (ties + 1);
  }
  return won / sims;
}

// ---------- decision ----------

// Every tunable number in the strategy, in one place. The values are the result of
// bench/tune.js (47 rounds of cross-entropy search, December 2026); the comments describe
// what each one does. The live game uses these.
const DEFAULTS = {
  openMul: 1.307, // multiplier on the opening ranges
  bbRaise: 0.109, // big blind raises this share of hands after limps
  threeBetMul: 0.171, // value 3-bet range as a share of the raiser's range
  threeBetMin: 0.035,
  lightThreeIP: 0.249, // chance of a light 3-bet just outside the value range, in position
  lightThreeOOP: 0.073,
  realizeBB: 0.919, // share of its odds a hand realizes when calling a raise preflop
  realizeIP: 0.919,
  realizeOOP: 0.774,
  cheapFrac: 0.131, // largest preflop call, as a share of the stack
  valueThr: 0.54, // odds needed to bet for value heads-up
  valueMulti: 0.038, // extra odds needed per extra opponent
  betSmall: 0.618, // value bet sizes (share of the pot) before the river
  betBig: 0.978,
  riverSmall: 0.481,
  riverBig: 1.173,
  semiBluff: 0.295, // chance of betting a strong draw
  cbetFreq: 0.381,
  cbetSize: 0.328,
  bluffBase: 0.415, // river bluff chance against a typical opponent
  raiseThr: 0.79, // odds needed to raise a bet before the river
  riverRaiseThr: 0.814,
  raiseSize: 0.851,
  postRealizeIP: 0.912, // share of odds realized when calling a bet after the flop
  postRealizeOOP: 0.668,
  implied: 0.057, // extra odds credited to strong draws with deep stacks
};

function decide(spot, rng = cryptoRandom, P = DEFAULTS) {
  const { hole, board, legal, bigBlind: bb, pot, toCall, currentBet, street } = spot;
  const read = readOpponents(spot);
  const live = read.models;
  const n = Math.max(1, live.length);
  const myTotal = spot.stack + (spot.streetBet || 0);
  const oppMax = Math.max(0, ...spot.opponentSeats.map((o) => o.stack + o.streetBet));
  const effChips = Math.min(myTotal, oppMax || myTotal); // what can still be won or lost this street onward
  const effBB = effChips / bb;
  const potOdds = toCall > 0 ? toCall / (pot + toCall) : 0;
  const unit = Math.max(1, Math.round(bb / 2));
  const clampTo = (to) => Math.min(legal.maxRaiseTo, Math.max(legal.minRaiseTo, Math.round(to / unit) * unit));
  const raiseTo = (to) => ({ type: 'raise', amount: clampTo(to) });
  const potRaise = (frac) => raiseTo(currentBet + (pot + toCall) * frac);
  const jam = () => ({ type: 'raise', amount: legal.maxRaiseTo });
  const call = () => ({ type: 'call' });
  const fold = () => (legal.canCheck ? { type: 'check' } : { type: 'fold' });
  const check = () => ({ type: 'check' });
  // Fewer samples with more opponents keeps every decision within a few ms of CPU.
  const sims = n === 1 ? 700 : n === 2 ? 450 : Math.max(100, Math.round(900 / n));
  const eqVs = (models) => (models.length ? equityVsRanges(hole, board, models, sims, rng) : 1);

  // A raise that would put in most of the stack might as well be all-in.
  const sizeOrJam = (action) => {
    if (action.type !== 'raise' || !legal.canRaise) return action;
    const added = action.amount - (spot.streetBet || 0);
    if (added >= 0.45 * spot.stack && legal.structure !== 'fl') return jam();
    return action;
  };

  const out = (action, eq) => {
    if (action.type === 'raise' && !legal.canRaise) action = legal.canCheck ? check() : call();
    if (action.type === 'call' && legal.canCheck) action = check();
    if (action.type === 'check' && !legal.canCheck) action = { type: 'fold' };
    return eq === undefined ? action : { ...action, equity: eq };
  };

  // ----- preflop -----
  if (board.length === 0) {
    const pct = PCT[cardId(hole[0]) * 52 + cardId(hole[1])];
    const order = preflopOrder(spot);
    const behind = order.length - 1 - order.indexOf(spot.seat);
    const pos = postflopOrder(spot);
    const liveSeats = new Set([spot.seat, ...live.map((m) => m.seat)]);
    const livePost = pos.filter((s) => liveSeats.has(s));
    const inPosition = livePost[livePost.length - 1] === spot.seat;
    const raises = read.raises;
    const limpers = spot.actions.filter((a) => a.street === 'preflop' && kindOf(a.action) === 'call').length;
    const jitter = 0.9 + 0.2 * rng();

    // Short stacks: all in or fold.
    if (effBB <= 12 && legal.structure !== 'fl') {
      if (raises === 0) {
        const thr = order.length === 2 ? 0.6 : Math.min(0.5, openRange(behind, order.length) + 0.08);
        if (pct <= thr * jitter) return out(jam(), pct);
        return out(fold(), pct);
      }
      const raisers = live.filter((m) => m.raisedPre);
      const eq = eqVs(raisers.length ? raisers : live);
      return out(eq >= potOdds + 0.02 ? (pct <= 0.08 ? jam() : call()) : fold(), eq);
    }

    if (raises === 0) {
      if (legal.canCheck) {
        // Big blind after limps or a completed small blind: raise good hands, else check.
        if (pct <= P.bbRaise * jitter) return out(raiseTo(bb * (3 + limpers)), pct);
        return out(check(), pct);
      }
      const thr = Math.max(0.05, openRange(behind, order.length) * P.openMul - 0.04 * limpers);
      if (pct <= thr * jitter) {
        const size = order.length === 2 ? 2.5 : spot.seat === spot.sbSeat ? 3 : 2.5;
        return out(raiseTo(bb * (size + limpers)), pct);
      }
      // Limp behind with hands that like a cheap multiway flop.
      if (limpers > 0 && pct <= thr + 0.15 && toCall <= bb) return out(call(), pct);
      return out(fold(), pct);
    }

    const raisers = live.filter((m) => m.raisedPre);
    const villainRange = raisers.length ? Math.min(...raisers.map((m) => m.range)) : 0.3;

    // Facing an all-in: there is nothing left to play for after the call, so it is pure
    // odds. Call when the odds against the shover's likely hands beat the price.
    if (toCall >= spot.stack) {
      if (pct > 0.85 && villainRange < 0.5) return out(fold(), pct);
      const eq = eqVs(raisers.length ? raisers : live);
      return out(eq >= potOdds + 0.01 ? call() : fold(), eq);
    }
    if (raises === 1) {
      const valueThr = Math.max(P.threeBetMin, villainRange * P.threeBetMul);
      if (pct <= valueThr) return out(sizeOrJam(raiseTo(currentBet * (inPosition ? 3 : 3.6))), pct);
      // A few light 3-bets with hands just outside the value range, mostly in position.
      if (pct > valueThr && pct <= valueThr + 0.07 && rng() < (inPosition ? P.lightThreeIP : P.lightThreeOOP)) {
        return out(raiseTo(currentBet * (inPosition ? 3 : 3.6)), pct);
      }
      if (pct > 0.55 && villainRange < 0.5) return out(fold(), pct);
      const eq = eqVs(raisers.length ? raisers : live);
      const realize = spot.seat === spot.bbSeat ? P.realizeBB : inPosition ? P.realizeIP : P.realizeOOP;
      const cheapEnough = toCall <= P.cheapFrac * myTotal;
      if (cheapEnough && eq * realize >= potOdds) return out(call(), eq);
      return out(fold(), eq);
    }

    // Facing a 3-bet or more.
    if (pct <= Math.max(raises === 2 ? 0.03 : 0.0136, villainRange * 0.3)) {
      return out(effBB <= 45 ? jam() : sizeOrJam(raiseTo(currentBet * 2.4)), pct);
    }
    if (pct > Math.max(0.15, villainRange * 0.8)) return out(fold(), pct);
    const eq = eqVs(raisers.length ? raisers : live);
    const realize = inPosition ? 0.9 : 0.75;
    if (eq * realize >= potOdds && toCall <= 0.3 * myTotal) return out(call(), eq);
    return out(fold(), eq);
  }

  // ----- after the flop -----
  const eq = eqVs(live);
  const info = analyze(hole, board);
  const pos = postflopOrder(spot);
  const liveSeats = new Set([spot.seat, ...live.map((m) => m.seat)]);
  const livePost = pos.filter((s) => liveSeats.has(s));
  const inPosition = livePost[livePost.length - 1] === spot.seat;
  const strongDraw = info.flushDraw || info.straightDraw === 'open';
  const comboDraw = info.flushDraw && info.straightDraw;
  const iRaisedPreflop = read.lastRaiser === spot.seat;
  const river = street === 'river';
  // How readily the opponents fold to a bet: bluff the folders, value-bet the callers.
  const foldy = Math.min(...live.map((m) => m.stats.foldVsBet));
  const station = foldy < 0.25;
  const valueThr = P.valueThr + P.valueMulti * (n - 1) - (station ? 0.07 : 0);
  const sizeUp = station ? 0.15 : 0;
  const bluffRate = station ? 0 : foldy > 0.55 ? P.bluffBase + 0.2 : P.bluffBase;

  if (toCall === 0) {
    if (eq >= valueThr) {
      if (eq >= 0.9 && street === 'flop' && n === 1 && rng() < 0.15) return out(check(), eq); // slow-play the nuts now and then
      const frac = (river ? (eq >= 0.82 ? P.riverBig : P.riverSmall) : eq >= 0.8 ? P.betBig : P.betSmall) + sizeUp;
      return out(sizeOrJam(potRaise(frac)), eq);
    }
    if (!river && strongDraw && n <= 2 && rng() < (comboDraw ? Math.min(1, P.semiBluff + 0.3) : P.semiBluff)) return out(sizeOrJam(potRaise(P.betSmall)), eq);
    if (street === 'flop' && iRaisedPreflop && n === 1 && (eq >= 0.35 || rng() < bluffRate * 1.4) && rng() < P.cbetFreq) return out(potRaise(P.cbetSize), eq);
    if (river && n === 1 && eq < 0.15) {
      const iBetTurn = spot.actions.some((a) => a.street === 'turn' && a.seat === spot.seat && (kindOf(a.action) === 'bet' || kindOf(a.action) === 'raise'));
      if ((iBetTurn || inPosition) && rng() < bluffRate) return out(potRaise(0.7), eq);
    }
    return out(check(), eq);
  }

  // Facing a bet.
  const allInCall = toCall >= spot.stack;
  const realize = river || allInCall ? 1 : inPosition ? P.postRealizeIP : P.postRealizeOOP;
  const implied = !river && strongDraw && effChips > 5 * toCall ? P.implied : 0;
  const raiseThr = (river ? P.riverRaiseThr : P.raiseThr) + 0.05 * (n - 1) - (station ? 0.08 : 0);
  if (eq >= raiseThr && legal.canRaise) return out(sizeOrJam(potRaise(P.raiseSize)), eq);
  if (street === 'flop' && n === 1 && legal.canRaise && (comboDraw || (info.flushDraw && eq > 0.4)) && rng() < 0.3) {
    return out(sizeOrJam(potRaise(P.raiseSize)), eq);
  }
  if (eq * realize + implied >= potOdds) return out(call(), eq);
  return out(fold(), eq);
}

module.exports = { decide, DEFAULTS, equityVsRanges, readOpponents, connect, boardInfo, openRange, PCT };
