'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const kuhn = require('../cfr/kuhn');
const leduc = require('../cfr/leduc');
const G = require('../src/bots/hunl-abstract');
const { pseudoHarmonic } = require('../src/bots/cfrplayer');

test('CFR+ solves Kuhn poker: the first player loses 1/18 per game', () => {
  const v = kuhn.value(kuhn.train(1000));
  assert.ok(Math.abs(v - -1 / 18) < 0.001, `value ${v}`);
});

test('CFR+ solves Leduc Hold\'em: near-zero exploitability and the published game value', () => {
  const strategy = leduc.fromTable(leduc.train(400));
  const e = leduc.exploitability(strategy);
  assert.ok(e < 0.003, `exploitability ${e}`);
  // Player 1 (second to act) wins about 0.0856 chips a game in Leduc Hold'em.
  const lo = -leduc.bestResponse(strategy, 1);
  const hi = leduc.bestResponse(strategy, 0);
  assert.ok(lo <= -0.0856 + 0.004 && hi >= -0.0856 - 0.004, `value between ${lo} and ${hi}`);
  // A strategy that plays at random is very exploitable.
  assert.ok(leduc.exploitability((c, b, h, acts) => acts.map(() => 1 / acts.length)) > 1);
});

test('the trained heads-up game follows the betting rules', () => {
  let s = G.initial();
  assert.deepEqual(G.legal(s), ['f', 'c', 'h', 'p', 'a']);
  s = G.step(s, 'c'); // small blind limps
  assert.equal(s.street, 0, 'big blind still has the option');
  s = G.step(s, 'c'); // big blind checks
  assert.equal(s.street, 1);
  assert.equal(s.toAct, 1, 'big blind acts first after the flop');
  s = G.step(s, 'p'); // pot bet: 2 into 2
  assert.equal(s.contrib[1], 3);
  s = G.step(s, 'a');
  assert.ok(s.allIn);
  assert.deepEqual(G.legal(s), ['f', 'c'], 'no raising over an all-in');
  s = G.step(s, 'c');
  assert.ok(s.done);
  assert.equal(s.contrib[0], 100);
  assert.equal(s.contrib[1], 100);
  // Every history in a strategy file can be replayed.
  assert.equal(G.stateFromHist('cc/pa').toAct, 1);
});

test('pseudo-harmonic bet translation maps the end points exactly and splits between them', () => {
  assert.equal(pseudoHarmonic(0.5, 0.5, 1), 1);
  assert.equal(pseudoHarmonic(1, 0.5, 1), 0);
  const mid = pseudoHarmonic(0.75, 0.5, 1);
  assert.ok(mid > 0.3 && mid < 0.6, String(mid));
});
