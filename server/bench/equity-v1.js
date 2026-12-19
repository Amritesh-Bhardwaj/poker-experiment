'use strict';
// FROZEN COPY of the AI player as it was before the strategy rewrite (Dec 2026), kept so
// the benchmark can show before and after. Do not improve it.
// Equity bot: Monte Carlo win probability against random opponent hands, compared with
// pot odds. It is fast, free and beatable, which is the point: it gives friends a fair
// sparring partner and a baseline the LLM seat has to beat.
const { fullDeck, cryptoRandom } = require('../src/cards');
// Same scores as src/evaluator.js, just faster, so the benchmark finishes in minutes.
const { score } = require('../src/fasteval');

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

function roundTo(x, unit) {
  return Math.max(unit, Math.round(x / unit) * unit);
}

// spot: { hole, board, opponents, pot, toCall, currentBet, legal, bigBlind, street }
function decide(spot, rng = cryptoRandom) {
  const { hole, board, opponents, pot, toCall, legal, bigBlind, currentBet = 0 } = spot;
  // Fewer samples with more opponents keeps each decision quick on a tiny free-tier CPU.
  const sims = Math.max(250, Math.round(1500 / (opponents + 1)));
  const eq = equity(hole, board, Math.max(1, opponents), sims, rng);
  const fair = 1 / (opponents + 1);
  const valueRaise = fair + (1 - fair) * 0.45;
  const valueBet = fair + (1 - fair) * 0.25;
  const potOdds = toCall > 0 ? toCall / (pot + toCall) : 0;

  const raiseTo = (fraction) => {
    const target = currentBet + roundTo((pot + toCall) * fraction, bigBlind);
    return Math.min(legal.maxRaiseTo, Math.max(legal.minRaiseTo, target));
  };

  let action;
  if (legal.canRaise && eq > valueRaise && rng() < 0.85) {
    action = { type: 'raise', amount: raiseTo(0.5 + rng() * 0.5) };
  } else if (toCall === 0) {
    const bluff = board.length >= 3 && board.length < 5 && rng() < 0.08;
    if (legal.canRaise && (eq > valueBet || bluff) && rng() < 0.7) action = { type: 'raise', amount: raiseTo(0.33 + rng() * 0.4) };
    else action = { type: 'check' };
  } else if (eq >= potOdds + 0.04) {
    action = { type: 'call' };
  } else {
    action = { type: 'fold' };
  }
  return { ...action, equity: eq };
}

module.exports = { decide, equity };
