"use client";

import type { SeatView } from "@/lib/types";

type Props = {
  running: boolean;
  seatedCount: number;
  seats: SeatView[];
  llmAvailable: boolean;
  llmStats?: { decisions: number; fallbacks: number; lastFallback?: string | null };
  send: (event: string, payload?: Record<string, unknown>) => void;
};

// What the host can do. Before dealing starts, Start dealing and Add AI player are out in the
// open and the rest sits in a menu; once the game is running everything folds into the menu.
export default function HostControls({ running, seatedCount, seats, llmAvailable, llmStats, send }: Props) {
  const bots = seats.filter((s): s is NonNullable<SeatView> => !!s && s.isBot);
  const addAi = <button onClick={() => send("bot:add", { type: "equity" })}>Add AI player</button>;
  const addLlm = (
    <button
      onClick={() => send("bot:add", { type: "llm" })}
      title={llmAvailable ? "Uses the server's LLM key" : "No LLM key on the server: this seat will play as the equity bot"}
    >
      Add gpt-oss{llmAvailable ? "" : " (no key yet)"}
    </button>
  );
  return (
    <div className="host" data-testid="host-controls">
      {running ? (
        <button onClick={() => send("game:pause")}>Pause after this hand</button>
      ) : (
        <>
          <button className="primary" disabled={seatedCount < 2} onClick={() => send("game:start")}>
            Start dealing
          </button>
          {addAi}
        </>
      )}
      <details className="menu">
        <summary>{running ? "Players" : "More"}</summary>
        <div className="menu-body">
          <div className="menu-row">
            {running && addAi}
            {addLlm}
          </div>
          {bots.length === 0 && <span className="muted small">No AI players at the table.</span>}
          {bots.map((b) => (
            <div key={b.seat} className="menu-row">
              <span>{b.name}</span>
              <button onClick={() => send("bot:remove", { seat: b.seat })}>Remove {b.name}</button>
            </div>
          ))}
          {llmStats && llmStats.decisions + llmStats.fallbacks > 0 && (
            <span className="muted small">
              LLM decided {llmStats.decisions}, fell back {llmStats.fallbacks}
              {llmStats.lastFallback ? ` (last: ${llmStats.lastFallback})` : ""}
            </span>
          )}
        </div>
      </details>
      {seatedCount < 2 && !running && <span className="muted small">Dealing starts with two players.</span>}
    </div>
  );
}
