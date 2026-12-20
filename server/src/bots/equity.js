'use strict';
// The AI player. decide() is the strategy in ./strategy.js (hand charts by position,
// odds against each opponent's likely hands, priced calls and sized bets). equity() is the
// plain odds against random hands, still used by the LLM seat's tests and as a quick tool.
// The benchmark in bench/ measures this file against simple opponents and the old version.
const { fullDeck, cryptoRandom } = require('../cards');
const { score } = require('../fasteval');
const strategy = require('./strategy');
const cfrPlayer = require('./cfrplayer');

function equity(hole, board, opponents, sims = 600, rng = cryptoRandom) {
  const used = new Set([...hole, ...board]);
  const stub = fullDeck().filter((c) => !used.has(c));
  let won = 0;
  for (let s = 0; s < sims; s++) {
    // Partial Fisher-Yates: only shuffle the cards we need.
    const need = opponents * 2 + (5 - board.length);
    const d = stub.slice();
    for (let i = 0; i < need; i++) {
      const j = i + Math.floor(rng() * (d.length - i));
      [d[i], d[j]] = [d[j], d[i]];
    }
    const fullBoard = board.concat(d.slice(opponents * 2, need));
    const mine = score(hole.concat(fullBoard));
    let best = -1;
    let ties = 0;
    for (let o = 0; o < opponents; o++) {
      const theirs = score([d[o * 2], d[o * 2 + 1], ...fullBoard]);
      if (theirs > best) { best = theirs; ties = 0; }
      if (theirs === best) ties++;
    }
    if (mine > best) won += 1;
    else if (mine === best) won += 1 / (ties + 1);
  }
  return won / sims;
}

// spot: see bots/spot.js. Returns { type, amount?, equity? }.
// Heads-up, the trained game-theory (CFR) strategy plays, unless the opponent has shown a
// clear leak (never folds, raises nearly every hand, plays nearly every hand): then the
// rule-based strategy, which adapts to such players, takes over to punish it.
function decide(spot, rng = cryptoRandom) {
  const full = normalize(spot);
  if (full.dealt.length === 2 && !obviousLeak(full)) {
    const d = cfrPlayer.decide(full, rng);
    if (d) return d;
  }
  return strategy.decide(full, rng);
}

function obviousLeak(spot) {
  const o = spot.opponentSeats[0];
  const st = o && o.stats;
  if (!st || st.hands < 30) return false;
  return st.foldVsBet < 0.2 || st.pfr > 0.6 || st.vpip > 0.85;
}

// Older callers (and tests) pass a smaller spot; fill in what the strategy needs.
function normalize(spot) {
  if (spot.actions && spot.dealt) return spot;
  const opponents = Math.max(1, spot.opponents || 1);
  const opponentSeats = Array.from({ length: opponents }, (_, i) => ({ seat: i + 1, stack: spot.stack != null ? spot.stack : 100000, streetBet: 0, allIn: false }));
  return {
    seat: 0,
    dealt: Array.from({ length: opponents + 1 }, (_, i) => i),
    maxSeats: opponents + 1,
    button: 0,
    sbSeat: 0,
    bbSeat: 1,
    actions: [],
    streetBet: Math.max(0, (spot.currentBet || 0) - (spot.toCall || 0)),
    stack: 100000,
    ...spot,
    opponentSeats: spot.opponentSeats || opponentSeats,
  };
}

module.exports = { decide, equity };
