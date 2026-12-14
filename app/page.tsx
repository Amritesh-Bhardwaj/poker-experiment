"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createTable, lastName, saveIdentity } from "@/lib/socket";
import { STRUCTURE_LABELS, lobbyDefaults, stakesLabel } from "@/lib/poker-ui";
import Card from "@/components/Card";
import { Avatar } from "@/components/Seat";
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

  return (
    <main className="lobby">
      <section className="hero">
        <div>
          <h1>
            Pocket <span className="gold">Table</span>
          </h1>
          <p>Play-money Texas Hold&apos;em with friends and AI players. Make a table, share the link, and you&apos;re dealing in seconds.</p>
          <ul className="perks">
            <li>No sign-up</li>
            <li>Up to 9 seats</li>
            <li>No-Limit, Pot-Limit and Fixed-Limit</li>
            <li>AI opponents</li>
          </ul>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="felt">
            <div className="felt-line" />
          </div>
          <div className="hero-cards">
            {["As", "Kd", "Qh", "Jc", "Ts"].map((c) => (
              <Card key={c} code={c} />
            ))}
          </div>
          <div className="hero-chips">
            <Avatar name="Ana" isBot={false} timeLeft={null} />
            <Avatar name="Odds Oracle" isBot timeLeft={null} />
            <Avatar name="Sam Ortiz" isBot={false} timeLeft={null} />
          </div>
        </div>
      </section>

      <div className="lobby-grid">
        <section className="panel">
          <h2>Start a table</h2>
          <label>
            Your name
            <input value={name} maxLength={20} onChange={(e) => setName(e.target.value)} placeholder="Name" />
          </label>
          <div className="segmented" role="radiogroup" aria-label="Betting structure">
            {(Object.keys(STRUCTURE_LABELS) as Structure[]).map((s) => (
              <button key={s} role="radio" aria-checked={structure === s} className={structure === s ? "active" : ""} onClick={() => pick(s, bigBlind)}>
                {STRUCTURE_LABELS[s]}
              </button>
            ))}
          </div>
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
            {stakesLabel(structure, Math.max(1, Math.floor(bigBlind / 2)), bigBlind)}. Players buy in for {buyIn.min} to {buyIn.max} play chips; the
            smallest allowed minimum is {buyIn.floor}.
          </p>
          <button className="primary big" disabled={busy} onClick={create}>
            {busy ? "Creating…" : "Create table"}
          </button>
        </section>

        <section className="panel">
          <h2>Join a friend</h2>
          <p className="muted small">Got a link? Just open it. Got a code? Type it here.</p>
          <div className="row">
            <input value={code} maxLength={8} onChange={(e) => setCode(e.target.value)} placeholder="Code, e.g. K7Q2MX" aria-label="Table code" />
            <button onClick={join}>Join</button>
          </div>
        </section>
      </div>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <p className="muted small fineprint">All chips are play money. Nothing here can be bought, sold or cashed out.</p>
    </main>
  );
}
