'use strict';
// One TableHost runs one table. On Cloudflare it lives inside a Durable Object (worker.mjs);
// in tests it runs in plain Node with fake sockets and an in-memory store.
//
// Wire protocol (JSON text frames):
//   client -> server  { id, type, payload }           e.g. { id: 3, type: "action", payload: { type: "call" } }
//   server -> client  { re: id, ok, error?, ... }     the answer to request `id`
//   server -> client  { type: "state", state }        pushed whenever the table changes
// Request types: join, seat:take {seat, buyIn}, seat:leave, seat:out, seat:back, seat:post {on},
// chips:add {amount}, rebuy {amount}, cards:show, bot:add, bot:remove, game:start, game:pause,
// action {type, amount}, chat, ping.
const { Room, cleanSettings } = require('./room');

const SNAPSHOT_KEY = 'room';
const IDLE_DELETE_MS = 7 * 24 * 60 * 60 * 1000; // forget a table nobody has opened for a week
const MAX_EVENTS_PER_SECOND = 10;
const MAX_FRAME_BYTES = 4096;

class TableHost {
  // storage: { get(key), put(key, value), deleteAll(), setAlarm(ms), deleteAlarm() }
  constructor({ storage, roomOptions = {} }) {
    this.storage = storage;
    this.roomOptions = roomOptions;
    this.room = null;
    this.sockets = new Map(); // socket -> { playerId, windowStart, count }
    this.saveQueued = false;
  }

  async load() {
    const snap = await this.storage.get(SNAPSHOT_KEY);
    if (snap && snap.v === 1) this.room = Room.fromSnapshot(snap, this.options());
    return !!this.room;
  }

  options() {
    return { ...this.roomOptions, onChange: () => this.broadcast(), onSave: () => this.queueSave() };
  }

  exists() {
    return !!this.room;
  }

  // Creates the table and its first member (the host). Returns null if the code is taken.
  async create(code, settings, name) {
    if (this.room) return null;
    this.room = new Room(code, cleanSettings(settings), this.options());
    const { member, token } = this.room.join(name, null);
    await this.save();
    await this.storage.setAlarm(Date.now() + IDLE_DELETE_MS);
    return { code, playerId: member.id, token };
  }

  // ---------- sockets ----------
  accept(socket) {
    this.sockets.set(socket, { playerId: null, windowStart: 0, count: 0 });
    // Someone is here, so the idle clean-up waits.
    Promise.resolve(this.storage.deleteAlarm()).catch(() => {});
  }

  async closed(socket) {
    const meta = this.sockets.get(socket);
    this.sockets.delete(socket);
    if (meta && meta.playerId && this.room) this.room.setConnected(meta.playerId, -1);
    if (this.sockets.size === 0) {
      await this.save();
      await this.storage.setAlarm(Date.now() + IDLE_DELETE_MS);
    }
  }

  send(socket, msg) {
    try {
      socket.send(JSON.stringify(msg));
    } catch {
      // The socket is gone; its close event will clean up.
    }
  }

  message(socket, raw) {
    const meta = this.sockets.get(socket);
    if (!meta) return;
    let msg;
    try {
      if (typeof raw !== 'string' || raw.length > MAX_FRAME_BYTES) throw new Error('bad frame');
      msg = JSON.parse(raw);
      if (!msg || typeof msg !== 'object') throw new Error('bad frame');
    } catch {
      return this.send(socket, { re: null, ok: false, error: 'Could not read that message.' });
    }
    const reply = (payload) => this.send(socket, { re: msg.id ?? null, ...payload });
    if (msg.type === 'ping') return reply({ ok: true });

    const now = Date.now();
    if (now - meta.windowStart > 1000) {
      meta.windowStart = now;
      meta.count = 0;
    }
    if (++meta.count > MAX_EVENTS_PER_SECOND) return reply({ ok: false, error: 'slow down' });

    const r = this.room;
    if (!r) return reply({ ok: false, error: 'That table code does not exist. It may have closed.' });

    const p = msg.payload && typeof msg.payload === 'object' ? msg.payload : {};
    try {
      if (msg.type === 'join') {
        const { member, token } = r.join(p.name ?? msg.name, p.token || msg.token || null);
        if (meta.playerId && meta.playerId !== member.id) r.setConnected(meta.playerId, -1);
        if (meta.playerId !== member.id) {
          meta.playerId = member.id;
          r.setConnected(member.id, +1);
        }
        reply({ ok: true, code: r.code, playerId: member.id, token });
        return this.send(socket, { type: 'state', state: r.viewFor(member.id) });
      }
      const id = meta.playerId;
      if (!id) return reply({ ok: false, error: 'join the table first' });
      switch (msg.type) {
        case 'seat:take': r.sit(id, Number.isInteger(p.seat) ? p.seat : undefined, p.buyIn); break;
        case 'seat:leave': r.standUp(id); break;
        case 'seat:out': r.sitOutSelf(id); break;
        case 'seat:back': r.sitBack(id); break;
        case 'seat:post': r.setPostBB(id, p.on !== false); break;
        case 'chips:add': r.addChips(id, p.amount); break;
        case 'cards:show': r.showCards(id); break;
        case 'bot:add': r.addBot(id, p.type); break;
        case 'bot:remove': r.removeBot(id, Number(p.seat)); break;
        case 'game:start': r.start(id); break;
        case 'game:pause': r.pause(id); break;
        case 'action': r.act(id, { type: p.type, amount: p.amount }); break;
        case 'rebuy': r.rebuy(id, p.amount); break;
        case 'chat': r.say(id, p.text); break;
        default: return reply({ ok: false, error: 'unknown request' });
      }
      reply({ ok: true });
    } catch (e) {
      reply({ ok: false, error: e.message || String(e) });
    }
  }

  broadcast() {
    if (!this.room) return;
    for (const [socket, meta] of this.sockets) {
      if (meta.playerId) this.send(socket, { type: 'state', state: this.room.viewFor(meta.playerId) });
    }
  }

  // ---------- storage ----------
  queueSave() {
    if (this.saveQueued) return;
    this.saveQueued = true;
    queueMicrotask(() => {
      this.saveQueued = false;
      this.save().catch(() => {});
    });
  }

  async save() {
    if (this.room) await this.storage.put(SNAPSHOT_KEY, this.room.snapshot());
  }

  // Called by the idle alarm.
  async alarm() {
    if (this.sockets.size > 0) return;
    if (this.room) this.room.destroy();
    this.room = null;
    await this.storage.deleteAll();
  }
}

module.exports = { TableHost, IDLE_DELETE_MS };
