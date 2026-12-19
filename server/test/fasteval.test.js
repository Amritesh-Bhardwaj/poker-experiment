'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const evaluator = require('../src/evaluator');
const fast = require('../src/fasteval');
const { fullDeck, shuffle } = require('../src/cards');

// The fast scorer must give exactly the same number as the reference evaluator, which is
// itself checked against the pokersolver library in evaluator.test.js.
test('fast scorer equals the reference evaluator on 60,000 random 5, 6 and 7 card hands', () => {
  for (let i = 0; i < 60000; i++) {
    const hand = shuffle(fullDeck()).slice(0, 5 + (i % 3));
    assert.equal(fast.score(hand), evaluator.score(hand), hand.join(' '));
  }
});

test('fast scorer handles the tricky hands', () => {
  const same = (s) => assert.equal(fast.score(s.split(' ')), evaluator.score(s.split(' ')), s);
  same('Ah 2h 3h 4h 5h Kd Qc'); // steel wheel
  same('Ac 2d 3h 4s 5c Kd Qh'); // wheel
  same('2h 7h 9h Jh Kh 5c 6d'); // flush, not a straight flush
  same('As Ad Ac Ks Kd Kh 2c'); // two trips = full house
  same('As Ad Kc Kh Qs Qd 2c'); // three pairs: best two plus the best kicker
  same('9s 9d 9h 9c Ah Kd Qc'); // quads with ace kicker
  same('Th Jh Qh Kh Ah 9h 8h'); // royal flush among seven hearts
  assert.equal(evaluator.evaluate('As Ad Kc Kh Qs Qd 2c'.split(' ')).name, 'Two Pair');
});

test('card ids round-trip', () => {
  const ids = new Set(fullDeck().map(fast.cardId));
  assert.equal(ids.size, 52);
  assert.throws(() => fast.cardId('Xx'));
});
