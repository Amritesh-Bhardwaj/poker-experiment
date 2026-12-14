"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { call, getSocket, lastName, loadIdentity, saveIdentity } from "@/lib/socket";

type Legal = {
  canFold: boolean;
  canCheck: boolean;
  toCall: number;
  canRaise: boolean;
  minRaiseTo: number | null;
  maxRaiseTo: number | null;
  isBet: boolean;
};
type Seat = {
  seat: number;
  id: string;
  name: string;
  stack: number;
  isBot: boolean;
  botType: string | null;
  sittingOut: boolean;
  inHand: boolean;
  folded: boolean;
  allIn: boolean;
  streetBet: number;
  cards: string[] | null;
} | null;
type Result = {
  showdown: boolean;
  pots: { amount: number; winners: number[] }[];
  awards: Record<string, number>;
  hands: Record<string, { name: string; best: string[] }>;
};
type State = {
  smallBlind: number;
  bigBlind: number;
  button: number;
  seats: Seat[];
  mySeat: number;
  legal: Legal | null;
  hand: null | {
    id: number;
    street: string;
    board: string[];
    pot: number;
    currentBet: number;
    toAct: number;
    sbSeat: number;
    bbSeat: number;
    log: { seat?: number; action: string; amount?: number }[];
    result: Result | null;
  };
  room: {
    code: string;
    hostId: string;
    running: boolean;
    deadline: number | null;
    settings: { startingStack: number; bigBlind: number; actionSeconds: number; maxSeats: number };
    llmAvailable: boolean;
    llmStats: { decisions: number; fallbacks: number; lastFallback: string | null };
    persistence: boolean;
    members: { id: string; name: string; connected: boolean; isBot: boolean; seat: number }[];
    chat: { name: string; text: string; at: number }[];
  };
  you: { id: string; name: string; isHost: boolean } | null;
};

const SUIT: Record<string, string> = { s: "♠", h: "♥", d: "♦", c: "♣" };

function Card({ c, small }: { c: string; small?: boolean }) {
  if (c === "??") return <span className={`card back${small ? " small" : ""}`} aria-label="hidden card" />;
  const red = c[1] === "h" || c[1] === "d";
  const rank = c[0] === "T" ? "10" : c[0];
  return (
    <span className={`card${red ? " red" : ""}${small ? " small" : ""}`} aria-label={c}>
      {rank}
      {SUIT[c[1]]}
    </span>
  );
}

export default function PokerTable({ code }: { code: string }) {
  const [state, setState] = useState<State | null>(null);
  const [connected, setConnected] = useState(false);
  const [needName, setNeedName] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [raiseChoice, setRaiseChoice] = useState<{ key: string; value: number }>({ key: "", value: 0 });
  const [now, setNow] = useState(() => Date.now());
  const [chatText, setChatText] = useState("");
  const [copied, setCopied] = useState(false);

  const join = useCallback(
    async (displayName: string) => {
      const id = loadIdentity(code);
      const res = await call("room:join", { code, name: displayName, token: id.token });
      if (!res.ok) return setError(res.error || "Could not join.");
      if (res.token) saveIdentity(code, res.token, displayName);
      setError("");
    },
    [code],
  );

  useEffect(() => {
    const s = getSocket();
    const onState = (st: State) => setState(st);
    const onConnect = () => {
      setConnected(true);
      const id = loadIdentity(code);
      const n = id.name || lastName();
      if (n) join(n);
      else setNeedName(true);
    };
    const onDisconnect = () => setConnected(false);
    s.on("state", onState);
    s.on("connect", onConnect);
    s.on("disconnect", onDisconnect);
    if (s.connected) onConnect();
    return () => {
      s.off("state", onState);
      s.off("connect", onConnect);
      s.off("disconnect", onDisconnect);
    };
  }, [code, join]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, []);

  const legal = state?.legal || null;
  const myTurn = !!(state?.hand && legal && state.hand.toAct === state.mySeat && state.hand.street !== "done");
  // The raise slider resets to the minimum each new decision.
  const decisionKey = `${state?.hand?.id}-${state?.hand?.street}-${legal?.minRaiseTo}`;
  const raiseTo = raiseChoice.key === decisionKey ? raiseChoice.value : legal?.minRaiseTo || 0;
  const setRaiseTo = (value: number) => setRaiseChoice({ key: decisionKey, value });

  const send = async (event: string, payload: Record<string, unknown> = {}) => {
    const res = await call(event, payload);
    if (!res.ok) setError(res.error || "That didn't work.");
    else setError("");
  };

  // Seats laid out around an oval, rotated so you sit at the bottom.
  const positions = useMemo(() => {
    if (!state) return [];
    const n = state.seats.length;
    const anchor = state.mySeat >= 0 ? state.mySeat : 0;
    return state.seats.map((_, i) => {
      const angle = Math.PI / 2 + ((i - anchor) * 2 * Math.PI) / n;
      return { left: 50 + 43 * Math.cos(angle), top: 50 + 40 * Math.sin(angle) };
    });
  }, [state]);

  if (needName && !state?.you) {
    return (
      <main className="lobby">
        <h1>Join table {code}</h1>
        <label>
          Your name
          <input autoFocus value={name} maxLength={20} onChange={(e) => setName(e.target.value)} />
        </label>
        <button
          className="primary"
          onClick={() => {
            setNeedName(false);
            join(name || "Player");
          }}
        >
          Join
        </button>
        {error && <p className="error">{error}</p>}
      </main>
    );
  }

  if (!state) {
    return (
      <main className="lobby">
        <h1>Table {code}</h1>
        <p className="muted">
          {connected ? "Joining…" : "Connecting to the game server. A free server that was asleep can take about a minute to wake up."}
        </p>
        {error && (
          <p className="error">
            {error} <Link href="/">Back to the lobby</Link>
          </p>
        )}
      </main>
    );
  }

  const { hand, room, you } = state;
  const me = state.mySeat >= 0 ? state.seats[state.mySeat] : null;
  const isHost = !!you?.isHost;
  const seatedCount = state.seats.filter(Boolean).length;
  const pot = hand?.pot || 0;
  const presetTo = (fraction: number) => {
    if (!legal?.canRaise || !hand) return 0;
    const target = hand.currentBet + Math.round(((pot + legal.toCall) * fraction) / state.bigBlind) * state.bigBlind;
    return Math.min(legal.maxRaiseTo!, Math.max(legal.minRaiseTo!, target));
  };
  const secondsLeft = room.deadline ? Math.max(0, Math.ceil((room.deadline - now) / 1000)) : null;
  const result = hand?.street === "done" ? hand.result : null;
  const nameOf = (seat: number) => state.seats[seat]?.name || `Seat ${seat + 1}`;

  return (
    <main className="game">
      <header className="topbar">
        <Link href="/" className="brand">
          Pocket Table
        </Link>
        <span className="code">Table {room.code}</span>
        <button
          onClick={async () => {
            await navigator.clipboard.writeText(window.location.href);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
        >
          {copied ? "Link copied" : "Copy invite link"}
        </button>
        <span className="muted small">
          Blinds {state.smallBlind}/{state.bigBlind} · {connected ? "connected" : "reconnecting…"}
        </span>
      </header>

      <section className="felt-wrap">
        <div className="felt">
          <div className="center">
            <div className="board">
              {hand?.board.map((c) => <Card key={c} c={c} />)}
              {hand && Array.from({ length: 5 - hand.board.length }).map((_, i) => <span key={i} className="card slot" />)}
            </div>
            <div className="pot">{hand ? `Pot ${pot}` : room.running ? "Waiting for players" : "Waiting for the host to start"}</div>
            {result && (
              <div className="result">
                {result.pots.map((p, i) => (
                  <div key={i}>
                    {p.winners.map(nameOf).join(" & ")} {p.winners.length > 1 ? "split" : "wins"} {p.amount}
                    {result.showdown && result.hands[p.winners[0]] ? ` with ${result.hands[p.winners[0]].name}` : ""}
                  </div>
                ))}
              </div>
            )}
          </div>

          {state.seats.map((s, i) => {
            const pos = positions[i];
            const acting = hand && hand.street !== "done" && hand.toAct === i;
            if (!s) {
              return (
                <div key={i} className="seat empty" style={{ left: `${pos.left}%`, top: `${pos.top}%` }}>
                  {!me && (
                    <button onClick={() => send("seat:take", { seat: i })} className="sit">
                      Sit here
                    </button>
                  )}
                </div>
              );
            }
            return (
              <div
                key={i}
                className={`seat${acting ? " acting" : ""}${s.folded ? " folded" : ""}${i === state.mySeat ? " me" : ""}`}
                style={{ left: `${pos.left}%`, top: `${pos.top}%` }}
              >
                <div className="cards">{s.cards?.map((c, k) => <Card key={k} c={c} small />)}</div>
                <div className="nameplate">
                  <strong>
                    {s.name}
                    {s.isBot ? (s.botType === "llm" ? " · LLM" : " · AI") : ""}
                  </strong>
                  <span>{s.stack}</span>
                </div>
                <div className="tags">
                  {state.button === i && <span className="dealer">D</span>}
                  {s.allIn && <span className="tag">all-in</span>}
                  {s.sittingOut && <span className="tag">away</span>}
                  {acting && secondsLeft !== null && <span className="tag">{secondsLeft}s</span>}
                  {result?.hands[i] && <span className="tag">{result.hands[i].name}</span>}
                </div>
                {s.streetBet > 0 && hand?.street !== "done" && <div className="bet">{s.streetBet}</div>}
                {isHost && s.isBot && (
                  <button className="tiny" onClick={() => send("bot:remove", { seat: i })}>
                    remove
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="controls">
        {myTurn && legal ? (
          <div className="actions">
            {legal.canFold && (
              <button className="danger" onClick={() => send("action", { type: "fold" })}>
                Fold
              </button>
            )}
            {legal.canCheck ? (
              <button onClick={() => send("action", { type: "check" })}>Check</button>
            ) : (
              <button onClick={() => send("action", { type: "call" })}>Call {legal.toCall}</button>
            )}
            {legal.canRaise && (
              <div className="raise">
                <input
                  type="range"
                  min={legal.minRaiseTo!}
                  max={legal.maxRaiseTo!}
                  step={1}
                  value={raiseTo}
                  onChange={(e) => setRaiseTo(Number(e.target.value))}
                />
                <input
                  type="number"
                  className="amount"
                  min={legal.minRaiseTo!}
                  max={legal.maxRaiseTo!}
                  value={raiseTo}
                  onChange={(e) => setRaiseTo(Number(e.target.value))}
                />
                <button onClick={() => setRaiseTo(presetTo(0.5))}>½ pot</button>
                <button onClick={() => setRaiseTo(presetTo(1))}>Pot</button>
                <button onClick={() => setRaiseTo(legal.maxRaiseTo!)}>All-in</button>
                <button className="primary" onClick={() => send("action", { type: "raise", amount: raiseTo })}>
                  {legal.isBet ? "Bet" : "Raise to"} {raiseTo}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="muted">
            {hand && hand.street !== "done" && hand.toAct >= 0 ? `Waiting for ${nameOf(hand.toAct)}…` : me ? "Waiting for the next hand…" : "Pick an empty seat to play, or watch."}
          </div>
        )}

        <div className="mine">
          {me && me.stack === 0 && (!hand || hand.street === "done" || !me.inHand) && (
            <button onClick={() => send("rebuy")}>Rebuy {room.settings.startingStack} play chips</button>
          )}
          {me?.sittingOut && <button onClick={() => send("seat:back")}>I&apos;m back</button>}
          {me && <button onClick={() => send("seat:leave")}>Leave seat</button>}
        </div>

        {isHost && (
          <div className="host">
            <span className="muted small">Host</span>
            {room.running ? (
              <button onClick={() => send("game:pause")}>Pause after this hand</button>
            ) : (
              <button className="primary" disabled={seatedCount < 2} onClick={() => send("game:start")}>
                Start dealing
              </button>
            )}
            <button onClick={() => send("bot:add", { type: "equity" })}>Add AI (equity bot)</button>
            <button
              onClick={() => send("bot:add", { type: "llm" })}
              title={room.llmAvailable ? "Uses the server's LLM key" : "No LLM key on the server: this seat will play as the equity bot"}
            >
              Add gpt-oss{room.llmAvailable ? "" : " (no key yet)"}
            </button>
            {room.llmStats.decisions + room.llmStats.fallbacks > 0 && (
              <span className="muted small">
                LLM decided {room.llmStats.decisions}, fell back {room.llmStats.fallbacks}
                {room.llmStats.lastFallback ? ` (last: ${room.llmStats.lastFallback})` : ""}
              </span>
            )}
          </div>
        )}
        {error && <p className="error">{error}</p>}
      </section>

      <section className="side">
        <div className="log">
          <h3>Hand {hand?.id ?? "-"}</h3>
          {hand?.log.map((e, i) => (
            <div key={i} className="small">
              {e.seat !== undefined ? nameOf(e.seat) + " " : ""}
              {e.action}
              {e.amount ? ` ${e.amount}` : ""}
            </div>
          ))}
        </div>
        <div className="chat">
          <h3>Chat</h3>
          {room.chat.map((m, i) => (
            <div key={i} className="small">
              <strong>{m.name}:</strong> {m.text}
            </div>
          ))}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (chatText.trim()) send("chat", { text: chatText });
              setChatText("");
            }}
          >
            <input value={chatText} maxLength={200} onChange={(e) => setChatText(e.target.value)} placeholder="Say something" />
          </form>
        </div>
      </section>
    </main>
  );
}
