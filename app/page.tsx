"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createTable, lastName, saveIdentity } from "@/lib/socket";
import { STRUCTURE_LABELS, lobbyDefaults, stakesLabel } from "@/lib/poker-ui";
import Card from "@/components/Card";
import { Avatar } from "@/components/Seat";
import ChipStack from "@/components/Chips";
import type { Structure } from "@/lib/types";

const STRUCTURE_HELP: Record<Structure, string> = {
  nl: "Bet any amount up to your whole stack.",
  pl: "Bet or raise up to the size of the pot.",
  fl: "Fixed bet sizes, capped at a bet and three raises per round (no cap heads-up).",
};

export default function Lobby() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [structure, setStructure] = useState<Structure>("nl");
  const [bigBlind, setBigBlind] = useState(10);
  const [buyIn, setBuyIn] = useState(() => lobbyDefaults("nl", 10));
  const [maxSeats, setMaxSeats] = useState(9);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Changing the game or the blinds resets the buy-in range to the usual one for it.
  const pick = (s: Structure, bb: number) => {
    setStructure(s);
    setBigBlind(bb);
    setBuyIn(lobbyDefaults(s, bb));
  };

  async function create() {
    const who = name || lastName() || "Host";
    setBusy(true);
    setError("");
    const res = await createTable(who, {
      structure,
      bigBlind,
      minBuyIn: buyIn.min,
      maxBuyIn: buyIn.max,
      startingStack: buyIn.max,
      maxSeats,
    });
    setBusy(false);
    if (!res.ok || !res.code || !res.token) return setError(res.error || "Could not create a table.");
    saveIdentity(res.code, res.token, who);
    router.push(`/t/${res.code}`);
  }

  function join() {
    const c = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (c.length !== 6) return setError("Table codes are 6 characters.");
    if (name) localStorage.setItem("poker:name", name);
    router.push(`/t/${c}`);
  }

  const sb = Math.max(1, Math.floor(bigBlind / 2));
  const summary = `${STRUCTURE_LABELS[structure]} ${sb}/${bigBlind} · ${maxSeats} seats · buy-in ${buyIn.min.toLocaleString("en-US")}–${buyIn.max.toLocaleString("en-US")}`;

  return (
    <main className="lobby home">
      <div className="home-glow" aria-hidden="true" />
      <header className="home-top">
        <span className="brand">
          <span className="brand-mark" aria-hidden="true">
            ♠
          </span>
          <span className="brand-name">Pocket Table</span>
        </span>
        <span className="play-money">Play money only</span>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <h1>
            Pocket <span className="gold">Table</span>
          </h1>
          <p>Texas Hold&apos;em with friends and AI players. Make a table, share the link, and you&apos;re dealing in seconds.</p>

          <section className="panel play-card" aria-labelledby="start-title">
            <h2 id="start-title">Start a table</h2>
            <div className="who">
              <Avatar name={name || "You"} isBot={false} size="lg" />
              <label>
                Your name
                <input value={name} maxLength={20} onChange={(e) => setName(e.target.value)} placeholder="Name" />
              </label>
            </div>
            <div className="modes" role="radiogroup" aria-label="Betting structure">
              {(Object.keys(STRUCTURE_LABELS) as Structure[]).map((s) => (
                <button key={s} role="radio" aria-checked={structure === s} className={`mode${structure === s ? " active" : ""}`} onClick={() => pick(s, bigBlind)}>
                  <span className="mode-suit" aria-hidden="true">
                    {MODE_SUIT[s]}
                  </span>
                  <span className="mode-name">{STRUCTURE_LABELS[s]}</span>
                  <span className="mode-help">{MODE_SHORT[s]}</span>
                </button>
              ))}
            </div>
            <details className="settings">
              <summary>
                <span>Table settings</span>
                <span className="settings-sum">{summary}</span>
              </summary>
              <div className="settings-body">
                <p className="muted small">{STRUCTURE_HELP[structure]}</p>
                <div className="row">
                  <label>
                    Big blind
                    <input type="number" min={2} value={bigBlind} onChange={(e) => pick(structure, Math.max(2, Math.floor(Number(e.target.value) || 2)))} />
                  </label>
                  <label>
                    Seats
                    <select value={maxSeats} onChange={(e) => setMaxSeats(Number(e.target.value))}>
                      {[2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="row">
                  <label>
                    Minimum buy-in
                    <input type="number" min={buyIn.floor} value={buyIn.min} onChange={(e) => setBuyIn({ ...buyIn, min: Number(e.target.value) })} />
                  </label>
                  <label>
                    Maximum buy-in
                    <input type="number" min={buyIn.min} value={buyIn.max} onChange={(e) => setBuyIn({ ...buyIn, max: Number(e.target.value) })} />
                  </label>
                </div>
                <p className="muted small">
                  {stakesLabel(structure, sb, bigBlind)}. Players buy in for {buyIn.min} to {buyIn.max} play chips; the smallest allowed minimum is{" "}
                  {buyIn.floor}.
                </p>
              </div>
            </details>
            <button className="primary big" disabled={busy} onClick={create}>
              {busy ? "Creating…" : "Create table"}
            </button>
          </section>

          <section className="panel join-card" aria-labelledby="join-title">
            <h2 id="join-title">Join a friend</h2>
            <form
              className="row"
              onSubmit={(e) => {
                e.preventDefault();
                join();
              }}
            >
              <input value={code} maxLength={8} onChange={(e) => setCode(e.target.value)} placeholder="Table code, e.g. K7Q2MX" aria-label="Table code" />
              <button type="submit">Join</button>
            </form>
            <p className="muted small">Got a link? Just open it.</p>
          </section>

          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
        </div>

        <div className="hero-art" aria-hidden="true">
          <div className="felt">
            <div className="felt-line" />
          </div>
          <div className="hero-pot">
            <ChipStack amount={1265} bigBlind={1} />
          </div>
          <div className="hero-cards">
            {["As", "Kd", "Qh", "Jc", "Ts"].map((c) => (
              <Card key={c} code={c} />
            ))}
          </div>
          <div className="hero-chips">
            <Avatar name="Ana" isBot={false} size="lg" />
            <Avatar name="Odds Oracle" isBot size="lg" />
            <Avatar name="Sam Ortiz" isBot={false} size="lg" />
          </div>
        </div>
      </section>

      <ul className="perks">
        <li>
          <span aria-hidden="true">⚡</span> No sign-up
        </li>
        <li>
          <span aria-hidden="true">♣</span> Up to 9 seats
        </li>
        <li>
          <span aria-hidden="true">♦</span> No-Limit, Pot-Limit and Fixed-Limit
        </li>
        <li>
          <span aria-hidden="true">🤖</span> AI opponents
        </li>
      </ul>
      <p className="muted small fineprint">All chips are play money. Nothing here can be bought, sold or cashed out.</p>
      <p className="muted small fineprint credits">
        Player portraits:{" "}
        <a href="https://www.figma.com/community/file/1589627891082866389" target="_blank" rel="noreferrer">
          ToonHead
        </a>{" "}
        by Johan Melin, remixed (
        <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
          CC BY 4.0
        </a>
        ). Chips by Kenney (CC0).
      </p>
    </main>
  );
}

const MODE_SUIT: Record<Structure, string> = { nl: "♠", pl: "♥", fl: "♦" };
const MODE_SHORT: Record<Structure, string> = { nl: "Any bet size", pl: "Up to the pot", fl: "Fixed bets" };

