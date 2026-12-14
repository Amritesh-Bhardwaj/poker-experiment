'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { Table } = require('../src/table');
const { fullDeck } = require('../src/cards');

// Build a deck that deals `sequence` in order (deal = pop from the end).
function rigged(sequence) {
  const rest = fullDeck().filter((c) => !sequence.includes(c));
  return () => [...rest, ...sequence.slice().reverse()];
}

function makeTable(stacks, opts = {}) {
  const t = new Table({ smallBlind: 5, bigBlind: 10, maxSeats: 6, ...opts });
  stacks.forEach((stack, i) => t.sit(i, { id: 'p' + i, name: 'P' + i, stack }));
  return t;
}

const totalChips = (t) => t.seats.reduce((a, s) => a + (s ? s.stack : 0), 0) + (t.isHandOver() ? 0 : t.potTotal());

test('heads-up: button posts small blind and acts first preflop, last after the flop', () => {
  const t = makeTable([1000, 1000]);
  t.startHand();
  assert.equal(t.button, 0);
  assert.equal(t.hand.sbSeat, 0);
  assert.equal(t.hand.bbSeat, 1);
  assert.equal(t.hand.toAct, 0);
  t.act('p0', { type: 'call' });
  assert.equal(t.hand.toAct, 1, 'big blind gets the option');
  t.act('p1', { type: 'check' });
  assert.equal(t.hand.street, 'flop');
  assert.equal(t.hand.board.length, 3);
  assert.equal(t.hand.toAct, 1);
});

test('minimum raise is enforced and re-raises must match the last raise size', () => {
  const t = makeTable([1000, 1000]);
  t.startHand();
  assert.throws(() => t.act('p0', { type: 'raise', amount: 15 }), /minimum raise/);
  t.act('p0', { type: 'raise', amount: 30 });
  assert.equal(t.legalActions(1).minRaiseTo, 50);
  assert.throws(() => t.act('p1', { type: 'raise', amount: 45 }), /minimum raise/);
  t.act('p1', { type: 'raise', amount: 50 });
  assert.equal(t.hand.toAct, 0);
});

test('everyone folds: big blind wins without a showdown', () => {
  const t = makeTable([500, 500, 500]);
  t.startHand(); // button 0, SB 1, BB 2, first to act 0
  t.act('p0', { type: 'fold' });
  t.act('p1', { type: 'fold' });
  assert.ok(t.isHandOver());
  assert.equal(t.hand.result.showdown, false);
  assert.deepEqual(t.seats.filter(Boolean).map((s) => s.stack), [500, 495, 505]);
});

test('side pots: short all-in wins the main pot, bigger stack wins the side pot', () => {
  // Deal order: seat1, seat2, seat0, seat1, seat2, seat0, burn, flop, burn, turn, burn, river.
  const seq = ['Ks', 'Qs', 'As', 'Kd', 'Qd', 'Ad', '4h', '2c', '7h', '9c', '5h', '3d', '6s', 'Jh'];
  const t = makeTable([100, 300, 300], { deckFactory: rigged(seq) });
  t.startHand();
  t.act('p0', { type: 'allin' });
  t.act('p1', { type: 'allin' });
  t.act('p2', { type: 'call' });
  assert.ok(t.isHandOver());
  assert.equal(t.hand.board.join(' '), '2c 7h 9c 3d Jh');
  assert.deepEqual(t.hand.result.pots.map((p) => p.amount), [300, 400]);
  assert.deepEqual(t.seats.filter(Boolean).map((s) => s.stack), [300, 400, 0]);
});

test('uncalled part of a bet goes back to the bettor', () => {
  const seq = ['As', '2s', 'Ad', '3d', '4h', 'Kc', '7h', '9c', '5h', 'Qd', '6s', 'Jh'];
  // heads-up: deal order seat1, seat0, seat1, seat0
  const t = makeTable([1000, 200], { deckFactory: rigged(seq) });
  t.startHand();
  t.act('p0', { type: 'allin' }); // 1000
  t.act('p1', { type: 'call' }); // only 200
  assert.ok(t.isHandOver());
  // p0 had 2s 3d, p1 had As Ad; p1 wins 400, p0 keeps the uncalled 800.
  assert.deepEqual(t.seats.filter(Boolean).map((s) => s.stack), [800, 400]);
});

test('an all-in for less than a full raise does not reopen raising for players who already acted', () => {
  const t = makeTable([1000, 1000, 45]);
  t.startHand(); // button 0, SB 1, BB 2 (stack 45), first to act 0
  t.act('p0', { type: 'raise', amount: 30 });
  t.act('p1', { type: 'call' });
  t.act('p2', { type: 'allin' }); // to 45: only +15 over 30, less than the 20 minimum raise
  assert.equal(t.hand.toAct, 0);
  const legal = t.legalActions(0);
  assert.equal(legal.toCall, 15);
  assert.equal(legal.canRaise, false);
  t.act('p0', { type: 'call' });
  assert.equal(t.legalActions(1).canRaise, false);
  t.act('p1', { type: 'call' });
  assert.equal(t.hand.street, 'flop');
});

test('a tied showdown splits the pot and returns the uncalled chip', () => {
  // Board is a royal flush, so both players tie.
  const seq = ['2c', '3c', '2d', '3d', '4h', 'Ah', 'Kh', 'Qh', '5s', 'Jh', '6s', 'Th'];
  const t = makeTable([101, 100], { deckFactory: rigged(seq) });
  t.startHand();
  t.act('p0', { type: 'allin' }); // 101
  t.act('p1', { type: 'call' }); // 100
  assert.ok(t.isHandOver());
  assert.equal(t.hand.result.showdown, true);
  // Pot 200 splits 100/100; p0's uncalled 1 chip returns. Stacks unchanged.
  assert.deepEqual(t.seats.filter(Boolean).map((s) => s.stack), [101, 100]);
});

test('odd chip from a split goes to the first winner left of the button', () => {
  // Deal order seat1, seat2, seat0 twice; board is a royal flush so every live hand ties.
  const seq = ['2c', '3c', '4c', '2d', '3d', '4d', '7s', 'Ah', 'Kh', 'Qh', '8s', 'Jh', '9s', 'Th'];
  const t = makeTable([1000, 1000, 1000], { deckFactory: rigged(seq) });
  t.startHand(); // button 0, SB 1, BB 2
  t.act('p0', { type: 'call' });
  t.act('p1', { type: 'fold' }); // 5 dead chips: pot 25
  t.act('p2', { type: 'check' });
  while (!t.isHandOver()) t.act('p' + t.hand.toAct, { type: 'check' });
  assert.deepEqual(t.hand.result.pots[0].winners.sort(), [0, 2]);
  // 25 splits 12/13; seat 2 sits first after the button among the winners, so it gets 13.
  assert.deepEqual(t.seats.filter(Boolean).map((s) => s.stack), [1002, 995, 1003]);
});

test('leaving mid-hand folds the player and frees the seat after the hand', () => {
  const t = makeTable([500, 500, 500]);
  t.startHand();
  t.leave('p1'); // not their turn
  assert.equal(t.hand.players.get(1).folded, true);
  t.act('p0', { type: 'fold' });
  assert.ok(t.isHandOver());
  assert.equal(t.seats[1].stack, 495);
  t.startHand();
  assert.equal(t.seats[1], null);
});

test('views hide other players hole cards until showdown', () => {
  const t = makeTable([500, 500]);
  t.startHand();
  const v = t.view('p0');
  assert.notEqual(v.seats[0].cards[0], '??');
  assert.deepEqual(v.seats[1].cards, ['??', '??']);
});

test('fuzz: 3000 random hands keep chips conserved and always finish', () => {
  let seed = 12345;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
  const n = 6;
  const t = new Table({ smallBlind: 5, bigBlind: 10, maxSeats: n, rng: rnd });
  for (let i = 0; i < n; i++) t.sit(i, { id: 'p' + i, name: 'P' + i, stack: 200 + i * 50 });
  const start = totalChips(t);
  let hands = 0;
  for (let k = 0; k < 3000; k++) {
    // Rebuy busted players so the game keeps going.
    for (const s of t.seats) if (s && s.stack === 0) s.stack = 300;
    const before = totalChips(t);
    t.startHand();
    let guard = 0;
    while (!t.isHandOver()) {
      assert.ok(guard++ < 200, 'hand did not finish');
      const seat = t.hand.toAct;
      const legal = t.legalActions(seat);
      assert.ok(legal, 'toAct seat has no legal actions');
      const r = rnd();
      const id = t.seats[seat].id;
      if (legal.canRaise && r < 0.2) {
        const to = legal.minRaiseTo + Math.floor(rnd() * (legal.maxRaiseTo - legal.minRaiseTo + 1));
        t.act(id, { type: 'raise', amount: to });
      } else if (legal.canRaise && r < 0.25) t.act(id, { type: 'allin' });
      else if (legal.toCall > 0 && r < 0.45) t.act(id, { type: 'fold' });
      else if (legal.toCall > 0) t.act(id, { type: 'call' });
      else t.act(id, { type: 'check' });
      assert.equal(totalChips(t), before);
    }
    const after = t.seats.reduce((a, s) => a + s.stack, 0);
    assert.equal(after, before, `chips changed in hand ${k}`);
    assert.ok(t.seats.every((s) => s.stack >= 0));
    hands++;
  }
  assert.equal(hands, 3000);
  assert.ok(start > 0);
});
