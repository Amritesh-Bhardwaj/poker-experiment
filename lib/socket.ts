"use client";

import { io, Socket } from "socket.io-client";

// Where the game server lives. Set NEXT_PUBLIC_SERVER_URL in Vercel to your Render URL.
export const SERVER_URL = process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:4000";

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io(SERVER_URL, {
      transports: ["websocket"],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 90000, // free hosts can take about a minute to wake up
    });
  }
  return socket;
}

export type Ack = { ok: boolean; error?: string; code?: string; playerId?: string; token?: string };

export function call(event: string, payload: Record<string, unknown> = {}): Promise<Ack> {
  return new Promise((resolve) => {
    getSocket()
      .timeout(90000)
      .emit(event, payload, (err: Error | null, res: Ack) => {
        if (err) resolve({ ok: false, error: "The game server did not answer. It may still be waking up, try again." });
        else resolve(res);
      });
  });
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
