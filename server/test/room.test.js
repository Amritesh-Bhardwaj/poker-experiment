'use strict';
// Table settings, buy-in limits and the between-hands rules the room enforces.
const test = require('node:test');
const assert = require('node:assert/strict');
const { Room, cleanSettings } = require('../src/room');

const quiet = { botDelayMs: [100000, 100000], nextHandDelayMs: 100000 };

function room(settings) {
  const r = new Room('ABCDEF', settings, quiet);
  const a = r.join('Asha').member;
  const b = r.join('Ben').member;
  return { r, a, b };
}

test('settings: structure and buy-in limits have sensible defaults and are clamped', () => {
  const nl = cleanSettings({});
  assert.equal(nl.structure, 'nl');
  assert.deepEqual([nl.minBuyIn, nl.maxBuyIn, nl.startingStack], [400, 1000, 1000]);

  const fl = cleanSettings({ structure: 'fl', bigBlind: 20 });
  assert.deepEqual([fl.minBuyIn, fl.maxBuyIn], [400, 2000], 'limit: 20 big blinds is ten big bets');
  assert.equal(cleanSettings({ structure: 'fl', bigBlind: 10, minBuyIn: 50 }).minBuyIn, 200, 'no limit buy-in under ten big bets');
  assert.equal(cleanSettings({ structure: 'nl', bigBlind: 10, minBuyIn: 50 }).minBuyIn, 100, 'no-limit floor is 10 big blinds');

  const odd = cleanSettings({ structure: 'poker', minBuyIn: 5000, maxBuyIn: 300, startingStack: 1 });
  assert.equal(odd.structure, 'nl', 'unknown structures fall back to no-limit');
  assert.ok(odd.minBuyIn <= odd.maxBuyIn);
  assert.ok(odd.startingStack >= odd.minBuyIn && odd.startingStack <= odd.maxBuyIn);

  // Tables saved before buy-in limits existed keep their starting stack as the maximum.
  const old = cleanSettings({ bigBlind: 10, startingStack: 5000 });
  assert.equal(old.maxBuyIn, 5000);
  assert.equal(old.startingStack, 5000);
});

test('buying in is clamped to the table limits', () => {
  const { r, a, b } = room({ bigBlind: 10, minBuyIn: 400, maxBuyIn: 1000 });
  r.sit(a.id, 0, 50);
  r.sit(b.id, 1, 99999);
  assert.equal(r.table.seats[0].stack, 400);
  assert.equal(r.table.seats[1].stack, 1000);
  r.destroy();
});

test('chips can be added between hands, up to the maximum buy-in, but not during a hand', () => {
  const { r, a, b } = room({ bigBlind: 10, minBuyIn: 400, maxBuyIn: 1000 });
  r.sit(a.id, 0, 500);
  r.sit(b.id, 1, 1000);
  r.addChips(a.id, 200);
  assert.equal(r.table.seats[0].stack, 700);
  r.addChips(a.id); // no amount: top up to the maximum
  assert.equal(r.table.seats[0].stack, 1000);
  assert.throws(() => r.addChips(a.id, 10), /maximum buy-in/);
  r.table.seats[1].stack = 500;
  r.table.startHand();
  assert.throws(() => r.addChips(b.id, 10), /between hands/);
  r.destroy();
});

test('a player who leaves and comes back brings their chips back with them', () => {
  const { r, a, b } = room({ bigBlind: 10, minBuyIn: 400, maxBuyIn: 1000 });
  r.sit(a.id, 0, 1000);
  r.sit(b.id, 1, 1000);
  r.table.seats[0].stack = 1800; // say they won a big pot
  r.standUp(a.id);
  r.sit(a.id, 0, 400);
  assert.equal(r.table.seats[0].stack, 1800, 'no leaving and coming back with a smaller stack');
  r.destroy();
});

test('a busted player rebuys within the limits', () => {
  const { r, a, b } = room({ bigBlind: 10, minBuyIn: 400, maxBuyIn: 1000 });
  r.sit(a.id, 0, 1000);
  r.sit(b.id, 1, 1000);
  assert.throws(() => r.rebuy(a.id), /out of chips/);
  r.table.seats[0].stack = 0;
  r.rebuy(a.id, 600);
  assert.equal(r.table.seats[0].stack, 600);
  r.destroy();
});

test('the betting structure reaches the table and survives a restart', () => {
  const { r, a, b } = room({ structure: 'pl', bigBlind: 10 });
  r.sit(a.id, 0);
  r.sit(b.id, 2);
  r.table.startHand();
  while (!r.table.isHandOver()) {
    const legal = r.table.legalActions(r.table.hand.toAct);
    r.table.act(r.table.seats[r.table.hand.toAct].id, { type: legal.canCheck ? 'check' : 'call' });
  }
  const snap = JSON.parse(JSON.stringify(r.snapshot()));
  r.destroy();
  const again = Room.fromSnapshot(snap, quiet);
  assert.equal(again.table.structure, 'pl');
  assert.equal(again.table.bbPos, r.table.bbPos);
  assert.equal(again.table.handCount, 1);
  assert.equal(again.viewFor(a.id).structureName, 'Pot-Limit');
  again.destroy();
});
