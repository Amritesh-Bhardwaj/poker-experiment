'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { Hand } = require('pokersolver');
const { evaluate } = require('../src/evaluator');
const { fullDeck, shuffle } = require('../src/cards');

const cmp = (a, b) => Math.sign(evaluate(a).score - evaluate(b).score);

test('kickers decide pairs', () => {
  assert.equal(cmp('As Ad Kc 7h 3d 2s 4c'.split(' '), 'Ah Ac Qc 7d 3h 2c 4d'.split(' ')), 1);
});

test('identical best five is a tie, not a win', () => {
  const board = 'Ah Kh Qh Jh Th'.split(' ');
  assert.equal(cmp([...board, '2c', '3d'], [...board, '4c', '5d']), 0);
});

test('flush plus unrelated straight is not a straight flush', () => {
  const r = evaluate('2h 7h 9h Jh Kh 5c 6d 8s'.split(' ').slice(0, 7));
  assert.equal(r.name, 'Flush');
  const r2 = evaluate('5h 6c 7d 8s 9h 2h Jh'.split(' '));
  assert.equal(r2.name, 'Straight');
});

test('two sets of trips make a full house', () => {
  assert.equal(evaluate('As Ad Ac Ks Kd Kh 2c'.split(' ')).name, 'Full House');
});

test('wheel straight ranks below six-high straight', () => {
  assert.equal(evaluate('Ac 2d 3h 4s 5c Kd Qh'.split(' ')).name, 'Straight');
  assert.equal(cmp('Ac 2d 3h 4s 5c Kd Qh'.split(' '), '2c 3d 4h 5s 6c Kd Qh'.split(' ')), -1);
});

test('steel wheel is a straight flush', () => {
  assert.equal(evaluate('Ah 2h 3h 4h 5h Kd Qc'.split(' ')).name, 'Straight Flush');
});

test('rejects duplicate cards', () => {
  assert.throws(() => evaluate('As As Kd Qh Jc'.split(' ')));
});

test('agrees with pokersolver on 20,000 random 7-card matchups', () => {
  const toSolver = (cs) => cs.map((c) => c[0] + c[1]);
  for (let i = 0; i < 20000; i++) {
    const d = shuffle(fullDeck());
    const board = d.slice(0, 5);
    const a = [...board, d[5], d[6]];
    const b = [...board, d[7], d[8]];
    const ours = cmp(a, b);
    const ha = Hand.solve(toSolver(a));
    const hb = Hand.solve(toSolver(b));
    const winners = Hand.winners([ha, hb]);
    const theirs = winners.length === 2 ? 0 : winners[0] === ha ? 1 : -1;
    assert.equal(ours, theirs, `${a.join(' ')} vs ${b.join(' ')}`);
    assert.equal(evaluate(a).name, ha.name === 'Royal Flush' ? 'Straight Flush' : ha.name, a.join(' '));
  }
});

test('the fast Monte Carlo scorer agrees with pokersolver on 20,000 random matchups', () => {
  const fast = require('../src/fasteval');
  for (let i = 0; i < 20000; i++) {
    const d = shuffle(fullDeck());
    const board = d.slice(0, 5);
    const a = [...board, d[5], d[6]];
    const b = [...board, d[7], d[8]];
    const ours = Math.sign(fast.score(a) - fast.score(b));
    const ha = Hand.solve(a);
    const hb = Hand.solve(b);
    const winners = Hand.winners([ha, hb]);
    const theirs = winners.length === 2 ? 0 : winners[0] === ha ? 1 : -1;
    assert.equal(ours, theirs, `${a.join(' ')} vs ${b.join(' ')}`);
  }
});
