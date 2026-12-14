// Cloudflare entry point. The Worker routes requests; each table is one Durable Object
// (PokerTable) found by its 6-character code, so everyone at a table talks to the same object.
//
//   GET  /health                 -> { ok: true }
//   POST /api/tables             -> creates a table: { name, settings } -> { ok, code, playerId, token }
//   GET  /api/tables/:code       -> { exists }
//   GET  /ws/:code  (WebSocket)  -> the table's live connection (see host.js for the protocol)
import { DurableObject } from 'cloudflare:workers';
import hostModule from './host.js';
import roomModule from './room.js';
import llmModule from './bots/llm.js';

const { TableHost } = hostModule;
const { newCode } = roomModule;
const CODE_RE = /^[A-HJ-NP-Z2-9]{6}$/;

function allowedOrigin(env, origin) {
  const list = String(env.CLIENT_ORIGIN || '*').split(',').map((s) => s.trim()).filter(Boolean);
  if (list.includes('*')) return origin || '*';
  return origin && list.includes(origin) ? origin : null;
}

function corsHeaders(env, request) {
  const origin = allowedOrigin(env, request.headers.get('origin'));
  const h = { 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type', vary: 'origin' };
  if (origin) h['access-control-allow-origin'] = origin;
  return h;
}

const json = (body, status, headers) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = corsHeaders(env, request);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    if (url.pathname === '/' || url.pathname === '/health') {
      return json({ ok: true, service: 'pocket-table', llm: !!env.LLM_API_KEY }, 200, cors);
    }

    if (url.pathname === '/api/tables' && request.method === 'POST') {
      if (!cors['access-control-allow-origin']) return json({ ok: false, error: 'origin not allowed' }, 403, cors);
      let body = {};
      try {
        body = await request.json();
      } catch {
        // empty body is fine
      }
      for (let attempt = 0; attempt < 5; attempt++) {
        const code = newCode();
        const stub = env.TABLES.get(env.TABLES.idFromName(code));
        const res = await stub.fetch('https://table/create', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ code, name: body.name, settings: body.settings }),
        });
        if (res.status === 409) continue; // code already used, try another
        return json(await res.json(), res.status, cors);
      }
      return json({ ok: false, error: 'Could not find a free table code, try again.' }, 503, cors);
    }

    const m = url.pathname.match(/^\/(api\/tables|ws)\/([^/]+)$/);
    if (m) {
      const code = m[2].toUpperCase();
      if (!CODE_RE.test(code)) return json({ ok: false, error: 'bad table code' }, 400, cors);
      const stub = env.TABLES.get(env.TABLES.idFromName(code));
      if (m[1] === 'ws') {
        if (request.headers.get('upgrade') !== 'websocket') return json({ ok: false, error: 'expected a WebSocket' }, 426, cors);
        if (!allowedOrigin(env, request.headers.get('origin'))) return new Response('origin not allowed', { status: 403 });
        return stub.fetch('https://table/ws', { headers: request.headers });
      }
      const res = await stub.fetch('https://table/exists');
      return json(await res.json(), 200, cors);
    }

    return json({ ok: false, error: 'not found' }, 404, cors);
  },
};

export class PokerTable extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    llmModule.configure(env);
    const store = ctx.storage;
    this.host = new TableHost({
      storage: {
        get: (k) => store.get(k),
        put: (k, v) => store.put(k, v),
        deleteAll: () => store.deleteAll(),
        setAlarm: (ms) => store.setAlarm(ms),
        deleteAlarm: () => store.deleteAlarm(),
      },
    });
    ctx.blockConcurrencyWhile(() => this.host.load());
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/create') {
      const { code, name, settings } = await request.json();
      const made = await this.host.create(code, settings, name);
      if (!made) return json({ ok: false, error: 'taken' }, 409);
      return json({ ok: true, ...made }, 200);
    }
    if (url.pathname === '/exists') return json({ exists: this.host.exists() }, 200);
    if (url.pathname === '/ws') {
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      // Standard (non-hibernating) WebSockets: the table stays in memory while anyone is
      // connected, so its turn timers and AI moves keep running.
      server.accept();
      this.host.accept(server);
      server.addEventListener('message', (ev) => this.host.message(server, ev.data));
      const done = () => this.host.closed(server);
      server.addEventListener('close', done);
      server.addEventListener('error', done);
      return new Response(null, { status: 101, webSocket: client });
    }
    return json({ ok: false, error: 'not found' }, 404);
  }

  async alarm() {
    await this.host.alarm();
  }
}
