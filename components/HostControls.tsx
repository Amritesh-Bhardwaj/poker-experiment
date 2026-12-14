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

// What the host can do. Before dealing starts the setup buttons are out in the open; once the
// game is running they fold into a menu so the table stays clear.
export default function HostControls({ running, seatedCount, seats, llmAvailable, llmStats, send }: Props) {
  const bots = seats.filter((s): s is NonNullable<SeatView> => !!s && s.isBot);
  const addButtons = (
    <>
      <button onClick={() => send("bot:add", { type: "equity" })}>Add AI player</button>
      <button
        onClick={() => send("bot:add", { type: "llm" })}
        title={llmAvailable ? "Uses the server's LLM key" : "No LLM key on the server: this seat will play as the equity bot"}
      >
        Add gpt-oss{llmAvailable ? "" : " (no key yet)"}
      </button>
    </>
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
          {addButtons}
        </>
      )}
      <details className="menu">
        <summary>{running ? "Players" : "Remove players"}</summary>
        <div className="menu-body">
          {running && <div className="menu-row">{addButtons}</div>}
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
