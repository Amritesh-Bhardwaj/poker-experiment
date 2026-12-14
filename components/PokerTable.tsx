"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { call, lastName, loadIdentity, openTable, saveIdentity } from "@/lib/socket";
import type { TableState } from "@/lib/types";
import {
  buyInChoice,
  chipCount,
  lastActions,
  logLine,
  potBreakdown,
  seatPositions,
  soundCues,
  stakesLabel,
  waitingNote,
} from "@/lib/poker-ui";
import { play, setSoundOn, soundOn } from "@/lib/sound";
import Card from "./Card";
import Seat from "./Seat";
import HostControls from "./HostControls";
import HandGuide from "./HandGuide";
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
  const [sound, setSound] = useState(() => soundOn());
  const [panel, setPanel] = useState<"log" | "chat">("log");
  const [panelOpen, setPanelOpen] = useState(false);
  const [streetMark, setStreetMark] = useState({ key: "", start: 0 });
  const prevRef = useRef<TableState | null>(null);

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

  // Play a sound for what just happened at the table.
  useEffect(() => {
    if (!state) return;
    const seats = state.seats.map((x) => (x ? { streetBet: x.streetBet, folded: x.folded } : null));
    const prev = prevRef.current;
    const cues = soundCues(prev ? { hand: prev.hand, seats } : null, { hand: state.hand, seats }, state.mySeat ?? -1);
    prevRef.current = state;
    if (prev) play(cues);
  }, [state]);

  // Remember where the current betting round starts in the hand log, for the seat labels.
  const roundKey = state?.hand ? `${state.hand.id}-${state.hand.board.length}` : "";
  if (state?.hand && streetMark.key !== roundKey) setStreetMark({ key: roundKey, start: state.hand.log.length });

  if (needName && !state?.you) {
    return (
      <main className="lobby narrow">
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
      <main className="lobby narrow">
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

  const pot = potBreakdown(hand, state.seats.map((x) => ({ streetBet: handLive ? x?.streetBet || 0 : 0 })));
  const actionsNow = handLive && hand ? lastActions(hand.log, streetMark.key === roundKey ? streetMark.start : hand.log.length) : {};
  const myClock = myTurn ? clockLeft : null;
  const myMade = new Set<string>(!result && state.myHand ? state.myHand.made : []);

  const toggleSound = () => {
    setSoundOn(!sound);
    setSound(!sound);
  };

  const sidePanel = (
    <>
      <div className="tabs" role="tablist" aria-label="Hand log and chat">
        <button role="tab" aria-selected={panel === "log"} className={panel === "log" ? "active" : ""} onClick={() => setPanel("log")}>
          Hand {hand?.id ?? "-"}
        </button>
        <button role="tab" aria-selected={panel === "chat"} className={panel === "chat" ? "active" : ""} onClick={() => setPanel("chat")}>
          Chat{room.chat.length ? ` (${room.chat.length})` : ""}
        </button>
      </div>
      {panel === "log" ? (
        <div className="log" role="tabpanel">
          <h3 className="sr-only" data-testid="hand-number">
            Hand {hand?.id ?? "-"}
          </h3>
          {!hand && <p className="muted small">The hand history shows here once dealing starts.</p>}
          {hand?.log.map((e, i) => (
            <div key={i} className="small log-line">
              {logLine(e, nameOf)}
            </div>
          ))}
        </div>
      ) : (
        <div className="chat" role="tabpanel">
          <div className="chat-lines">
            {!room.chat.length && <p className="muted small">No messages yet. Say hello.</p>}
            {room.chat.map((m, i) => (
              <div key={i} className="small">
                <strong>{m.name}:</strong> {m.text}
              </div>
            ))}
          </div>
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
      )}
    </>
  );

  return (
    <main className={`game${myTurn ? " my-turn" : ""}`}>
      <header className="topbar">
        <Link href="/" className="brand" aria-label="Pocket Table lobby">
          <span className="brand-mark" aria-hidden="true">
            ♠
          </span>
          <span className="brand-name">Pocket Table</span>
        </Link>
        <span className="game-name">{stakesLabel(state.structure, state.smallBlind, state.bigBlind)}</span>
        {state.structure === "fl" && state.raiseCap ? <span className="muted small hide-phone">Bet and {state.raiseCap - 1} raises per round</span> : null}
        <span className="muted small hide-phone">
          Buy-in {settings.minBuyIn}–{settings.maxBuyIn}
        </span>
        <span className="spacer" />
        <button
          className="icon-btn invite"
          onClick={async () => {
            await navigator.clipboard.writeText(window.location.href);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
        >
          {copied ? "Link copied" : <>Invite <span className="code">{room.code}</span></>}
        </button>
        <button className="icon-btn" aria-pressed={sound} onClick={toggleSound} aria-label={sound ? "Sound on" : "Sound off"} title={sound ? "Sound on" : "Sound off"}>
          {sound ? "🔊" : "🔇"}
        </button>
        <button className="icon-btn show-phone" aria-expanded={panelOpen} onClick={() => setPanelOpen(!panelOpen)}>
          {panelOpen ? "Close" : "Log & chat"}
        </button>
        <span className={`dot${connected ? " on" : ""}`} role="img" aria-label={connected ? "Connected" : "Reconnecting"} />
      </header>

      <div className="stage">
        <section className="felt-wrap" aria-label="Table">
          <div className="felt">
            <div className="felt-line" aria-hidden="true" />
            <div className="felt-logo" aria-hidden="true">
              Pocket Table
            </div>
            <div className="felt-emblem" aria-hidden="true">
              ♠ ♥ ♣ ♦
            </div>
            <div className="center">
              <div className={`pot${hand ? "" : " idle"}`} data-testid="pot" key={hand ? `pot-${pot.total}` : "idle"}>
                {hand ? (
                  <>
                    {pot.gathered > 0 && <ChipStack amount={pot.gathered} bigBlind={state.bigBlind} />}
                    <span>
                      Pot <strong>{pot.total.toLocaleString("en-US")}</strong>
                    </span>
                  </>
                ) : room.running ? (
                  "Waiting for players"
                ) : isHost ? (
                  seatedCount < 2 ? "Add a player, then start dealing" : "Ready when you are"
                ) : (
                  "Waiting for the host to start"
                )}
              </div>
              <div className="board" data-testid="board">
                {hand?.board.map((c) => <Card key={c} code={c} highlight={winningCards.has(c)} mine={myMade.has(c)} />)}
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

            {state.button >= 0 && state.seats[state.button] && positions[state.button] && (
              <span className="dealer" title="Dealer button" style={dealerStyle(positions[state.button])}>
                D
              </span>
            )}

            {state.seats.map((s, i) => {
              const pos = positions[i];
              const acting = handLive && hand!.toAct === i;
              if (!s) {
                return (
                  <div key={i} className="seat-spot empty" style={spot(pos)}>
                    {!me ? (
                      <button onClick={() => setPickedSeat(i)} className={`sit${pickedSeat === i ? " active" : ""}`} aria-label={`Sit here, seat ${i + 1}`}>
                        <span className="sit-ring" aria-hidden="true">
                          +
                        </span>
                        Sit here
                      </button>
                    ) : (
                      <span className="open-seat" aria-hidden="true" />
                    )}
                  </div>
                );
              }
              const award = result?.awards?.[i] ?? 0;
              return (
                <div key={i}>
                  <div className="seat-spot" style={spot(pos)}>
                    <Seat
                      seat={s}
                      isMe={i === mySeat}
                      acting={acting}
                      blind={hand && handLive ? (hand.sbSeat === i ? "SB" : hand.bbSeat === i ? "BB" : null) : null}
                      timeLeft={acting ? clockLeft : null}
                      handName={result?.hands[i]?.name ?? null}
                      winner={winners.has(i)}
                      mucked={mucked.has(i)}
                      winningCards={winningCards}
                      lastAction={actionsNow[i] ?? null}
                      myMade={i === mySeat ? myMade : undefined}
                    />
                    {award > 0 && (
                      <span className="award" key={`award-${hand?.id}`}>
                        +{award.toLocaleString("en-US")}
                      </span>
                    )}
                  </div>
                  {s.streetBet > 0 && handLive && (
                    <div
                      className="bet"
                      key={`bet-${hand?.id}-${hand?.board.length}`}
                      style={{ "--sx": pos.left, "--sy": pos.top } as CSSProperties}
                    >
                      <ChipStack amount={s.streetBet} bigBlind={state.bigBlind} />
                      <span>{s.streetBet.toLocaleString("en-US")}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <aside className={`side${panelOpen ? " open" : ""}`}>{sidePanel}</aside>
      </div>

      <section className="dock" aria-label="Controls">
        {myClock !== null && (
          <span className={`dock-clock${myClock < 0.25 ? " hurry" : ""}`} aria-hidden="true">
            <span style={{ width: `${Math.round(myClock * 100)}%` }} />
          </span>
        )}
        <div className="dock-top">
          {myTurn ? (
            <span className="your-turn">
              <strong>Your turn</strong>
              {secondsLeft !== null && <span className="muted small">{secondsLeft}s</span>}
            </span>
          ) : (
            <span className="status-line">
              {waitingNote({
                handLive,
                toActName: handLive && hand!.toAct >= 0 ? nameOf(hand!.toAct) : null,
                seated: !!me,
                waitBB: !!me?.waitBB,
                postBB: !!me?.postBB,
                sittingOut: !!me?.sittingOut,
                running: room.running,
              })}
            </span>
          )}
          {me && <HandGuide hand={state.myHand} />}
        </div>
        {myTurn && legal && hand && <ActionBar legal={legal} hand={hand} onAct={(type, amount) => send("action", { type, amount })} />}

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

        <div className={`dock-row${myTurn ? " hidden-on-turn" : ""}`}>
          {me && (
            <div className="mine">
              {me.waitBB && !me.sittingOut && (
                <label className="toggle">
                  <input type="checkbox" checked={me.postBB} onChange={(e) => send("seat:post", { on: e.target.checked })} />
                  Post a big blind to play next hand
                </label>
              )}
              {canShow && <button onClick={() => send("cards:show")}>Show my cards</button>}
              {me.stack > 0 && me.stack < settings.maxBuyIn && betweenHands && !addingChips && <button onClick={() => setAddingChips(true)}>Add chips</button>}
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
          {isHost && (
            <HostControls
              running={room.running}
              seatedCount={seatedCount}
              seats={state.seats}
              llmAvailable={room.llmAvailable}
              llmStats={room.llmStats}
              send={send}
            />
          )}
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </section>
    </main>
  );
}

// The dealer button sits between the dealer's seat and the middle, nudged along the rail so it
// clears that seat's bet. The share towards the middle is set in CSS per screen size.
function dealerStyle(p: { left: number; top: number }): CSSProperties {
  const dx = p.top - 50;
  const dy = -(p.left - 50);
  const len = Math.hypot(dx, dy) || 1;
  return { "--sx": p.left, "--sy": p.top, "--nx": Math.round((dx / len) * 100) / 100, "--ny": Math.round((dy / len) * 100) / 100 } as CSSProperties;
}

function spot(p: { left: number; top: number }): CSSProperties {
  return { left: `${p.left}%`, top: `${p.top}%` };
}

// A small stack of play chips; bigger bets get a taller stack.
function ChipStack({ amount, bigBlind }: { amount: number; bigBlind: number }) {
  const n = chipCount(amount, bigBlind);
  return (
    <span className="chips" aria-hidden="true">
      {Array.from({ length: n }, (_, k) => (
        <span key={k} className={`chip c${k % 3}`} style={{ bottom: `${k * 3}px` }} />
      ))}
    </span>
  );
}
