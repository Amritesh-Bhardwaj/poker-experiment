import Card from "./Card";
import type { SeatView } from "@/lib/types";

type Props = {
  seat: NonNullable<SeatView>;
  isMe: boolean;
  acting: boolean;
  isButton: boolean;
  blind: "SB" | "BB" | null;
  timeLeft: number | null; // 0..1 of the action clock, when this seat is acting
  handName: string | null; // shown at showdown
  winner: boolean;
  mucked: boolean;
  winningCards: Set<string>;
  canRemove: boolean;
  onRemove: () => void;
};

function botLabel(botType: string | null) {
  return botType === "llm" ? "LLM" : "AI";
}

export default function Seat({ seat: s, isMe, acting, isButton, blind, timeLeft, handName, winner, mucked, winningCards, canRemove, onRemove }: Props) {
  const status = s.sittingOut ? "Sitting out" : s.waitBB && !s.inHand ? (s.postBB ? "Posts next hand" : "Waiting for big blind") : s.allIn ? "All-in" : s.folded ? "Folded" : null;
  return (
    <div
      className={`seat${acting ? " acting" : ""}${s.folded ? " folded" : ""}${isMe ? " me" : ""}${winner ? " winner" : ""}${s.sittingOut ? " away" : ""}`}
      data-testid={`seat-${s.seat}`}
    >
      <div className="hole">
        {s.cards?.map((c, k) => (
          <Card key={k} code={c} size="sm" highlight={winningCards.has(c)} />
        ))}
      </div>
      <div className="nameplate">
        <div className="name-row">
          <span className="name">{s.name}</span>
          {s.isBot && <span className="badge">{botLabel(s.botType)}</span>}
        </div>
        <span className="stack">{s.stack.toLocaleString("en-US")}</span>
        {timeLeft !== null && (
          <span className="clock" aria-label="time to act">
            <span style={{ width: `${Math.round(timeLeft * 100)}%` }} />
          </span>
        )}
      </div>
      <div className="tags">
        {isButton && (
          <span className="dealer" title="Dealer button">
            D
          </span>
        )}
        {blind && <span className="tag blind">{blind}</span>}
        {status && <span className="tag">{status}</span>}
        {handName && <span className={`tag${winner ? " win" : ""}`}>{handName}</span>}
        {mucked && <span className="tag">Mucked</span>}
      </div>
      {canRemove && (
        <button className="tiny" onClick={onRemove}>
          Remove
        </button>
      )}
    </div>
  );
}
