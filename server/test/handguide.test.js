'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { describeHand } = require('../src/handguide');
const { Table } = require('../src/table');

test('names every kind of hand in plain words', () => {
  const cases = [
    [['As', 'Kd'], [], 'High Card', 'Ace high'],
    [['7s', '7d'], [], 'Pair', 'Pair of Sevens'],
    [['As', 'Kd'], ['Ah', '9c', '2d'], 'Pair', 'Pair of Aces'],
    [['As', 'Kd'], ['Ah', 'Kc', '2d'], 'Two Pair', 'Two Pair, Aces and Kings'],
    [['6s', '6d'], ['6h', 'Kc', '2d'], 'Three of a Kind', 'Three Sixes'],
    [['As', '2d'], ['3h', '4c', '5d', 'Kh'], 'Straight', 'Straight, Five high'],
    [['Ts', 'Jd'], ['Qh', 'Kc', 'Ad'], 'Straight', 'Straight, Ace high'],
    [['2h', '9h'], ['Kh', '4h', '7h', 'Ac'], 'Flush', 'Flush, King high'],
    [['Qs', 'Qd'], ['Qh', '5c', '5d'], 'Full House', 'Full House, Queens full of Fives'],
    [['9s', '9d'], ['9h', '9c', '2d'], 'Four of a Kind', 'Four Nines'],
    [['5s', '6s'], ['7s', '8s', '9s'], 'Straight Flush', 'Straight Flush, Nine high'],
    [['As', 'Ks'], ['Qs', 'Js', 'Ts'], 'Straight Flush', 'Royal Flush'],
  ];
  for (const [hole, board, name, detail] of cases) {
    const h = describeHand(hole, board);
    assert.equal(h.name, name, `${hole} ${board}`);
    assert.equal(h.detail, detail, `${hole} ${board}`);
  }
});

test('marks the cards that make the hand', () => {
  assert.deepEqual(describeHand(['As', 'Kd'], ['Ah', '9c', '2d']).made.sort(), ['Ah', 'As']);
  assert.equal(describeHand(['As', '2d'], ['3h', '4c', '5d']).made.length, 5);
  assert.equal(describeHand(['??', '??'], []), null);
});

function table3() {
  const t = new Table({ smallBlind: 5, bigBlind: 10, maxSeats: 6, structure: 'nl' });
  for (let i = 0; i < 3; i++) t.sit(i, { id: 'p' + i, name: 'P' + i, stack: 1000 });
  t.startHand();
  return t;
}

test('each player gets only their own hand in the guide', () => {
  const t = table3();
  for (let i = 0; i < 3; i++) {
    const v = t.view('p' + i);
    const own = t.hand.players.get(i).holeCards;
    assert.ok(v.myHand, 'player ' + i + ' has a guide');
    assert.ok(v.myHand.best.every((c) => own.includes(c) || t.hand.board.includes(c)), 'guide uses only own cards and the board');
  }
  assert.equal(t.view('watcher').myHand, null, 'someone not seated gets no guide');
});

test("no view, as sent over the socket, carries another player's hole cards before showdown", () => {
  const t = table3();
  // Play to the river by checking and calling, then look at every street.
  for (let street = 0; street < 4 && t.hand.street !== 'done'; street++) {
    for (let viewer = 0; viewer < 3; viewer++) {
      const wire = JSON.stringify(t.view('p' + viewer));
      for (let other = 0; other < 3; other++) {
        if (other === viewer) continue;
        for (const c of t.hand.players.get(other).holeCards) {
          if (t.hand.board.includes(c)) continue;
          assert.ok(!new RegExp(`"${c}"`).test(wire), `viewer ${viewer} could see ${c} of player ${other} on ${t.hand.street}`);
        }
      }
      const spectator = JSON.stringify(t.view('watcher'));
      for (const [, p] of t.hand.players) for (const c of p.holeCards) assert.ok(!spectator.includes(`"${c}"`), 'a watcher sees no hole cards');
    }
    const startStreet = t.hand.street;
    while (t.hand.street === startStreet && t.hand.street !== 'done') {
      const seat = t.hand.toAct;
      const legal = t.legalActions(seat);
      t.act(t.seats[seat].id, legal.canCheck ? { type: 'check' } : { type: 'call' });
    }
  }
  // After the showdown, a hand that was mucked stays hidden from everyone else.
  assert.equal(t.hand.street, 'done');
  for (let viewer = 0; viewer < 3; viewer++) {
    const wire = JSON.stringify(t.view('p' + viewer));
    for (const [other, p] of t.hand.players) {
      if (other === viewer || t.hand.shown.has(other)) continue;
      for (const c of p.holeCards) if (!t.hand.board.includes(c)) assert.ok(!wire.includes(`"${c}"`), `mucked card ${c} leaked to viewer ${viewer}`);
    }
  }
});

test('the guide follows the board as it comes out', () => {
  const t = table3();
  const before = t.view('p0').myHand;
  assert.equal(before.best.length, 2);
  while (t.hand.board.length < 3) {
    const seat = t.hand.toAct;
    const legal = t.legalActions(seat);
    t.act(t.seats[seat].id, legal.canCheck ? { type: 'check' } : { type: 'call' });
  }
  assert.equal(t.view('p0').myHand.best.length, 5);
});
