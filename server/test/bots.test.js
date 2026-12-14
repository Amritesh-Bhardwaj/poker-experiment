'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { equity, decide } = require('../src/bots/equity');
const llm = require('../src/bots/llm');

test('equity matches known preflop numbers within Monte Carlo error', () => {
  // AA vs one random hand is about 85%; 72o is about 35%.
  const aa = equity(['As', 'Ah'], [], 1, 4000);
  const sevenTwo = equity(['7c', '2d'], [], 1, 4000);
  assert.ok(Math.abs(aa - 0.85) < 0.03, `AA ${aa}`);
  assert.ok(Math.abs(sevenTwo - 0.35) < 0.03, `72o ${sevenTwo}`);
});

test('the made nuts on the river is 100% and gets bet', () => {
  const legal = { canCheck: true, toCall: 0, canRaise: true, minRaiseTo: 10, maxRaiseTo: 500 };
  const spot = { hole: ['Ah', 'Kh'], board: ['Qh', 'Jh', 'Th', '2c', '3d'], opponents: 1, pot: 100, toCall: 0, currentBet: 0, legal, bigBlind: 10 };
  assert.equal(equity(spot.hole, spot.board, 1, 200), 1);
  let bets = 0;
  for (let i = 0; i < 50; i++) if (decide(spot).type === 'raise') bets++;
  assert.ok(bets > 35, `bet ${bets}/50`);
});

test('a hopeless hand folds to a big bet', () => {
  const legal = { canCheck: false, toCall: 400, canRaise: true, minRaiseTo: 800, maxRaiseTo: 900 };
  const spot = { hole: ['2c', '3d'], board: ['Ah', 'Kh', 'Qs', 'Jd', '9c'], opponents: 1, pot: 500, toCall: 400, currentBet: 400, legal, bigBlind: 10 };
  assert.equal(decide(spot).type, 'fold');
});

test('LLM answers are parsed strictly and clamped to legal sizes', () => {
  const legal = { canCheck: false, toCall: 20, canRaise: true, minRaiseTo: 40, maxRaiseTo: 300 };
  assert.deepEqual(llm.parse('Thinking... {"action":"raise","amount":5000}', legal), { type: 'raise', amount: 300 });
  assert.deepEqual(llm.parse('{"action":"call"}', legal), { type: 'call' });
  assert.equal(llm.parse('{"action":"check"}', legal), null, 'cannot check facing a bet');
  assert.equal(llm.parse('I fold', legal), null);
});

test('without an API key the LLM seat falls back to the equity bot', async () => {
  delete process.env.LLM_API_KEY;
  const legal = { canCheck: true, toCall: 0, canRaise: true, minRaiseTo: 10, maxRaiseTo: 500 };
  const spot = { hole: ['As', 'Ad'], board: [], opponents: 1, pot: 15, toCall: 0, currentBet: 10, stack: 500, legal, bigBlind: 10, street: 'preflop', position: 'big blind', history: '' };
  const d = await llm.decide(spot);
  assert.equal(d.fallback, 'no LLM_API_KEY set');
  assert.ok(['check', 'raise'].includes(d.type));
});
