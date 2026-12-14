"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { call, lastName, loadIdentity, openTable, saveIdentity } from "@/lib/socket";
import type { TableState } from "@/lib/types";
import { buyInChoice, logLine, seatPositions, stakesLabel, waitingNote } from "@/lib/poker-ui";
import Card, { CardSlot } from "./Card";
import Seat from "./Seat";
import ActionBar from "./ActionBar";
import BuyInForm from "./BuyInForm";

export default function PokerTable({ code }: { code: string }) {
  const [state, setState] = useState<TableState | null>(null);
  const [connected, setConnected] = useState(false);
  const [needName, setNeedName] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const [chatText, setChatText] = useState("");
  const [copied, setCopied] = useState(false);
  const [pickedSeat, setPickedSeat] = useState<number | null>(null);
  const [addingChips, setAddingChips] = useState(false);

  const join = useCallback(
    async (displayName: string) => {
      const id = loadIdentity(code);
      const res = await call("join", { name: displayName, token: id.token });
      if (!res.ok) return setError(res.error || "Could not join.");
      if (res.token) saveIdentity(code, res.token, displayName);
      setError("");
    },
    [code],
  );

  useEffect(() => {
    return openTable<TableState>(code, {
      onState: (st) => setState(st),
      onStatus: (up) => {
        setConnected(up);
        if (!up) return;
        const id = loadIdentity(code);
        const n = id.name || lastName();
        if (n) join(n);
        else setNeedName(true);
      },
    });
  }, [code, join]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, []);

  const send = async (event: string, payload: Record<string, unknown> = {}) => {
    const res = await call(event, payload);
    if (!res.ok) setError(res.error || "That didn't work.");
    else setError("");
    return res.ok;
  };

  const seatCount = state?.seats.length ?? 0;
  const mySeat = state?.mySeat ?? -1;
  const positions = useMemo(() => seatPositions(seatCount, mySeat), [seatCount, mySeat]);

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
        <p className="muted">{connected ? "Joining…" : "Connecting to the game server…"}</p>
        {error && (
          <p className="error">
            {error} <Link href="/">Back to the lobby</Link>
          </p>
        )}
      </main>
    );
  }

  const { hand, room, you, legal } = state;
  const settings = room.settings;
  const me = mySeat >= 0 ? state.seats[mySeat] : null;
  const isHost = !!you?.isHost;
  const seatedCount = state.seats.filter(Boolean).length;
  const handLive = !!hand && hand.street !== "done";
  const myTurn = !!(handLive && legal && hand!.toAct === mySeat);
  const result = hand?.street === "done" ? hand.result : null;
  const nameOf = (seat: number) => state.seats[seat]?.name || `Seat ${seat + 1}`;
  const clockLeft =
    room.deadline && handLive && settings.actionSeconds
      ? Math.max(0, Math.min(1, (room.deadline - now) / (settings.actionSeconds * 1000)))
      : null;
  const secondsLeft = room.deadline && handLive ? Math.max(0, Math.ceil((room.deadline - now) / 1000)) : null;

  // Showdown details: who won what, which cards made the winning hand, who mucked.
  const winners = new Set<number>(result?.pots.flatMap((p) => p.winners) ?? []);
  const winningCards = new Set<string>();
  if (result?.showdown && result.pots[0]) {
    for (const w of result.pots[0].winners) result.hands[w]?.best.forEach((c) => winningCards.add(c));
  }
  const mucked = new Set<number>(result?.mucked ?? []);
  const shown = new Set<number>(result?.showOrder ?? []);
  hand?.log.forEach((e) => {
    if (e.seat !== undefined && e.action.startsWith("shows")) shown.add(e.seat);
  });
  const canShow = !!(result && me?.inHand && !shown.has(mySeat));

  const myMember = room.members.find((m) => m.id === you?.id);
  const choice = buyInChoice(settings, myMember?.bank);
  const betweenHands = !handLive || !me?.inHand;

  const sitDown = async (seat: number, buyIn: number) => {
    if (await send("seat:take", { seat, buyIn })) setPickedSeat(null);
  };

  return (
    <main className="game">
      <header className="topbar">
        <Link href="/" className="brand">
          Pocket Table
        </Link>
        <span className="game-name">{stakesLabel(state.structure, state.smallBlind, state.bigBlind)}</span>
        {state.structure === "fl" && state.raiseCap ? <span className="muted small">Bet and {state.raiseCap - 1} raises per round</span> : null}
        <span className="muted small">
          Buy-in {settings.minBuyIn}–{settings.maxBuyIn}
        </span>
        <span className="spacer" />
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
        <span className={`dot${connected ? " on" : ""}`} title={connected ? "Connected" : "Reconnecting"} />
      </header>

      <section className="felt-wrap">
        <div className="felt">
          <div className="felt-logo" aria-hidden="true">
            Pocket Table
          </div>
          <div className="center">
            <div className="pot">
              {hand ? (
                <>
                  Pot <strong>{hand.pot.toLocaleString("en-US")}</strong>
                </>
              ) : room.running ? (
                "Waiting for players"
              ) : (
                "Waiting for the host to start"
              )}
            </div>
            <div className="board">
              {hand?.board.map((c) => <Card key={c} code={c} highlight={winningCards.has(c)} />)}
              {hand && Array.from({ length: 5 - hand.board.length }).map((_, i) => <CardSlot key={i} />)}
            </div>
            {result && (
              <div className="result" role="status">
                {result.pots.map((p, i) => (
                  <div key={i}>
                    {result.pots.length > 1 ? (i === 0 ? "Main pot: " : `Side pot ${i}: `) : ""}
                    <strong>{p.winners.map(nameOf).join(" & ")}</strong> {p.winners.length > 1 ? "split" : "wins"} {p.amount}
                    {result.showdown && result.hands[p.winners[0]] ? ` with ${result.hands[p.winners[0]].name}` : ""}
                  </div>
                ))}
              </div>
            )}
          </div>

          {state.seats.map((s, i) => {
            const pos = positions[i];
            const acting = handLive && hand!.toAct === i;
            const style = { left: `${pos.left}%`, top: `${pos.top}%` };
            if (!s) {
              return (
                <div key={i} className="seat-spot empty" style={style}>
                  {!me && (
                    <button onClick={() => setPickedSeat(i)} className={`sit${pickedSeat === i ? " active" : ""}`}>
                      Sit here
                    </button>
                  )}
                </div>
              );
            }
            const betStyle = { left: `${50 + (pos.left - 50) * 0.58}%`, top: `${50 + (pos.top - 50) * 0.55}%` };
            return (
              <div key={i}>
                <div className="seat-spot" style={style}>
                  <Seat
                    seat={s}
                    isMe={i === mySeat}
                    acting={acting}
                    isButton={state.button === i}
                    blind={hand && handLive ? (hand.sbSeat === i ? "SB" : hand.bbSeat === i ? "BB" : null) : null}
                    timeLeft={acting ? clockLeft : null}
                    handName={result?.hands[i]?.name ?? null}
                    winner={winners.has(i)}
                    mucked={mucked.has(i)}
                    winningCards={winningCards}
                    canRemove={isHost && s.isBot}
                    onRemove={() => send("bot:remove", { seat: i })}
                  />
                </div>
                {s.streetBet > 0 && handLive && (
                  <div className="bet" style={betStyle}>
                    <span className="chip-icon" aria-hidden="true" />
                    {s.streetBet}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="controls">
        {myTurn && legal && hand ? (
          <div className="turn">
            <div className="turn-head">
              <strong>Your turn</strong>
              {secondsLeft !== null && <span className="muted small">{secondsLeft}s</span>}
            </div>
            <ActionBar legal={legal} hand={hand} onAct={(type, amount) => send("action", { type, amount })} />
          </div>
        ) : (
          <div className="muted">
            {waitingNote({
              handLive,
              toActName: handLive && hand!.toAct >= 0 ? nameOf(hand!.toAct) : null,
              seated: !!me,
              waitBB: !!me?.waitBB,
              postBB: !!me?.postBB,
              sittingOut: !!me?.sittingOut,
              running: room.running,
            })}
          </div>
        )}

        {!me && pickedSeat !== null && !state.seats[pickedSeat] && (
          <BuyInForm
            key={pickedSeat}
            title={choice.fixed ? `Sit in seat ${pickedSeat + 1}` : `Buy in at seat ${pickedSeat + 1}`}
            min={choice.fixed ? choice.amount : choice.min}
            max={choice.fixed ? choice.amount : choice.max}
            initial={choice.amount}
            confirmLabel="Sit down with"
            note={
              choice.fixed
                ? "You left this table with these chips, so you come back with them."
                : handLive || room.running
                  ? "You'll be dealt in when the big blind reaches you, or you can post a big blind to play sooner."
                  : undefined
            }
            onConfirm={(amount) => sitDown(pickedSeat, amount)}
            onCancel={() => setPickedSeat(null)}
          />
        )}

        {me && (
          <div className="mine">
            {me.waitBB && !me.sittingOut && (
              <label className="toggle">
                <input type="checkbox" checked={me.postBB} onChange={(e) => send("seat:post", { on: e.target.checked })} />
                Post a big blind to play next hand
              </label>
            )}
            {canShow && <button onClick={() => send("cards:show")}>Show my cards</button>}
            {me.stack > 0 && me.stack < settings.maxBuyIn && betweenHands && !addingChips && (
              <button onClick={() => setAddingChips(true)}>Add chips</button>
            )}
            {me.sittingOut ? (
              <button className="primary" onClick={() => send("seat:back")}>
                I&apos;m back
              </button>
            ) : (
              <button onClick={() => send("seat:out")}>Sit out</button>
            )}
            <button onClick={() => send("seat:leave")}>Leave seat</button>
          </div>
        )}

        {me && me.stack === 0 && betweenHands && (
          <BuyInForm
            title="Buy in again"
            min={settings.minBuyIn}
            max={settings.maxBuyIn}
            initial={settings.startingStack}
            confirmLabel="Rebuy"
            onConfirm={(amount) => send("rebuy", { amount })}
          />
        )}
        {me && addingChips && me.stack > 0 && me.stack < settings.maxBuyIn && (
          <BuyInForm
            title="Add chips"
            min={1}
            max={settings.maxBuyIn - me.stack}
            initial={settings.maxBuyIn - me.stack}
            confirmLabel="Add"
            note={`Your stack can go up to the table maximum of ${settings.maxBuyIn}. Chips go on between hands.`}
            onConfirm={async (amount) => {
              if (await send("chips:add", { amount })) setAddingChips(false);
            }}
            onCancel={() => setAddingChips(false)}
          />
        )}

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
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </section>

      <section className="side">
        <div className="log">
          <h3>Hand {hand?.id ?? "-"}</h3>
          {hand?.log.map((e, i) => (
            <div key={i} className="small">
              {logLine(e, nameOf)}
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
            <input value={chatText} maxLength={200} onChange={(e) => setChatText(e.target.value)} placeholder="Say something" aria-label="Chat message" />
          </form>
        </div>
      </section>
    </main>
  );
}
