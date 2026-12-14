'use strict';
// Drives a TableHost the way the Durable Object does, with fake sockets and an in-memory store.
const test = require('node:test');
const assert = require('node:assert');
const { TableHost } = require('../src/host');

function memoryStore() {
  const data = new Map();
  return {
    data,
    alarm: null,
    async get(k) { return data.has(k) ? structuredClone(data.get(k)) : undefined; },
    async put(k, v) { data.set(k, structuredClone(v)); },
    async deleteAll() { data.clear(); },
    async setAlarm(ms) { this.alarm = ms; },
    async deleteAlarm() { this.alarm = null; },
  };
}

class FakeSocket {
  constructor(host) {
    this.host = host;
    this.sent = [];
    this.nextId = 1;
    this.waiting = new Map();
    this.state = null;
    host.accept(this);
  }
  send(text) {
    const msg = JSON.parse(text);
    this.sent.push(msg);
    if (msg.type === 'state') this.state = msg.state;
    if (msg.re != null && this.waiting.has(msg.re)) {
      this.waiting.get(msg.re)(msg);
      this.waiting.delete(msg.re);
    }
  }
  call(type, extra = {}) {
    const id = this.nextId++;
    return new Promise((resolve) => {
      this.waiting.set(id, resolve);
      this.host.message(this, JSON.stringify({ id, type, ...extra }));
    });
  }
  close() { return this.host.closed(this); }
}

const fast = { botDelayMs: [1, 3], nextHandDelayMs: 20 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms = 15000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await fn()) return;
    await sleep(5);
  }
  throw new Error('timed out');
}
// Once a hand is done the pot has been paid out, so stacks alone hold every chip.
const chips = (st) => st.seats.filter(Boolean).reduce((a, s) => a + s.stack, 0);

test('two players and an AI play several hands over the host protocol', async () => {
  const store = memoryStore();
  const host = new TableHost({ storage: store, roomOptions: fast });
  const made = await host.create('ABCDEF', { bigBlind: 10, startingStack: 500, actionSeconds: 10 }, 'Asha');
  assert.ok(made.token && made.playerId);
  assert.ok(store.alarm, 'an idle clean-up alarm is set at creation');

  const a = new FakeSocket(host);
  assert.equal(store.alarm, null, 'a connection cancels the clean-up alarm');
  const ja = await a.call('join', { name: 'Asha', token: made.token });
  assert.equal(ja.ok, true);
  assert.equal(ja.playerId, made.playerId, 'the creator rejoins as the same player with their token');
  assert.equal(a.state.you.isHost, true);

  const b = new FakeSocket(host);
  const jb = await b.call('join', { name: 'Ben' });
  assert.equal(jb.ok, true);
  assert.notEqual(jb.playerId, made.playerId);
  assert.equal(b.state.you.isHost, false);

  assert.equal((await b.call('bot:add', { payload: { type: 'equity' } })).ok, false, 'only the host adds AI');
  assert.equal((await b.call('game:start')).ok, false, 'only the host starts');
  assert.equal((await a.call('seat:take')).ok, true);
  assert.equal((await b.call('seat:take')).ok, true);
  assert.equal((await a.call('bot:add', { payload: { type: 'equity' } })).ok, true);
  assert.equal((await a.call('nonsense')).ok, false);
  assert.equal((await a.call('game:start')).ok, true);

  // Both humans just check or call until five hands are done.
  const play = async (s) => {
    const st = s.state;
    if (!st || !st.hand || st.hand.street === 'done' || st.hand.toAct !== st.mySeat || !st.legal) return;
    await s.call('action', { payload: st.legal.canCheck ? { type: 'check' } : { type: 'call' } });
  };
  await until(async () => {
    await play(a);
    await play(b);
    const st = a.state;
    // Hidden cards: you never see another live player's hole cards before showdown.
    if (st.hand && st.hand.street !== 'done') {
      st.seats.forEach((s, i) => {
        if (s && i !== st.mySeat) assert.ok(!s.cards || s.cards.every((c) => c === null || c === '??'), 'opponent cards hidden');
      });
    }
    return st.hand && st.hand.id >= 5 && st.hand.street === 'done';
  }, 30000);

  const total = chips(a.state);
  assert.equal(total, 1500, 'chips are conserved across hands');

  // A dropped connection that comes back with its token keeps its seat.
  await b.close();
  const b2 = new FakeSocket(host);
  const jb2 = await b2.call('join', { name: 'Ben', token: jb.token });
  assert.equal(jb2.playerId, jb.playerId);
  assert.ok(b2.state.mySeat >= 0);

  await a.call('game:pause');
  await a.close();
  await b2.close();
  assert.ok(store.alarm, 'the clean-up alarm is set again when everyone leaves');
  host.room.destroy();
});

test('a restarted table restores people, seats and chips from storage', async () => {
  const store = memoryStore();
  const host = new TableHost({ storage: store, roomOptions: fast });
  const made = await host.create('QWERTY', { bigBlind: 10, startingStack: 700 }, 'Host');
  const a = new FakeSocket(host);
  await a.call('join', { token: made.token });
  await a.call('seat:take', { payload: { seat: 3 } });
  await a.call('bot:add', { payload: { type: 'equity' } });
  await a.call('chat', { payload: { text: 'hello' } });
  await a.close();
  const snap = await store.get('room');
  assert.ok(!JSON.stringify(snap).includes(made.token), 'raw rejoin tokens are not stored');

  // A fresh host on the same storage, as after Cloudflare evicts an idle object.
  const again = new TableHost({ storage: store, roomOptions: fast });
  assert.equal(await again.load(), true);
  const a2 = new FakeSocket(again);
  const j = await a2.call('join', { token: made.token });
  assert.equal(j.playerId, made.playerId);
  assert.equal(a2.state.you.isHost, true);
  assert.equal(a2.state.mySeat, 3);
  assert.equal(a2.state.seats[3].stack, 700);
  assert.equal(a2.state.seats.filter(Boolean).length, 2, 'the AI seat came back too');
  assert.equal(a2.state.room.chat.at(-1).text, 'hello');
  await a2.close();
  again.room.destroy();

  await again.alarm();
  assert.equal(store.data.size, 0, 'the idle alarm deletes the table');
});

test('unknown tables, bad frames and flooding are refused', async () => {
  const host = new TableHost({ storage: memoryStore(), roomOptions: fast });
  const s = new FakeSocket(host);
  assert.match((await s.call('join', { name: 'x' })).error, /does not exist/);
  host.message(s, 'not json');
  assert.equal(s.sent.at(-1).ok, false);
  host.message(s, 'x'.repeat(5000));
  assert.equal(s.sent.at(-1).ok, false);

  await host.create('ZZZZZZ', {}, 'H');
  const results = [];
  for (let i = 0; i < 15; i++) results.push(s.call('chat', { payload: { text: 'hi' } }));
  const out = await Promise.all(results);
  assert.ok(out.some((r) => r.error === 'slow down'), 'more than 10 requests a second are refused');
  assert.equal((await s.call('ping')).ok, true, 'pings are never throttled');
  host.room.destroy();
});

test('buy-ins, sitting out, posting and showing cards work over the host protocol', async () => {
  const host = new TableHost({ storage: memoryStore(), roomOptions: { botDelayMs: [100000, 100000], nextHandDelayMs: 100000 } });
  const made = await host.create('PLMNBV', { structure: 'fl', bigBlind: 10, minBuyIn: 200, maxBuyIn: 800 }, 'Host');
  const a = new FakeSocket(host);
  await a.call('join', { token: made.token });
  assert.equal(a.state.structure, 'fl');
  assert.equal(a.state.room.settings.maxBuyIn, 800);
  assert.equal((await a.call('seat:take', { payload: { seat: 0, buyIn: 5000 } })).ok, true);
  assert.equal(a.state.seats[0].stack, 800, 'buy-in capped at the maximum');
  assert.match((await a.call('chips:add', { payload: { amount: 10 } })).error, /maximum buy-in/);
  assert.match((await a.call('seat:post')).error, /already in the game/);
  assert.equal((await a.call('seat:out')).ok, true);
  assert.equal(a.state.seats[0].sittingOut, true);
  assert.equal((await a.call('seat:back')).ok, true);
  assert.equal(a.state.seats[0].sittingOut, false);
  assert.match((await a.call('cards:show')).error, /nothing to show/);
  await a.close();
  host.room.destroy();
});
