"use client";

// Talks to the game server on Cloudflare: HTTP to create a table, one WebSocket per table to play.
// Set NEXT_PUBLIC_SERVER_URL in Vercel to the Worker's address, e.g. https://poker-experiment.<you>.workers.dev
export const SERVER_URL = (process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:8787").replace(/\/$/, "");
const WS_URL = SERVER_URL.replace(/^http/, "ws");

export type Ack = { ok: boolean; error?: string; code?: string; playerId?: string; token?: string };

type Listener<S> = {
  onState: (state: S) => void;
  onStatus: (connected: boolean) => void;
};

type Conn = {
  code: string;
  ws: WebSocket | null;
  listener: Listener<unknown>;
  pending: Map<number, (a: Ack) => void>;
  openWaiters: Array<() => void>;
  nextId: number;
  stopped: boolean;
  retryMs: number;
  retryTimer: ReturnType<typeof setTimeout> | null;
  pingTimer: ReturnType<typeof setInterval> | null;
};

let current: Conn | null = null;

function connect(c: Conn) {
  if (c.stopped) return;
  const ws = new WebSocket(`${WS_URL}/ws/${c.code}`);
  c.ws = ws;
  ws.onopen = () => {
    c.retryMs = 1000;
    c.openWaiters.splice(0).forEach((w) => w());
    // Keep the connection busy so idle proxies don't drop it.
    c.pingTimer = setInterval(() => sendRaw(c, "ping", {}), 25000);
    c.listener.onStatus(true);
  };
  ws.onmessage = (ev) => {
    let msg: Ack & { type?: string; state?: unknown; re?: number | null };
    try {
      msg = JSON.parse(String(ev.data));
    } catch {
      return;
    }
    if (msg.type === "state" && msg.state) c.listener.onState(msg.state);
    if (msg.re != null && c.pending.has(msg.re)) {
      c.pending.get(msg.re)!(msg);
      c.pending.delete(msg.re);
    }
  };
  ws.onclose = () => {
    if (c.pingTimer) clearInterval(c.pingTimer);
    c.pingTimer = null;
    c.ws = null;
    for (const resolve of c.pending.values()) resolve({ ok: false, error: "Lost the connection to the table. Reconnecting…" });
    c.pending.clear();
    if (c.stopped) return;
    c.listener.onStatus(false);
    c.retryTimer = setTimeout(() => connect(c), c.retryMs);
    c.retryMs = Math.min(c.retryMs * 2, 8000);
  };
}

function sendRaw(c: Conn, type: string, payload: Record<string, unknown>): Promise<Ack> {
  return new Promise((resolve) => {
    if (!c.ws || c.ws.readyState !== WebSocket.OPEN) return resolve({ ok: false, error: "Not connected to the table yet." });
    const id = c.nextId++;
    c.pending.set(id, resolve);
    c.ws.send(JSON.stringify({ id, type, payload }));
    setTimeout(() => {
      if (c.pending.has(id)) {
        c.pending.delete(id);
        resolve({ ok: false, error: "The game server did not answer. Try again." });
      }
    }, 15000);
  });
}

// Opens (and keeps reopening) the connection to one table. Returns a function that closes it.
export function openTable<S>(code: string, listener: Listener<S>): () => void {
  if (current) closeTable(current);
  const c: Conn = {
    code,
    ws: null,
    listener: listener as Listener<unknown>,
    pending: new Map(),
    openWaiters: [],
    nextId: 1,
    stopped: false,
    retryMs: 1000,
    retryTimer: null,
    pingTimer: null,
  };
  current = c;
  connect(c);
  return () => closeTable(c);
}

function closeTable(c: Conn) {
  c.stopped = true;
  if (c.retryTimer) clearTimeout(c.retryTimer);
  if (c.pingTimer) clearInterval(c.pingTimer);
  c.ws?.close();
  if (current === c) current = null;
}

// Sends a request to the open table and waits for its answer.
export async function call(type: string, payload: Record<string, unknown> = {}): Promise<Ack> {
  const c = current;
  if (!c) return { ok: false, error: "Not at a table." };
  if (!c.ws || c.ws.readyState !== WebSocket.OPEN) {
    const opened = await new Promise<boolean>((resolve) => {
      const t = setTimeout(() => resolve(false), 10000);
      c.openWaiters.push(() => {
        clearTimeout(t);
        resolve(true);
      });
    });
    if (!opened) return { ok: false, error: "Can't reach the game server right now. Try again." };
  }
  return sendRaw(c, type, payload);
}

export async function createTable(name: string, settings: Record<string, number | string>): Promise<Ack> {
  try {
    const res = await fetch(`${SERVER_URL}/api/tables`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, settings }),
    });
    return (await res.json()) as Ack;
  } catch {
    return { ok: false, error: "Can't reach the game server right now. Try again." };
  }
}

// Remember who you are at each table so a refresh or a dropped phone connection rejoins your seat.
export function saveIdentity(code: string, token: string, name: string) {
  localStorage.setItem(`poker:${code}`, JSON.stringify({ token, name }));
  localStorage.setItem("poker:name", name);
}

export function loadIdentity(code: string): { token?: string; name?: string } {
  try {
    return JSON.parse(localStorage.getItem(`poker:${code}`) || "{}");
  } catch {
    return {};
  }
}

export function lastName(): string {
  return (typeof window !== "undefined" && localStorage.getItem("poker:name")) || "";
}
