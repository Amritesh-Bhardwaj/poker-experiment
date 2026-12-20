'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { Table } = require('../src/table');
const { fullDeck } = require('../src/cards');
const { spotFor } = require('../src/bots/spot');
const { TableStats } = require('../src/bots/stats');
const strategy = require('../src/bots/strategy');
const equityBot = require('../src/bots/equity');
const { match, timingSummary } = require('../bench/harness');
const { randomBot, callingStation, tag, maniac, jammer } = require('../bench/baselines');
const v1 = require('../bench/equity-v1');
const { seeded } = require('../bench/rng');

function rigged(sequence) {
  const rest = fullDeck().filter((c) => !sequence.includes(c));
  return () => [...rest, ...sequence.slice().reverse()];
}

// Six players; deal order starts left of the button (seat 0), so seat 3 is first to act.
function sixMax(holes) {
  const t = new Table({ smallBlind: 5, bigBlind: 10, maxSeats: 6, deckFactory: rigged(holes) });
  for (let i = 0; i < 6; i++) t.sit(i, { id: 'p' + i, name: 'P' + i, stack: 1000 });
  t.startHand();
  return t;
}

const bot = { name: 'AI', ...equityBot };

test('never makes an illegal move in no-limit, pot-limit or fixed-limit games', () => {
  for (const structure of ['nl', 'pl', 'fl']) {
    for (const villain of [randomBot, maniac, callingStation]) {
      const r = match(bot, villain, { deals: 60, players: 2, structure, seed: 11 });
      assert.equal(r.illegal, 0, `${structure} vs ${villain.name}`);
      const r6 = match(bot, villain, { deals: 12, players: 6, structure, seed: 12 });
      assert.equal(r6.illegal, 0, `6-handed ${structure} vs ${villain.name}`);
    }
  }
});

test('opens aces first in and folds seven-deuce under the gun', () => {
  // Deal goes seat 1, 2, 3, 4, 5, 0, then round again. Seat 3 is under the gun.
  const aces = sixMax(['2c', '3c', 'As', '4c', '5c', '6c', '2d', '3d', 'Ah', '4d', '5d', '6d']);
  assert.equal(aces.hand.toAct, 3);
  let raises = 0;
  for (let i = 0; i < 40; i++) if (strategy.decide(spotFor(aces, 3), seeded(i)).type === 'raise') raises++;
  assert.equal(raises, 40);
  const junk = sixMax(['2c', '3c', '7s', '4c', '5c', '6c', '2d', '3d', '2h', '4d', '5d', '6d']);
  for (let i = 0; i < 40; i++) assert.equal(strategy.decide(spotFor(junk, 3), seeded(i)).type, 'fold');
});

test('reads a 3-bet as a strong range, unless that player raises everything', () => {
  const t = sixMax(['2c', '3c', 'As', '4c', '5c', 'Kh', '2d', '3d', 'Ah', '4d', '5d', 'Kd']);
  t.act('p3', { type: 'raise', amount: 25 });
  t.act('p4', { type: 'fold' });
  t.act('p5', { type: 'fold' });
  t.act('p0', { type: 'raise', amount: 80 });
  t.act('p1', { type: 'fold' });
  t.act('p2', { type: 'fold' });
  const tight = strategy.readOpponents(spotFor(t, 3));
  const m = tight.models.find((x) => x.seat === 0);
  assert.ok(m.range <= 0.08, `3-bet range ${m.range}`);

  // Teach the stats that p0 raises every hand and shows junk.
  const stats = new TableStats();
  stats.players.set('p0', { hands: 60, vpip: 60, pfr: 60, postActs: 100, postAgg: 95, facedBet: 20, calledBet: 18, foldedBet: 0, aggShown: 20, aggShownWeak: 14, callShown: 5, callShownWeak: 3, pfrShown: 20, pfrShownPct: 11, pfcShown: 0, pfcShownPct: 0 });
  const loose = strategy.readOpponents(spotFor(t, 3, stats));
  assert.ok(loose.models.find((x) => x.seat === 0).range > 0.9);
});

test('remembers what each player did', () => {
  const t = new Table({ smallBlind: 5, bigBlind: 10, maxSeats: 2, deckFactory: rigged(['As', 'Kd', 'Ah', 'Kc', '2c', '7d', '9h', 'Jc', '3s', '4h', '8d', 'Qc']) });
  t.sit(0, { id: 'a', name: 'A', stack: 1000 });
  t.sit(1, { id: 'b', name: 'B', stack: 1000 });
  t.startHand();
  t.act('a', { type: 'raise', amount: 30 });
  t.act('b', { type: 'call' });
  t.act('b', { type: 'bet', amount: 30 });
  t.act('a', { type: 'fold' });
  const stats = new TableStats();
  stats.record(t.hand, t.seats);
  const a = stats.get('a');
  const b = stats.get('b');
  assert.equal(a.hands, 1);
  assert.ok(a.pfr > stats.get('nobody').pfr, 'a raised preflop');
  assert.ok(b.vpip > stats.get('nobody').vpip, 'b called preflop');
  assert.ok(a.foldVsBet > stats.get('nobody').foldVsBet, 'a folded to a bet');
});

test('thinks for only a few milliseconds even at a full nine-seat table', () => {
  const timing = { bot, samples: [] };
  match(bot, callingStation, { deals: 8, players: 9, seed: 21, timing });
  match(bot, tag, { deals: 8, players: 9, seed: 22, timing });
  const t = timingSummary(timing.samples);
  // Cloudflare's free plan allows about 10 ms of CPU per request; keep well under it.
  assert.ok(t.mean < 4, `mean ${t.mean.toFixed(2)} ms`);
});

test('beats the old AI player heads-up', () => {
  const r = match(bot, { name: 'v1', ...v1 }, { deals: 300, players: 2, seed: 2026 });
  assert.ok(r.bb100 > 0, `${r.bb100.toFixed(1)} ± ${r.ci95.toFixed(1)} bb/100`);
});

test('calls a player who shoves every hand often enough, instead of folding to every all-in', () => {
  let faced = 0;
  let called = 0;
  const watcher = {
    name: 'AI',
    decide(spot, rng) {
      const d = equityBot.decide(spot, rng);
      if (spot.toCall > 0 && spot.toCall >= spot.stack) {
        faced++;
        if (d.type === 'call') called++;
      }
      return d;
    },
  };
  const r = match(watcher, jammer, { deals: 300, players: 2, seed: 9 });
  // Against any two cards a 100 big blind shove is worth calling with roughly half of hands.
  assert.ok(called / faced > 0.4 && called / faced < 0.75, `called ${called} of ${faced}`);
  assert.ok(r.bb100 > 0, `${r.bb100.toFixed(1)} bb/100`);
});
