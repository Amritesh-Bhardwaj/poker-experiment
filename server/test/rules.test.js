'use strict';
// Tests for the published rules the engine follows: Poker TDA rules and Robert's Rules of Poker.
const test = require('node:test');
const assert = require('node:assert/strict');
const { Table } = require('../src/table');
const { fullDeck } = require('../src/cards');

function rigged(sequence) {
  const rest = fullDeck().filter((c) => !sequence.includes(c));
  return () => [...rest, ...sequence.slice().reverse()];
}

function makeTable(stacks, opts = {}) {
  const t = new Table({ smallBlind: 5, bigBlind: 10, maxSeats: 6, ...opts });
  stacks.forEach((stack, i) => {
    if (stack != null) t.sit(i, { id: 'p' + i, name: 'P' + i, stack });
  });
  return t;
}

const id = (t) => t.seats[t.hand.toAct].id;
const play = (t, type, amount) => t.act(id(t), { type, amount });
// Check or call until the hand reaches `street` (or ends).
function passTo(t, street) {
  while (!t.isHandOver() && t.hand.street !== street) {
    const legal = t.legalActions(t.hand.toAct);
    play(t, legal.canCheck ? 'check' : 'call');
  }
}
function finish(t) {
  while (!t.isHandOver()) {
    const legal = t.legalActions(t.hand.toAct);
    play(t, legal.canCheck ? 'check' : 'call');
  }
}
const chipsOnTable = (t) => t.seats.reduce((a, s) => a + (s ? s.stack : 0), 0) + (t.isHandOver() ? 0 : t.potTotal());

// ---------- button and blinds ----------

test('dead button: when the small blind leaves, the button stays on the empty seat (TDA 34, 36-B)', () => {
  const t = makeTable([500, 500, 500, 500]);
  t.startHand(); // button 0, SB 1, BB 2
  assert.deepEqual([t.button, t.hand.sbSeat, t.hand.bbSeat], [0, 1, 2]);
  finish(t);
  t.leave('p1');
  t.startHand();
  // Big blind moves on to seat 3, small blind to seat 2 (last BB), button to seat 1 (now empty).
  assert.deepEqual([t.button, t.hand.sbSeat, t.hand.bbSeat], [1, 2, 3]);
  assert.equal(t.seats[1], null);
  finish(t);
  t.startHand();
  assert.deepEqual([t.button, t.hand.sbSeat, t.hand.bbSeat], [2, 3, 0]);
});

test('dead small blind: when the big blind leaves, nobody posts a small blind next hand', () => {
  const t = makeTable([500, 500, 500, 500]);
  t.startHand(); // button 0, SB 1, BB 2
  finish(t);
  t.leave('p2');
  t.startHand();
  assert.equal(t.hand.sbSeat, -1);
  assert.equal(t.hand.bbSeat, 3);
  assert.equal(t.button, 1);
  assert.equal(t.potTotal(), 10, 'only the big blind is in the pot');
  assert.ok(t.hand.log.some((e) => e.action === 'dead small blind'));
  // Seat 0 is first to act, left of the big blind.
  assert.equal(t.hand.toAct, 0);
});

test('a new player waits for the big blind to reach them (Robert\'s Rules, Using Blinds 4)', () => {
  const t = makeTable([500, null, 500, null, 500]);
  t.startHand(); // button 0, SB 2, BB 4
  finish(t);
  t.sit(1, { id: 'new', name: 'New', stack: 500 }); // between the button and the small blind
  assert.equal(t.seats[1].waitBB, true);
  t.startHand(); // BB 0, SB 4, button 2
  assert.deepEqual([t.button, t.hand.sbSeat, t.hand.bbSeat], [2, 4, 0]);
  assert.equal(t.hand.players.has(1), false, 'not dealt in yet');
  assert.equal(t.view('new').seats[1].waitBB, true);
  finish(t);
  t.startHand();
  assert.equal(t.hand.bbSeat, 1, 'the big blind reaches the new player');
  assert.equal(t.hand.players.has(1), true);
  assert.equal(t.seats[1].waitBB, false);
});

test('a new player can post a big blind to play straight away', () => {
  const t = makeTable([500, null, 500, null, 500]);
  t.startHand();
  finish(t);
  t.sit(1, { id: 'new', name: 'New', stack: 500 });
  t.setPostBB('new', true);
  t.startHand(); // BB 0, SB 4, button 2; seat 1 posts
  assert.equal(t.hand.players.has(1), true);
  assert.equal(t.potTotal(), 25);
  assert.ok(t.hand.log.some((e) => e.seat === 1 && e.action === 'posts big blind'));
  // The post is live: when everyone just calls, the poster may check or raise.
  assert.equal(t.hand.toAct, 1);
  const legal = t.legalActions(1);
  assert.equal(legal.canCheck, true);
  assert.equal(legal.canRaise, true);
});

test('a player who sits out and misses blinds waits for the big blind when they come back', () => {
  const t = makeTable([500, 500, 500, 500]);
  t.startHand();
  finish(t);
  t.sitOut('p3');
  t.startHand();
  assert.equal(t.hand.players.has(3), false);
  finish(t);
  t.sitIn('p3');
  assert.equal(t.seats[3].waitBB, true);
});

test('heads-up: the small blind has the button and nobody gets the big blind twice in a row (TDA 36-C)', () => {
  const t = makeTable([500, 500, 500]);
  const bbs = [];
  for (let k = 0; k < 8; k++) {
    if (k === 3) t.leave('p' + t.bbPos); // the player who just had the big blind leaves
    t.startHand();
    bbs.push(t.hand.bbSeat);
    if (t.hand.players.size === 2) {
      assert.equal(t.hand.sbSeat, t.button, 'heads-up the button posts the small blind');
      assert.equal(t.hand.toAct, t.button, 'and acts first preflop');
    }
    finish(t);
  }
  for (let k = 1; k < bbs.length; k++) assert.notEqual(bbs[k], bbs[k - 1], `big blind twice in a row at hand ${k + 1}`);
});

// ---------- no-limit ----------

test('no-limit: several short all-ins that add up to a full raise reopen the betting (TDA 49-A)', () => {
  const run = (cStack) => {
    // Seat 0 is D, 1 is A, 2 is B (short), 3 is C (short). After preflop calls each has 10 in.
    const t = makeTable([1000, 1000, 160, cStack]);
    t.startHand(); // button 0, SB 1, BB 2
    passTo(t, 'flop');
    assert.equal(t.hand.toAct, 1);
    play(t, 'bet', 100); // A
    play(t, 'allin'); // B to 150: short of a full raise
    play(t, 'allin'); // C to 200 or 180
    play(t, 'call'); // D
    return t.legalActions(1);
  };
  assert.equal(run(210).canRaise, true, '150 then 200 is 110 more than A\'s bet: a full raise in total');
  assert.equal(run(190).canRaise, false, '150 then 180 is only 80 more: A can call or fold');
});

test('no-limit: a raise must be at least the largest previous bet or raise this round (TDA 45-A)', () => {
  const t = makeTable([1000, 1000, 1000]);
  t.startHand();
  passTo(t, 'flop');
  play(t, 'bet', 50);
  assert.equal(t.legalActions(t.hand.toAct).minRaiseTo, 100);
  play(t, 'raise', 300); // a raise of 250
  assert.equal(t.legalActions(t.hand.toAct).minRaiseTo, 550);
  assert.throws(() => play(t, 'raise', 549), /minimum raise is to 550/);
});

test('an uncalled bet is returned and logged before the pot is awarded', () => {
  const t = makeTable([1000, 1000]);
  t.startHand();
  play(t, 'raise', 300);
  play(t, 'fold');
  assert.ok(t.hand.log.some((e) => e.action === 'uncalled bet returned' && e.amount === 290));
  assert.deepEqual([t.seats[0].stack, t.seats[1].stack], [1010, 990]);
});

// ---------- pot-limit ----------

test('pot-limit: the biggest raise is the pot after calling (TDA 56)', () => {
  const t = makeTable([1000, 1000], { structure: 'pl' });
  t.startHand(); // button/SB 0 acts first
  let legal = t.legalActions(0);
  assert.equal(legal.minRaiseTo, 20);
  assert.equal(legal.maxRaiseTo, 30, 'call 5 makes the pot 20, raise 20 more: to 30');
  play(t, 'allin'); // "all-in" in pot-limit means a pot-sized raise
  assert.equal(t.hand.currentBet, 30);
  legal = t.legalActions(1);
  assert.equal(legal.maxRaiseTo, 90, 'call 20 makes the pot 60, raise 60 more: to 90');
  play(t, 'call');
  assert.equal(t.hand.street, 'flop');
  assert.equal(t.legalActions(t.hand.toAct).maxRaiseTo, 60, 'after the flop you can bet the pot');
});

test('pot-limit: a short big blind still counts in full preflop (TDA 56-B)', () => {
  const t = makeTable([1000, 1000, 6], { structure: 'pl' }); // button 0, SB 1, BB 2 has only 6
  t.startHand();
  assert.equal(t.potTotal(), 11);
  // Counted as a 15 pot: call 10 makes 25, so seat 0 can raise to 35.
  assert.equal(t.legalActions(0).maxRaiseTo, 35);
});

// ---------- fixed-limit ----------

test('fixed-limit: bets come in fixed sizes, small bet then big bet', () => {
  const t = makeTable([1000, 1000, 1000], { structure: 'fl' });
  t.startHand();
  let legal = t.legalActions(t.hand.toAct);
  assert.deepEqual([legal.minRaiseTo, legal.maxRaiseTo], [20, 20]);
  play(t, 'raise', 999); // the amount is ignored: a raise is always one bet
  assert.equal(t.hand.currentBet, 20);
  passTo(t, 'turn');
  legal = t.legalActions(t.hand.toAct);
  assert.deepEqual([legal.minRaiseTo, legal.maxRaiseTo], [20, 20], 'big bet on the turn');
  play(t, 'bet');
  assert.equal(t.legalActions(t.hand.toAct).minRaiseTo, 40);
});

test('fixed-limit: a bet and three raises caps the betting with three or more players', () => {
  const t = makeTable([1000, 1000, 1000], { structure: 'fl' });
  t.startHand(); // button 0, SB 1, BB 2. The big blind is the bet.
  play(t, 'raise'); // seat 0 to 20
  play(t, 'raise'); // seat 1 to 30
  assert.equal(t.legalActions(2).raisesLeft, 1);
  play(t, 'raise'); // seat 2 to 40: capped
  assert.equal(t.hand.capped, true);
  assert.match(t.hand.log.at(-1).action, /capped/);
  const legal = t.legalActions(0);
  assert.equal(legal.canRaise, false);
  assert.throws(() => play(t, 'raise'), /capped/);
  play(t, 'call');
  play(t, 'call');
  assert.equal(t.hand.street, 'flop');
  assert.equal(t.hand.capped, false, 'the cap resets each betting round');
});

test('fixed-limit: no cap when the betting is heads-up (Robert\'s Rules, Betting and Raising 5)', () => {
  const t = makeTable([1000, 1000], { structure: 'fl' });
  t.startHand();
  for (let k = 0; k < 8; k++) play(t, 'raise');
  assert.equal(t.hand.currentBet, 90);
  assert.equal(t.hand.capped, false);
  assert.equal(t.legalActions(t.hand.toAct).canRaise, true);
});

test('fixed-limit: an all-in of less than half a bet does not reopen, half or more does (TDA 49-B)', () => {
  const run = (shortStack) => {
    // Seat 0 button, 1 SB, 2 BB (short). Everyone calls 10 preflop.
    const t = makeTable([1000, 1000, shortStack], { structure: 'fl' });
    t.startHand();
    passTo(t, 'flop');
    assert.equal(t.hand.toAct, 1);
    play(t, 'bet'); // seat 1 bets 10
    play(t, 'allin'); // seat 2 all-in for its last chips
    const seat0 = t.legalActions(0);
    play(t, 'call'); // seat 0 calls
    return { seat0, seat1: t.legalActions(1), t };
  };
  const under = run(24); // all-in to 14: 4 more than the bet, under half of 10
  assert.equal(under.seat0.minRaiseTo, 20, 'a player who has not acted can complete to a full raise');
  assert.equal(under.seat1.canRaise, false, 'the bettor can only call the extra 4');
  const half = run(25); // all-in to 15: half a bet, treated as a full raise
  assert.equal(half.seat0.minRaiseTo, 25);
  assert.equal(half.seat1.canRaise, true);
  assert.equal(half.seat1.minRaiseTo, 25);
});

// ---------- showdown ----------

// Heads-up deal order: seat 1, seat 0, seat 1, seat 0, burn, flop, burn, turn, burn, river.
const AA_VS_72 = ['7c', 'As', '2d', 'Ad', '4h', 'Kc', '9d', '5s', '3h', 'Jc', '8h', 'Qd'];

test('showdown: the last river aggressor shows first and a beaten hand is mucked (TDA 18-A)', () => {
  const t = makeTable([1000, 1000], { deckFactory: rigged(AA_VS_72) });
  t.startHand();
  passTo(t, 'river');
  assert.equal(t.hand.toAct, 1);
  play(t, 'check'); // seat 1
  play(t, 'bet', 50); // seat 0 bets
  play(t, 'call');
  const r = t.hand.result;
  assert.deepEqual(r.showOrder, [0]);
  assert.deepEqual(r.mucked, [1]);
  assert.equal(r.hands[1], undefined);
  assert.deepEqual(t.view('p0').seats[1].cards, ['??', '??'], 'mucked cards stay hidden');
});

test('showdown: with no river bet the first player left of the button shows first', () => {
  const t = makeTable([1000, 1000], { deckFactory: rigged(AA_VS_72) });
  t.startHand();
  finish(t);
  // Heads-up the big blind (seat 1) is left of the button. It shows, then seat 0 beats it.
  assert.deepEqual(t.hand.result.showOrder, [1, 0]);
  assert.deepEqual(t.hand.result.mucked, []);
});

test('all-in showdown: every hand is shown (TDA 17)', () => {
  const t = makeTable([1000, 1000], { deckFactory: rigged(AA_VS_72) });
  t.startHand();
  play(t, 'allin');
  play(t, 'call');
  assert.deepEqual(t.hand.result.showOrder.sort(), [0, 1]);
  assert.deepEqual(t.view('p0').seats[1].cards, ['7c', '2d']);
});

test('a winner who was not called may show their cards after the hand', () => {
  const t = makeTable([1000, 1000]);
  t.startHand();
  play(t, 'raise', 30);
  play(t, 'fold');
  assert.deepEqual(t.view('p1').seats[0].cards, ['??', '??']);
  t.showCards('p0');
  assert.notEqual(t.view('p1').seats[0].cards[0], '??');
});

// ---------- fuzz across structures with players coming and going ----------

for (const structure of ['nl', 'pl', 'fl']) {
  test(`fuzz (${structure}): 1500 hands with players leaving, joining and sitting out keep chips right`, () => {
    let seed = 777 + structure.length;
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
    const n = 6;
    const t = new Table({ smallBlind: 5, bigBlind: 10, maxSeats: n, structure, rng: rnd });
    for (let i = 0; i < 4; i++) t.sit(i, { id: 'p' + i, name: 'P' + i, stack: 300 });
    let nextId = 10;
    let lastBB = -1;
    for (let k = 0; k < 1500; k++) {
      // Between hands: rebuy, and now and then someone leaves, joins, posts or sits out.
      for (const s of t.seats) if (s && s.stack === 0) s.stack = 300;
      const r = rnd();
      const occupied = t.seats.map((s, i) => (s ? i : -1)).filter((i) => i >= 0);
      if (r < 0.05 && occupied.length > 2) t.leave(t.seats[occupied[Math.floor(rnd() * occupied.length)]].id);
      else if (r < 0.12 && t.firstEmptySeat() >= 0) {
        const pid = 'p' + nextId++;
        t.sit(t.firstEmptySeat(), { id: pid, name: pid, stack: 300 });
        if (rnd() < 0.5) t.setPostBB(pid, true);
      } else if (r < 0.15 && occupied.length > 2) t.sitOut(t.seats[occupied[0]].id);
      else if (r < 0.2) for (const s of t.seats) if (s && s.sittingOut) t.sitIn(s.id);
      if (!t.canStartHand()) continue;
      // Seats of players who left mid-hand are freed (with their chips) when the next hand starts.
      t.seats = t.seats.map((s) => (s && s.leaving ? null : s));
      const before = t.seats.reduce((a, s) => a + (s ? s.stack : 0), 0);
      t.startHand();
      const h = t.hand;
      assert.ok(h.players.has(h.bbSeat), 'the big blind is dealt in');
      if (h.players.size === 2) assert.equal(h.sbSeat, t.button);
      if (h.players.size >= 3 && lastBB >= 0 && h.players.has(lastBB)) assert.notEqual(h.bbSeat, lastBB, 'big blind twice in a row');
      lastBB = h.bbSeat;
      let guard = 0;
      while (!t.isHandOver()) {
        assert.ok(guard++ < 300, 'hand did not finish');
        const seat = h.toAct;
        const legal = t.legalActions(seat);
        assert.ok(legal, 'the player to act has legal actions');
        if (structure === 'fl' && legal.canRaise) assert.equal(legal.minRaiseTo, legal.maxRaiseTo);
        if (structure === 'pl' && legal.canRaise) {
          const potLimit = h.currentBet + t.potForLimit() + (h.currentBet - h.players.get(seat).streetBet);
          assert.ok(legal.maxRaiseTo <= Math.max(legal.minRaiseTo, potLimit));
        }
        const x = rnd();
        const pid = t.seats[seat].id;
        if (legal.canRaise && x < 0.25) {
          const to = legal.minRaiseTo + Math.floor(rnd() * (legal.maxRaiseTo - legal.minRaiseTo + 1));
          t.act(pid, { type: 'raise', amount: to });
        } else if (legal.canRaise && x < 0.3) t.act(pid, { type: 'allin' });
        else if (legal.toCall > 0 && x < 0.45) t.act(pid, { type: 'fold' });
        else if (x < 0.47) t.leave(pid);
        else t.act(pid, { type: legal.toCall > 0 ? 'call' : 'check' });
        assert.equal(chipsOnTable(t), before);
      }
      const after = t.seats.reduce((a, s) => a + (s ? s.stack : 0), 0);
      assert.equal(after, before, `chips changed in hand ${k}`);
      assert.ok(t.seats.every((s) => !s || s.stack >= 0));
    }
  });
}
