"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { call, lastName, loadIdentity, openTable, saveIdentity } from "@/lib/socket";
import type { TableState } from "@/lib/types";
import {
  buyInChoice,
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
import Seat, { Avatar } from "./Seat";
import ChipStack from "./Chips";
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
  const [logShut, setLogShut] = useState(false);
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
      <main className="lobby narrow gate">
        <div className="home-glow" aria-hidden="true" />
        <section className="panel gate-card">
          <span className="gate-felt" aria-hidden="true">
            <Avatar name={name || "You"} isBot={false} size="lg" />
          </span>
          <h1>Join table {code}</h1>
          <p className="muted">Pick a name the other players will see.</p>
          <form
            className="gate-form"
            onSubmit={(e) => {
              e.preventDefault();
              setNeedName(false);
              join(name || "Player");
            }}
          >
            <label>
              Your name
              <input autoFocus value={name} maxLength={20} onChange={(e) => setName(e.target.value)} placeholder="Name" />
            </label>
            <button type="submit" className="primary big">
              Join
            </button>
          </form>
          {error && <p className="error">{error}</p>}
          <Link href="/" className="muted small">
            Back to the lobby
          </Link>
        </section>
      </main>
    );
  }

  if (!state) {
    return (
      <main className="lobby narrow gate">
        <div className="home-glow" aria-hidden="true" />
        <section className="panel gate-card" aria-busy={!error}>
          {error ? (
            <span className="gate-icon" aria-hidden="true">
              ♠
            </span>
          ) : (
            <span className="loader" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          )}
          <h1>Table {code}</h1>
          {error ? (
            <>
              <p className="error" role="alert">
                {error}
              </p>
              <Link href="/" className="button primary big">
                Back to the lobby
              </Link>
            </>
          ) : (
            <p className="muted" role="status">
              {connected ? "Joining…" : "Connecting to the game server…"}
            </p>
          )}
        </section>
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
        <button className="side-shut hide-phone" aria-label={logShut ? "Show log and chat" : "Hide log and chat"} aria-expanded={!logShut} onClick={() => setLogShut(!logShut)}>
          <Icon name={logShut ? "chat" : "close"} />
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
      <div className="room" aria-hidden="true">
        <span className="room-lamp l1" />
        <span className="room-lamp l2" />
        <span className="room-lamp l3" />
        <span className="curtain left" />
        <span className="curtain right" />
      </div>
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
        <span className={`dot${connected ? " on" : ""}`} role="img" aria-label={connected ? "Connected" : "Reconnecting"} title={connected ? "Connected" : "Reconnecting"} />
        <button
          className="icon-btn invite"
          aria-label={copied ? "Link copied" : `Invite friends, table code ${room.code}`}
          onClick={async () => {
            await navigator.clipboard.writeText(window.location.href);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
        >
          <Icon name={copied ? "check" : "share"} />
          <span className="btn-text">{copied ? "Copied" : <>Invite <span className="code">{room.code}</span></>}</span>
        </button>
        <button className="icon-btn" aria-pressed={sound} onClick={toggleSound} aria-label={sound ? "Sound on" : "Sound off"} title={sound ? "Sound on" : "Sound off"}>
          <Icon name={sound ? "sound" : "mute"} />
        </button>
        <button className="icon-btn show-phone" aria-expanded={panelOpen} aria-label={panelOpen ? "Close log and chat" : "Log and chat"} onClick={() => setPanelOpen(!panelOpen)}>
          <Icon name={panelOpen ? "close" : "chat"} />
        </button>
      </header>

      <div className="stage">
        <section className="felt-wrap" aria-label="Table">
          <div className="felt">
            <div className="felt-line" aria-hidden="true" />
            <span className="felt-diamond d1" aria-hidden="true" />
            <span className="felt-diamond d2" aria-hidden="true" />
            <span className="felt-diamond d3" aria-hidden="true" />
            <div className="felt-logo" aria-hidden="true">
              Pocket Table
            </div>
            <div className="center">
              <div className={`pot${hand ? "" : " idle"}`} data-testid="pot" key={hand ? `pot-${pot.total}` : "idle"}>
                {hand ? (
                  <>
                    {pot.gathered > 0 && <ChipStack amount={pot.gathered} bigBlind={state.bigBlind} />}
                    <span className="pot-label">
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
              <span className={`dealer${state.button === mySeat ? " on-me" : ""}`} title="Dealer button" style={dealerStyle(positions[state.button])}>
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
                        <span className="sit-seat" aria-hidden="true">
                          Seat {i + 1}
                        </span>
                        <span className="sit-label" aria-hidden="true">
                          Sit here
                        </span>
                      </button>
                    ) : (
                      <span className="open-seat" aria-hidden="true">
                        <span className="sit-seat">Seat {i + 1}</span>
                        <span className="sit-label">Open</span>
                      </span>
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
                      className={`bet${i === mySeat ? " bet-me" : ""}`}
                      key={`bet-${hand?.id}-${hand?.board.length}`}
                      style={{ "--sx": pos.left, "--sy": pos.top } as CSSProperties}
                    >
                      <ChipStack amount={s.streetBet} bigBlind={state.bigBlind} max={2} />
                      <span className="bet-amount">{s.streetBet.toLocaleString("en-US")}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <aside className={`side${panelOpen ? " open" : ""}${logShut ? " shut" : ""}`}>{sidePanel}</aside>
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

// Small line icons for the top bar, drawn here so no icon set is needed.
function Icon({ name }: { name: "share" | "check" | "sound" | "mute" | "chat" | "close" }) {
  const paths: Record<typeof name, string> = {
    share: "M16 6l-4-4-4 4M12 2v13M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7",
    check: "M5 12l5 5 9-10",
    sound: "M4 9v6h4l5 4V5L8 9H4zM16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12",
    mute: "M4 9v6h4l5 4V5L8 9H4zM17 9l5 6M22 9l-5 6",
    chat: "M4 5h16v11H9l-5 4V5zM8 9h8M8 12h5",
    close: "M6 6l12 12M18 6L6 18",
  };
  return (
    <svg className="icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}
