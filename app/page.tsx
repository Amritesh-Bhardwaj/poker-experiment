"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { call, lastName, saveIdentity } from "@/lib/socket";

export default function Lobby() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [bigBlind, setBigBlind] = useState(10);
  const [stack, setStack] = useState(1000);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function create() {
    const who = name || lastName() || "Host";
    setBusy(true);
    setError("");
    const res = await call("room:create", { name: who, settings: { bigBlind, startingStack: stack } });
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
      <h1>Pocket Table</h1>
      <p className="muted">Play-money Texas Hold&apos;em with friends and an AI. Make a table, share the link, play.</p>

      <label>
        Your name
        <input value={name} maxLength={20} onChange={(e) => setName(e.target.value)} placeholder="Name" />
      </label>

      <section className="panel">
        <h2>New table</h2>
        <div className="row">
          <label>
            Big blind
            <input type="number" min={2} value={bigBlind} onChange={(e) => setBigBlind(Number(e.target.value))} />
          </label>
          <label>
            Starting chips
            <input type="number" min={bigBlind * 10} step={100} value={stack} onChange={(e) => setStack(Number(e.target.value))} />
          </label>
        </div>
        <button className="primary" disabled={busy} onClick={create}>
          {busy ? "Starting the server…" : "Create table"}
        </button>
      </section>

      <section className="panel">
        <h2>Join a table</h2>
        <div className="row">
          <input value={code} maxLength={8} onChange={(e) => setCode(e.target.value)} placeholder="Code, e.g. K7Q2MX" />
          <button onClick={join}>Join</button>
        </div>
      </section>

      {error && <p className="error">{error}</p>}
      <p className="muted small">All chips are play money. Nothing here can be bought, sold or cashed out.</p>
    </main>
  );
}
