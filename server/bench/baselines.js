'use strict';
// Simple opponents for the benchmark. Each has decide(spot, rng) like the real AI seats.
const { preflopPct, analyze } = require('../src/bots/features');

const callingStation = {
  name: 'calling station',
  about: 'never folds, never raises',
  decide(spot) {
    return spot.legal.canCheck ? { type: 'check' } : { type: 'call' };
  },
};

const randomBot = {
  name: 'random',
  about: 'picks fold, call or raise at random',
  decide(spot, rng) {
    const { legal, pot } = spot;
    const r = rng();
    if (legal.canRaise && r < 1 / 3) {
      const hi = Math.max(legal.minRaiseTo, Math.min(legal.maxRaiseTo, spot.currentBet + pot));
      return { type: 'raise', amount: Math.round(legal.minRaiseTo + rng() * (hi - legal.minRaiseTo)) };
    }
    if (legal.canCheck) return { type: 'check' };
    return r < 2 / 3 ? { type: 'call' } : { type: 'fold' };
  },
};

const maniac = {
  name: 'maniac',
  about: 'raises the pot whenever it can',
  decide(spot) {
    const { legal, pot, currentBet, toCall } = spot;
    if (legal.canRaise) return { type: 'raise', amount: Math.min(legal.maxRaiseTo, Math.max(legal.minRaiseTo, currentBet + pot + toCall)) };
    return legal.canCheck ? { type: 'check' } : { type: 'call' };
  },
};

// Tight-aggressive rules a careful beginner might follow: play the top 20% of hands, raise
// rather than limp, bet top pair or better, call with a pair or a draw when the price is small.
const tag = {
  name: 'tight-aggressive rules',
  about: 'top 20% of hands, bets top pair or better',
  decide(spot) {
    const { legal, pot, currentBet, toCall, bigBlind, board, hole, stack } = spot;
    const raise = (to) => ({ type: 'raise', amount: Math.min(legal.maxRaiseTo, Math.max(legal.minRaiseTo, Math.round(to))) });
    const passive = legal.canCheck ? { type: 'check' } : { type: 'fold' };
    if (board.length === 0) {
      const pct = preflopPct(hole);
      if (currentBet <= bigBlind) {
        if (pct <= 0.2 && legal.canRaise) return raise(3 * bigBlind);
        return passive;
      }
      if (pct <= 0.05 && legal.canRaise) return raise(3 * currentBet);
      if (pct <= 0.15 && toCall <= 0.1 * (stack + toCall)) return { type: 'call' };
      return passive;
    }
    const a = analyze(hole, board);
    if (toCall === 0) {
      if (a.topPair && legal.canRaise) return raise(0.66 * pot);
      return { type: 'check' };
    }
    if (a.improves && a.cat >= 2 && a.cat > a.boardCat && legal.canRaise) return raise(currentBet * 3);
    if (a.topPair) return { type: 'call' };
    if ((a.improves || a.flushDraw || a.straightDraw === 'open') && toCall <= 0.5 * pot) return { type: 'call' };
    return { type: 'fold' };
  },
};

// Goes all in at every chance: tests whether the AI calls shoves often enough.
const jammer = {
  name: 'all-in jammer',
  about: 'moves all in whenever it can',
  decide(spot) {
    if (spot.legal.canRaise) return { type: 'raise', amount: spot.legal.maxRaiseTo };
    return spot.legal.canCheck ? { type: 'check' } : { type: 'call' };
  },
};

module.exports = { callingStation, randomBot, maniac, tag, jammer };
