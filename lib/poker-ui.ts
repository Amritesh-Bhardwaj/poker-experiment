// Pure helpers for the table screen. Kept free of React so they're easy to test.
import type { HandView, Legal, LogEntry, Settings, Structure } from "./types";

const RANK_NAMES: Record<string, string> = {
  A: "Ace", K: "King", Q: "Queen", J: "Jack", T: "10",
  "9": "9", "8": "8", "7": "7", "6": "6", "5": "5", "4": "4", "3": "3", "2": "2",
};
const SUIT_NAMES: Record<string, string> = { s: "spades", h: "hearts", d: "diamonds", c: "clubs" };

export const isHidden = (code: string) => code === "??" || !RANK_NAMES[code?.[0]] || !SUIT_NAMES[code?.[1]];

// Image files in public/cards are named after the server's card codes: "As", "Td", "7c".
export function cardSrc(code: string): string {
  return isHidden(code) ? "/cards/back.webp" : `/cards/${code}.webp`;
}

export function cardName(code: string): string {
  if (isHidden(code)) return "Face-down card";
  return `${RANK_NAMES[code[0]]} of ${SUIT_NAMES[code[1]]}`;
}

export const STRUCTURE_LABELS: Record<Structure, string> = {
  nl: "No-Limit",
  pl: "Pot-Limit",
  fl: "Fixed-Limit",
};

// Limit games are quoted by their two bet sizes (10/20), big-bet games by their blinds (5/10).
export function stakesLabel(structure: Structure, smallBlind: number, bigBlind: number): string {
  const stakes = structure === "fl" ? `${bigBlind}/${bigBlind * 2}` : `${smallBlind}/${bigBlind}`;
  return `${STRUCTURE_LABELS[structure] || STRUCTURE_LABELS.nl} Hold'em ${stakes}`;
}

export type RaisePreset = { label: string; to: number };

// Quick sizes for the raise slider. A pot-sized raise is "call, then raise by the whole pot",
// so it goes to currentBet + (pot + toCall). Fractions use the same base.
export function raisePresets(legal: Legal | null, hand: HandView | null): RaisePreset[] {
  if (!legal?.canRaise || !hand || legal.minRaiseTo == null || legal.maxRaiseTo == null) return [];
  if (legal.structure === "fl" || legal.minRaiseTo === legal.maxRaiseTo) return [];
  const min = legal.minRaiseTo;
  const max = legal.maxRaiseTo;
  const clamp = (n: number) => Math.min(max, Math.max(min, Math.round(n)));
  const base = hand.pot + legal.toCall;
  const out: RaisePreset[] = [
    { label: "Min", to: min },
    { label: "½ pot", to: clamp(hand.currentBet + base / 2) },
    { label: "¾ pot", to: clamp(hand.currentBet + (base * 3) / 4) },
    { label: "Pot", to: clamp(hand.currentBet + base) },
  ];
  if (legal.structure === "nl") out.push({ label: "All-in", to: max });
  // Drop sizes that collapse onto an earlier one (short stacks, tiny pots).
  const seen = new Set<number>();
  return out.filter((p) => (seen.has(p.to) ? false : (seen.add(p.to), true)));
}

export function raiseButtonLabel(legal: Legal, to: number): string {
  const allIn = to === legal.allInTo;
  if (allIn) return `All-in ${to}`;
  return legal.isBet ? `Bet ${to}` : `Raise to ${to}`;
}

// A short note under the action buttons on how betting works right now.
export function bettingNote(legal: Legal | null, hand: HandView | null): string {
  if (!legal || !hand) return "";
  if (legal.structure === "fl") {
    if (!legal.canRaise) return hand.capped ? "Betting is capped this round." : "";
    if (legal.raisesLeft == null) return "Heads-up: raising isn't capped.";
    return `${legal.raisesLeft} ${legal.raisesLeft === 1 ? "raise" : "raises"} left this round.`;
  }
  if (legal.structure === "pl" && legal.canRaise) return `Pot-limit: up to ${legal.maxRaiseTo}.`;
  return "";
}

export function logLine(e: LogEntry, nameOf: (seat: number) => string): string {
  const who = e.seat !== undefined && e.seat >= 0 ? `${nameOf(e.seat)} ` : "";
  return `${who}${e.action}${e.amount ? ` ${e.amount}` : ""}`;
}

// Seats sit around an oval, turned so that your own seat is at the bottom.
export function seatPositions(count: number, mySeat: number): { left: number; top: number }[] {
  const anchor = mySeat >= 0 ? mySeat : 0;
  return Array.from({ length: count }, (_, i) => {
    const angle = Math.PI / 2 + ((i - anchor) * 2 * Math.PI) / count;
    return {
      left: Math.round((50 + 44 * Math.cos(angle)) * 10) / 10,
      top: Math.round((50 + 42 * Math.sin(angle)) * 10) / 10,
    };
  });
}

// What sitting down will cost, mirroring server/src/room.js sit(): coming back with chips at
// least the minimum keeps them; otherwise you choose an amount between the limits.
export function buyInChoice(settings: Settings, bank: number | null | undefined) {
  if (bank != null && bank >= settings.minBuyIn) return { fixed: true as const, amount: bank };
  return {
    fixed: false as const,
    min: settings.minBuyIn,
    max: settings.maxBuyIn,
    amount: Math.min(settings.maxBuyIn, Math.max(settings.minBuyIn, settings.startingStack)),
  };
}

export function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.floor(value)));
}

// The status line for the player who isn't acting right now.
export function waitingNote(opts: {
  handLive: boolean;
  toActName: string | null;
  seated: boolean;
  waitBB: boolean;
  postBB: boolean;
  sittingOut: boolean;
  running: boolean;
}): string {
  if (opts.handLive && opts.toActName) return `Waiting for ${opts.toActName}…`;
  if (!opts.seated) return "Pick an empty seat to play, or watch.";
  if (opts.sittingOut) return "You're sitting out.";
  if (opts.waitBB) return opts.postBB ? "You'll post a big blind and play next hand." : "You'll be dealt in when the big blind reaches you.";
  return opts.running ? "Next hand coming up…" : "Waiting for the host to start.";
}

// Buy-in limits in big blinds, matching server/src/room.js cleanSettings(). The server is
// the authority: it clamps whatever the lobby sends to these floors.
export const BUY_IN_FLOOR_BB: Record<Structure, number> = { nl: 10, pl: 10, fl: 20 };
const DEFAULT_MIN_BB: Record<Structure, number> = { nl: 40, pl: 40, fl: 20 };
const DEFAULT_MAX_BB = 100;

export function lobbyDefaults(structure: Structure, bigBlind: number) {
  return {
    floor: BUY_IN_FLOOR_BB[structure] * bigBlind,
    min: DEFAULT_MIN_BB[structure] * bigBlind,
    max: DEFAULT_MAX_BB * bigBlind,
  };
}
