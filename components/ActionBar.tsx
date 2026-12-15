"use client";

import { useState } from "react";
import type { HandView, Legal } from "@/lib/types";
import { bettingNote, clampInt, raiseButtonLabel, raisePresets } from "@/lib/poker-ui";

type Props = {
  legal: Legal;
  hand: HandView;
  onAct: (type: "fold" | "check" | "call" | "raise", amount?: number) => void;
};

// Fold / check / call / bet or raise, shaped by the table's betting structure:
// fixed-limit gets one fixed-size button, pot-limit and no-limit get a slider with presets.
export default function ActionBar({ legal, hand, onAct }: Props) {
  const decisionKey = `${hand.id}-${hand.street}-${legal.minRaiseTo}-${legal.maxRaiseTo}`;
  const [choice, setChoice] = useState<{ key: string; value: number }>({ key: "", value: 0 });
  const min = legal.minRaiseTo ?? 0;
  const max = legal.maxRaiseTo ?? 0;
  const raiseTo = choice.key === decisionKey ? choice.value : min;
  const setRaiseTo = (v: number) => setChoice({ key: decisionKey, value: clampInt(v, min, max) });
  const fixedSize = legal.canRaise && min === max;
  const presets = raisePresets(legal, hand);
  const note = bettingNote(legal, hand);

  return (
    <div className="actions" role="group" aria-label="Your action">
      <div className="action-buttons">
        {legal.canFold && (
          <button className="danger act-fold" onClick={() => onAct("fold")}>
            Fold
          </button>
        )}
        {legal.canCheck ? (
          <button className="act-call" onClick={() => onAct("check")}>Check</button>
        ) : (
          <button className="act-call" onClick={() => onAct("call")}>
            {legal.allInTo <= hand.currentBet ? `Call all-in ${legal.toCall}` : `Call ${legal.toCall}`}
          </button>
        )}
        {legal.canRaise && fixedSize && (
          <button className="primary act-raise" onClick={() => onAct("raise", min)}>
            {raiseButtonLabel(legal, min)}
          </button>
        )}
        {legal.canRaise && !fixedSize && (
          <button className="primary act-raise" onClick={() => onAct("raise", raiseTo)}>
            {raiseButtonLabel(legal, raiseTo)}
          </button>
        )}
      </div>

      {legal.canRaise && !fixedSize && (
        <div className="raise">
          <div className="presets">
            {presets.map((p) => (
              <button key={p.label} className={`chip-btn${p.to === raiseTo ? " active" : ""}`} onClick={() => setRaiseTo(p.to)}>
                {p.label}
              </button>
            ))}
          </div>
          <div className="slider">
            <input
              type="range"
              aria-label="Raise amount"
              min={min}
              max={max}
              step={1}
              value={raiseTo}
              onChange={(e) => setRaiseTo(Number(e.target.value))}
            />
            <input
              type="number"
              aria-label="Raise to"
              className="amount"
              min={min}
              max={max}
              value={raiseTo}
              onChange={(e) => setChoice({ key: decisionKey, value: Number(e.target.value) })}
              onBlur={() => setRaiseTo(raiseTo)}
            />
          </div>
        </div>
      )}
      {note && <p className="muted small note">{note}</p>}
    </div>
  );
}
