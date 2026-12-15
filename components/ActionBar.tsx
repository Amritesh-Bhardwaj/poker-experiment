"use client";

import { useState, type CSSProperties } from "react";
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

  const sizing = legal.canRaise && !fixedSize;
  const allInButton = sizing && max === legal.allInTo && raiseTo !== max;

  return (
    <div className="actions" role="group" aria-label="Your action">
      {sizing && presets.length > 0 && (
        <div className="presets">
          {presets
            .filter((p) => p.label !== "All-in")
            .map((p) => (
              <button key={p.label} className={`chip-btn${p.to === raiseTo ? " active" : ""}`} onClick={() => setRaiseTo(p.to)}>
                {p.label}
              </button>
            ))}
        </div>
      )}
      <div className="action-buttons">
        {legal.canFold && (
          <button className="act act-fold" onClick={() => onAct("fold")}>
            Fold
          </button>
        )}
        {legal.canCheck ? (
          <button className="act act-call" onClick={() => onAct("check")}>
            Check
          </button>
        ) : (
          <button className="act act-call" onClick={() => onAct("call")}>
            {legal.allInTo <= hand.currentBet ? `Call all-in ${legal.toCall}` : `Call ${legal.toCall}`}
          </button>
        )}
        {sizing && (
          <div className="slider">
            <input
              type="range"
              aria-label="Raise amount"
              min={min}
              max={max}
              step={1}
              value={raiseTo}
              style={{ "--fill": `${max > min ? Math.round(((raiseTo - min) / (max - min)) * 100) : 100}%` } as CSSProperties}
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
        )}
        {legal.canRaise && (
          <button className="act act-raise" onClick={() => onAct("raise", fixedSize ? min : raiseTo)}>
            {raiseButtonLabel(legal, fixedSize ? min : raiseTo)}
          </button>
        )}
        {allInButton && (
          <button className="act act-allin" onClick={() => onAct("raise", max)}>
            All-in
          </button>
        )}
      </div>
      {note && <p className="muted small note">{note}</p>}
    </div>
  );
}
