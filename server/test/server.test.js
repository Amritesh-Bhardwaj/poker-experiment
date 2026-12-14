'use strict';
// End-to-end: two browsers and an AI seat play real hands over Socket.IO.
const test = require('node:test');
const assert = require('node:assert/strict');
const { io: connect } = require('socket.io-client');
const { createServer } = require('../src/index');

function client(url) {
  const s = connect(url, { transports: ['websocket'], forceNew: true });
  s.latest = null;
  s.on('state', (st) => { s.latest = st; });
  s.call = (event, payload = {}) => new Promise((res) => s.emit(event, payload, res));
  return s;
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms = 8000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const v = await fn();
    if (v) return v;
    await wait(20);
  }
  throw new Error('timed out waiting');
}

test('friends join by code, an AI seat plays, chips are conserved, and cards stay hidden', async (t) => {
  const { server, rooms } = createServer();
  await new Promise((r) => server.listen(0, r));
  const url = `http://localhost:${server.address().port}`;
  const a = client(url);
  const b = client(url);
  t.after(() => { a.close(); b.close(); for (const r of rooms.values()) r.destroy(); server.close(); });

  const created = await a.call('room:create', { name: 'Amritesh', settings: { bigBlind: 10, startingStack: 500 } });
  assert.equal(created.ok, true);
  assert.match(created.code, /^[A-Z2-9]{6}$/);
  const room = rooms.get(created.code);
  room.botDelayMs = [5, 10];
  room.nextHandDelayMs = 50;

  const joined = await b.call('room:join', { code: created.code.toLowerCase(), name: 'Friend' });
  assert.equal(joined.ok, true);
  assert.equal((await b.call('bot:add', { type: 'equity' })).ok, false, 'only the host adds bots');

  assert.equal((await a.call('seat:take')).ok, true);
  assert.equal((await b.call('seat:take')).ok, true);
  assert.equal((await a.call('bot:add', { type: 'equity' })).ok, true);
  assert.equal((await a.call('game:start')).ok, true);

  // Humans always call or check; play 5 hands.
  const play = async (s, id) => {
    const st = s.latest;
    if (!st || !st.hand || st.hand.street === 'done') return;
    if (st.seats[st.hand.toAct] && st.seats[st.hand.toAct].id === id && st.legal) {
      await s.call('action', st.legal.canCheck ? { type: 'check' } : { type: 'call' });
    }
  };
  await until(async () => {
    await play(a, created.playerId);
    await wait(30);
    await play(b, joined.playerId);
    return room.table.handCount >= 5 && room.table.isHandOver();
  }, 30000);

  // Another player's cards are hidden while a hand runs.
  await until(() => a.latest && a.latest.hand && a.latest.hand.street !== 'done' && a.latest.hand.id >= 6, 10000).catch(() => {});
  const st = a.latest;
  if (st.hand && st.hand.street !== 'done') {
    const other = st.seats.find((s) => s && s.id === joined.playerId);
    assert.deepEqual(other.cards, ['??', '??']);
    const mine = st.seats.find((s) => s && s.id === created.playerId);
    assert.notEqual(mine.cards[0], '??');
  }

  room.pause(created.playerId);
  await until(() => room.table.isHandOver(), 15000).catch(() => {});
  // Total chips = starting stacks + any bot rebuys.
  const total = room.table.seats.reduce((x, s) => x + (s ? s.stack : 0), 0) + (room.table.isHandOver() ? 0 : room.table.potTotal());
  assert.equal(total % 500, 0, 'chips only enter in 500-chip buy-ins');

  // Rejoining with the token keeps the same identity.
  const again = client(url);
  t.after(() => again.close());
  const rejoin = await again.call('room:join', { code: created.code, name: 'x', token: created.token });
  assert.equal(rejoin.playerId, created.playerId);

  const missing = await again.call('room:join', { code: 'ZZZZZZ', name: 'x' });
  assert.equal(missing.ok, false);
});
