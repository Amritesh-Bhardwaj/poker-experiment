'use strict';
// Game server: Express for health checks, Socket.IO for the table.
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');
const { Room, newCode, cleanSettings } = require('./room');
const db = require('./db');

const PORT = Number(process.env.PORT || 4000);
const ROOM_IDLE_MS = Number(process.env.ROOM_IDLE_MINUTES || 120) * 60 * 1000;
// Comma-separated list of allowed web origins, e.g. https://your-app.vercel.app. "*" allows any.
const ORIGINS = (process.env.CLIENT_ORIGIN || '*').split(',').map((s) => s.trim()).filter(Boolean);

function createServer() {
  const app = express();
  const rooms = new Map();
  app.get('/', (_req, res) => res.type('text').send('Poker game server is running.'));
  app.get('/health', (_req, res) => res.json({ ok: true, rooms: rooms.size, persistence: db.enabled() }));
  app.get('/api/rooms/:code', async (req, res) => {
    const code = String(req.params.code).toUpperCase();
    const exists = rooms.has(code) || !!(await db.loadRoom(code));
    res.set('access-control-allow-origin', ORIGINS.includes('*') ? '*' : ORIGINS[0]);
    res.json({ exists });
  });

  const server = http.createServer(app);
  const io = new Server(server, {
    cors: { origin: ORIGINS.includes('*') ? '*' : ORIGINS },
    pingInterval: 20000,
    pingTimeout: 20000,
  });

  const broadcast = (room) => {
    for (const s of io.sockets.adapter.rooms.get(room.code) || []) {
      const socket = io.sockets.sockets.get(s);
      if (socket && socket.data.playerId) socket.emit('state', room.viewFor(socket.data.playerId));
    }
  };

  const makeRoom = (code, settings) => {
    const room = new Room(code, settings, { onChange: broadcast });
    rooms.set(code, room);
    return room;
  };

  async function getRoom(code) {
    code = String(code || '').toUpperCase();
    if (rooms.has(code)) return rooms.get(code);
    const saved = await db.loadRoom(code);
    if (saved) return makeRoom(code, saved.settings);
    return null;
  }

  io.on('connection', (socket) => {
    const reply = (cb, payload) => typeof cb === 'function' && cb(payload);
    const fail = (cb, e) => reply(cb, { ok: false, error: e.message || String(e) });
    const room = () => rooms.get(socket.data.code);
    // Simple flood guard: at most 10 events per second per connection.
    let windowStart = 0;
    let count = 0;
    const throttled = () => {
      const now = Date.now();
      if (now - windowStart > 1000) { windowStart = now; count = 0; }
      return ++count > 10;
    };

    async function enter(r, name, token, cb) {
      let m = null;
      if (token) {
        m = [...r.members.values()].find((x) => x.token === token) || null;
        if (!m) {
          const row = await db.findPlayerByToken(r.code, token);
          if (row) m = r.restore(row, token);
        }
      }
      if (!m) m = r.join(name, null);
      if (socket.data.code && socket.data.code !== r.code) socket.leave(socket.data.code);
      socket.data.code = r.code;
      socket.data.playerId = m.id;
      socket.join(r.code);
      r.setConnected(m.id, +1);
      reply(cb, { ok: true, code: r.code, playerId: m.id, token: m.token });
    }

    socket.on('room:create', async ({ name, settings } = {}, cb) => {
      try {
        let code;
        do code = newCode(); while (rooms.has(code));
        const r = makeRoom(code, cleanSettings(settings));
        await db.saveRoom(code, r.settings);
        await enter(r, name, null, cb);
      } catch (e) { fail(cb, e); }
    });

    socket.on('room:join', async ({ code, name, token } = {}, cb) => {
      try {
        const r = await getRoom(code);
        if (!r) return fail(cb, new Error('That table code does not exist. It may have closed.'));
        await enter(r, name, token, cb);
      } catch (e) { fail(cb, e); }
    });

    const handler = (fn) => (payload = {}, cb) => {
      const r = room();
      if (!r || !socket.data.playerId) return fail(cb, new Error('join a table first'));
      if (throttled()) return fail(cb, new Error('slow down'));
      try {
        fn(r, socket.data.playerId, payload);
        reply(cb, { ok: true });
      } catch (e) { fail(cb, e); }
    };

    socket.on('seat:take', handler((r, id, { seat }) => r.sit(id, Number.isInteger(seat) ? seat : undefined)));
    socket.on('seat:leave', handler((r, id) => r.standUp(id)));
    socket.on('seat:back', handler((r, id) => {
      const s = r.table.seats[r.table.findSeat(id)];
      if (s) { s.sittingOut = false; const m = r.members.get(id); if (m) m.missed = 0; r.changed(); r.schedule(); }
    }));
    socket.on('bot:add', handler((r, id, { type }) => r.addBot(id, type)));
    socket.on('bot:remove', handler((r, id, { seat }) => r.removeBot(id, Number(seat))));
    socket.on('game:start', handler((r, id) => r.start(id)));
    socket.on('game:pause', handler((r, id) => r.pause(id)));
    socket.on('action', handler((r, id, action) => r.act(id, action)));
    socket.on('rebuy', handler((r, id) => r.rebuy(id)));
    socket.on('chat', handler((r, id, { text }) => r.say(id, text)));

    socket.on('disconnect', () => {
      const r = room();
      if (r && socket.data.playerId) r.setConnected(socket.data.playerId, -1);
    });
  });

  // Close rooms nobody has touched for a while.
  const sweeper = setInterval(() => {
    const now = Date.now();
    for (const [code, r] of rooms) {
      const anyone = [...r.members.values()].some((m) => !m.isBot && m.connected > 0);
      if (!anyone && now - r.lastActivity > ROOM_IDLE_MS) { r.destroy(); rooms.delete(code); }
    }
  }, 60 * 1000);
  sweeper.unref();

  return { app, server, io, rooms };
}

if (require.main === module) {
  db.init()
    .then((on) => console.log(on ? 'Postgres persistence on' : 'No DATABASE_URL: rooms live in memory'))
    .catch((e) => console.error('Postgres unavailable, continuing in memory:', e.message))
    .finally(() => {
      const { server } = createServer();
      server.listen(PORT, () => console.log(`Poker server on :${PORT}`));
    });
}

module.exports = { createServer };
