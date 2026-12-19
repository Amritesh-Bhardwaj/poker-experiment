'use strict';
// Bot-vs-bot matches on the real table engine, with variance reduction:
// - heads-up: every deal is played twice with the seats swapped ("duplicate"), so the
//   cards cancel out and only decisions are left;
// - 6-handed: every deal is played six times, the tested bot taking each seat in turn
//   against five copies of the opponent.
// Stacks reset to 100 big blinds every hand (a cash game where everyone tops up).
const { Table } = require('../src/table');
const { fullDeck, shuffle } = require('../src/cards');
const { spotFor } = require('../src/bots/spot');
const { seeded } = require('./rng');
const { TableStats } = require('../src/bots/stats');

const BB = 10;
const STACK = 100 * BB;

function playHand(bots, deck, { structure, botRng, timing, ids = bots.map((_, i) => 'b' + i), stats = null }) {
  const n = bots.length;
  const t = new Table({ smallBlind: BB / 2, bigBlind: BB, maxSeats: n, structure, deckFactory: () => deck.slice() });
  bots.forEach((b, i) => t.sit(i, { id: ids[i], name: b.name + ' ' + i, stack: STACK }));
  t.startHand();
  let guard = 0;
  let illegal = 0;
  while (!t.isHandOver()) {
    if (++guard > 500) throw new Error('hand did not finish');
    const seat = t.hand.toAct;
    const spot = spotFor(t, seat, stats);
    const bot = bots[seat];
    const t0 = timing && timing.bot === bot ? process.hrtime.bigint() : 0n;
    const d = bot.decide(spot, botRng);
    if (t0) timing.samples.push(Number(process.hrtime.bigint() - t0) / 1e6);
    try {
      t.act(ids[seat], d);
    } catch {
      illegal++;
      const legal = t.legalActions(seat);
      t.act(ids[seat], legal.canCheck ? { type: 'check' } : { type: 'fold' });
    }
  }
  if (stats) stats.record(t.hand, t.seats);
  return { net: t.seats.map((s) => s.stack - STACK), illegal };
}

// Returns the hero's result in big blinds per 100 hands with a 95% confidence interval.
function match(hero, villain, { deals = 1000, players = 2, structure = 'nl', seed = 1, timing = null } = {}) {
  const deckRng = seeded(seed);
  const botRng = seeded(seed * 7919 + 17);
  const perDeal = [];
  let illegal = 0;
  // Everyone remembers what they've seen of each other over the whole match, as the AI
  // seats do over a session in a live room.
  const stats = new TableStats();
  for (let d = 0; d < deals; d++) {
    const deck = shuffle(fullDeck(), deckRng);
    let total = 0;
    for (let heroSeat = 0; heroSeat < players; heroSeat++) {
      const bots = Array.from({ length: players }, (_, i) => (i === heroSeat ? hero : villain));
      // Stable ids: the hero is always "hero", the villains "v1".."v5" in seat order after it.
      const ids = bots.map((_, i) => (i === heroSeat ? 'hero' : 'v' + ((i - heroSeat + players) % players)));
      const r = playHand(bots, deck, { structure, botRng, timing, ids, stats });
      total += r.net[heroSeat];
      illegal += r.illegal;
    }
    perDeal.push(total / players / BB);
  }
  const n = perDeal.length;
  const mean = perDeal.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(perDeal.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, n - 1));
  return { bb100: mean * 100, ci95: (1.96 * sd * 100) / Math.sqrt(n), hands: n * players, illegal };
}

function timingSummary(samples) {
  const s = samples.slice().sort((a, b) => a - b);
  const q = (p) => s[Math.min(s.length - 1, Math.floor(p * s.length))];
  return { decisions: s.length, mean: s.reduce((a, b) => a + b, 0) / s.length, p95: q(0.95), max: s[s.length - 1] };
}

module.exports = { match, playHand, timingSummary, BB, STACK };
