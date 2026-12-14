"use client";

import { useState } from "react";
import { clampInt } from "@/lib/poker-ui";

type Props = {
  title: string;
  min: number;
  max: number;
  initial: number;
  confirmLabel: string;
  note?: string;
  onConfirm: (amount: number) => void;
  onCancel?: () => void;
};

// Choose an amount of play chips between the table's limits.
export default function BuyInForm({ title, min, max, initial, confirmLabel, note, onConfirm, onCancel }: Props) {
  const [raw, setRaw] = useState(String(clampInt(initial, min, max)));
  const amount = clampInt(Number(raw), min, max);
  const fixed = min === max;
  return (
    <form
      className="buyin"
      onSubmit={(e) => {
        e.preventDefault();
        onConfirm(amount);
      }}
    >
      <strong>{title}</strong>
      {fixed ? (
        <span className="muted small">{amount} chips</span>
      ) : (
        <>
          <div className="slider">
            <input type="range" aria-label={`${title} amount`} min={min} max={max} step={1} value={amount} onChange={(e) => setRaw(e.target.value)} />
            <input type="number" aria-label={`${title} chips`} className="amount" min={min} max={max} value={raw} onChange={(e) => setRaw(e.target.value)} onBlur={() => setRaw(String(amount))} />
          </div>
          <span className="muted small">
            Between {min} and {max} play chips.
          </span>
        </>
      )}
      {note && <span className="muted small">{note}</span>}
      <div className="row-buttons">
        <button type="submit" className="primary">
          {confirmLabel} {amount}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
