import type { CSSProperties } from "react";
import Card from "./Card";
import type { SeatView } from "@/lib/types";
import { avatarHue, portraitSrc } from "@/lib/poker-ui";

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

// A square portrait picked from the player's name (art: public/avatars/CREDITS.md), on a
// backdrop tinted for that name. AI players carry a small robot badge in the corner.
export function Avatar({ name, isBot, size = "md" }: { name: string; isBot: boolean; size?: "md" | "lg" }) {
  return (
    <span className={`avatar avatar-${size}`} style={{ "--hue": avatarHue(name) } as CSSProperties} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="avatar-img" src={portraitSrc(name)} alt="" width={96} height={96} draggable={false} />
      {isBot && (
        <span className="avatar-bot">
          <BotGlyph />
        </span>
      )}
    </span>
  );
}

function BotGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true">
      <rect x="11" y="2" width="2" height="4" rx="1" />
      <circle cx="12" cy="2.2" r="1.6" />
      <rect x="4" y="6" width="16" height="13" rx="4" />
      <circle cx="9" cy="12" r="2" className="bot-eye" />
      <circle cx="15" cy="12" r="2" className="bot-eye" />
    </svg>
  );
}

// The action clock: a bar under the name plate that runs down, red when it's nearly out.
function Clock({ left }: { left: number }) {
  return (
    <span
      className={`seat-clock${left < 0.25 ? " hurry" : ""}`}
      role="timer"
      aria-label="time to act"
      style={{ "--left": `${Math.round(left * 100)}%` } as CSSProperties}
    >
      <span />
    </span>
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
      <div className="plate">
        <Avatar name={s.name} isBot={s.isBot} />
        <div className="plate-info">
          <span className="name-row">
            <span className="name" title={s.name}>
              {s.name}
            </span>
            {s.isBot && <span className="badge">{botLabel(s.botType)}</span>}
          </span>
          <span className="stack" data-testid={`stack-${s.seat}`}>
            {s.stack.toLocaleString("en-US")}
          </span>
        </div>
        {blind && <span className={`blind blind-${blind.toLowerCase()}`}>{blind}</span>}
        {timeLeft !== null && <Clock left={timeLeft} />}
      </div>
      <div className="tags">
        {status && <span className={`tag${s.allIn ? " allin" : ""}`}>{status}</span>}
        {!status && lastAction && !handName && (
          <span className={`tag action act-${lastAction.split(" ")[0].toLowerCase()}`} key={lastAction}>
            {lastAction}
          </span>
        )}
        {handName && <span className={`tag${winner ? " win" : ""}`}>{handName}</span>}
        {mucked && <span className="tag">Mucked</span>}
      </div>
    </div>
  );
}
