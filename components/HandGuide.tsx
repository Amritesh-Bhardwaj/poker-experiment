"use client";

import type { MyHand } from "@/lib/types";
import { HAND_RANKS } from "@/lib/poker-ui";

// Your own best hand right now, with a meter of how high it ranks and a guide to every hand.
// The server sends this only to you, worked out from your own cards and the board.
export default function HandGuide({ hand }: { hand: MyHand | null | undefined }) {
  return (
    <div className="hand-guide" data-testid="hand-guide">
      {hand ? (
        <span className="hand-now" aria-live="polite">
          <span className="muted small">Your hand</span>
          <strong>{hand.detail}</strong>
          <span className="meter" aria-hidden="true">
            {HAND_RANKS.map((_, i) => (
              <span key={i} className={i <= hand.category ? "on" : ""} />
            ))}
          </span>
        </span>
      ) : (
        <span className="muted small">Hand rankings</span>
      )}
      <details className="menu guide">
        <summary aria-label="Show hand rankings">?</summary>
        <div className="menu-body">
          <strong>Hand rankings, best first</strong>
          <ol className="ranks">
            {HAND_RANKS.map((r, i) => i)
              .reverse()
              .map((i) => (
                <li key={i} className={hand?.category === i ? "current" : ""}>
                  <span className="rank-name">{HAND_RANKS[i].name}</span>
                  <span className="muted small">{HAND_RANKS[i].example}</span>
                </li>
              ))}
          </ol>
          <span className="muted small">Only you can see your hand here.</span>
        </div>
      </details>
    </div>
  );
}
