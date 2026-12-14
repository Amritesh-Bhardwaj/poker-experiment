import type { CSSProperties } from "react";
import Card from "./Card";
import type { SeatView } from "@/lib/types";
import { avatarHue, initials } from "@/lib/poker-ui";

type Props = {
  seat: NonNullable<SeatView>;
  isMe: boolean;
  acting: boolean;
  blind: "SB" | "BB" | null;
  timeLeft: number | null; // 0..1 of the action clock, when this seat is acting
  handName: string | null; // shown at showdown
  winner: boolean;
  mucked: boolean;
  winningCards: Set<string>;
  lastAction?: string | null; // what this player just did this round
  myMade?: Set<string>; // your own cards that make your current hand (your seat only)
};

function botLabel(botType: string | null) {
  return botType === "llm" ? "LLM" : "AI";
}

// A round avatar drawn from the player's name. When the player is acting, a ring around it
// runs down with their clock.
export function Avatar({ name, isBot, timeLeft }: { name: string; isBot: boolean; timeLeft: number | null }) {
  const style = {
    "--hue": avatarHue(name),
    ...(timeLeft !== null ? { "--left": `${Math.round(timeLeft * 100)}%` } : {}),
  } as CSSProperties;
  return (
    <span
      className={`avatar${timeLeft !== null ? " timed" : ""}${timeLeft !== null && timeLeft < 0.25 ? " hurry" : ""}`}
      style={style}
      role={timeLeft !== null ? "timer" : undefined}
      aria-label={timeLeft !== null ? "time to act" : undefined}
      aria-hidden={timeLeft !== null ? undefined : true}
    >
      <span className="avatar-face">{isBot ? <BotGlyph /> : initials(name)}</span>
    </span>
  );
}

function BotGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
      <rect x="11" y="2" width="2" height="4" rx="1" />
      <circle cx="12" cy="2.2" r="1.6" />
      <rect x="4" y="6" width="16" height="13" rx="4" />
      <circle cx="9" cy="12" r="2" className="bot-eye" />
      <circle cx="15" cy="12" r="2" className="bot-eye" />
      <rect x="8.5" y="15.5" width="7" height="1.6" rx="0.8" className="bot-eye" />
    </svg>
  );
}

export default function Seat({ seat: s, isMe, acting, blind, timeLeft, handName, winner, mucked, winningCards, lastAction, myMade }: Props) {
  const status = s.sittingOut ? "Sitting out" : s.waitBB && !s.inHand ? (s.postBB ? "Posts next hand" : "Waiting for big blind") : s.allIn ? "All-in" : s.folded ? "Folded" : null;
  return (
    <div
      className={`seat${acting ? " acting" : ""}${s.folded ? " folded" : ""}${isMe ? " me" : ""}${winner ? " winner" : ""}${s.sittingOut ? " away" : ""}${s.allIn ? " all-in" : ""}`}
      data-testid={`seat-${s.seat}`}
    >
      <div className="hole">
        {s.cards?.map((c, k) => (
          <Card key={`${k}-${c}`} code={c} size={isMe ? "md" : "sm"} highlight={winningCards.has(c)} mine={!!myMade?.has(c)} />
        ))}
      </div>
      <div className="pod">
        <Avatar name={s.name} isBot={s.isBot} timeLeft={timeLeft} />
        <div className="nameplate">
          <div className="name-row">
            <span className="name" title={s.name}>
              {s.name}
            </span>
            {s.isBot && <span className="badge">{botLabel(s.botType)}</span>}
          </div>
          <span className="stack" data-testid={`stack-${s.seat}`}>
            {s.stack.toLocaleString("en-US")}
          </span>
        </div>
      </div>
      <div className="tags">
        {blind && <span className="tag blind">{blind}</span>}
        {status && <span className={`tag${s.allIn ? " allin" : ""}`}>{status}</span>}
        {!status && lastAction && !handName && (
          <span className="tag action" key={lastAction}>
            {lastAction}
          </span>
        )}
        {handName && <span className={`tag${winner ? " win" : ""}`}>{handName}</span>}
        {mucked && <span className="tag">Mucked</span>}
      </div>
    </div>
  );
}
