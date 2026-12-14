// End-to-end check against a running server: `npm run dev` in one terminal, then
// `npm run smoke` (or `node scripts/smoke.mjs https://poker-experiment.<you>.workers.dev`).
// Creates a table, joins two players over real WebSockets, adds an AI and plays 3 hands.
// If CLIENT_ORIGIN is locked to your site, pass it: SMOKE_ORIGIN=https://your-app.vercel.app
const base = (process.argv[2] || 'http://localhost:8787').replace(/\/$/, '');
const wsBase = base.replace(/^http/, 'ws');
const originHeader = process.env.SMOKE_ORIGIN ? { origin: process.env.SMOKE_ORIGIN } : {};

const health = await (await fetch(`${base}/health`)).json();
console.log('health', health);

const created = await (await fetch(`${base}/api/tables`, {
  method: 'POST',
  headers: { 'content-type': 'application/json', ...originHeader },
  body: JSON.stringify({ name: 'Smoke Host', settings: { bigBlind: 10, startingStack: 400 } }),
})).json();
if (!created.ok) throw new Error('create failed: ' + JSON.stringify(created));
console.log('table', created.code);
console.log('exists', await (await fetch(`${base}/api/tables/${created.code}`)).json());

function player(name, token) {
  const ws = new WebSocket(`${wsBase}/ws/${created.code}`, { headers: originHeader });
  const p = { ws, state: null, waiting: new Map(), id: 1 };
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.type === 'state') p.state = msg.state;
    if (msg.re != null && p.waiting.has(msg.re)) { p.waiting.get(msg.re)(msg); p.waiting.delete(msg.re); }
  });
  p.call = (type, extra = {}) => new Promise((resolve) => {
    const id = p.id++;
    p.waiting.set(id, resolve);
    ws.send(JSON.stringify({ id, type, ...extra }));
  });
  p.ready = new Promise((r) => ws.addEventListener('open', r)).then(() => p.call('join', { name, token }));
  return p;
}

const a = player('Smoke Host', created.token);
const b = player('Smoke Guest');
const [ja, jb] = await Promise.all([a.ready, b.ready]);
if (!ja.ok || !jb.ok || ja.playerId !== created.playerId) throw new Error('join failed');
for (const r of [await a.call('seat:take'), await b.call('seat:take'), await a.call('bot:add', { payload: { type: 'equity' } }), await a.call('game:start')]) {
  if (!r.ok) throw new Error(r.error);
}

const end = Date.now() + 60000;
while (Date.now() < end) {
  for (const p of [a, b]) {
    const st = p.state;
    if (st && st.hand && st.hand.street !== 'done' && st.hand.toAct === st.mySeat && st.legal) {
      await p.call('action', { payload: st.legal.canCheck ? { type: 'check' } : { type: 'call' } });
    }
  }
  const st = a.state;
  if (st && st.hand && st.hand.id >= 3 && st.hand.street === 'done') break;
  await new Promise((r) => setTimeout(r, 50));
}
const st = a.state;
const total = st.seats.filter(Boolean).reduce((x, s) => x + s.stack, 0);
console.log('hands played', st.hand.id, 'street', st.hand.street, 'chips', total);
if (st.hand.id < 3 || total !== 1200) throw new Error('smoke test failed');
await a.call('game:pause');
a.ws.close();
b.ws.close();
console.log('smoke test passed');
