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

// Avatars are drawn from the player's name: up to two initials on a colour picked from the name,
// so the same player keeps the same look on every screen and no image files are needed.
export function initials(name: string): string {
  const words = (name || "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "?";
  const letters = words.length === 1 ? [...words[0]].slice(0, 2) : [[...words[0]][0], [...words[words.length - 1]][0]];
  return letters.join("").toUpperCase();
}

export function avatarHue(name: string): number {
  let h = 0;
  for (const ch of name || "") h = (h * 31 + ch.codePointAt(0)!) >>> 0;
  return h % 360;
}

// Each player gets one of the 20 portraits in public/avatars (see CREDITS.md there), picked from
// their name so they keep the same face from hand to hand.
export const PORTRAIT_COUNT = 20;
export function portraitSrc(name: string): string {
  let h = 0;
  for (const ch of name || "") h = (h * 131 + ch.codePointAt(0)!) >>> 0;
  return `/avatars/p${String((h % PORTRAIT_COUNT) + 1).padStart(2, "0")}.svg`;
}

// Chips for an amount, counted in big blinds: blue 500, black 100, green 25, red 5, white 1.
// Returns up to `maxStacks` stacks (biggest chips first) of at most `perStack` chips each, so a
// bet looks like a real pile without ever drawing hundreds of chips.
export type ChipColor = "blue" | "black" | "green" | "red" | "white";
const CHIP_VALUES: [ChipColor, number][] = [["blue", 500], ["black", 100], ["green", 25], ["red", 5], ["white", 1]];
export function chipStacks(amount: number, bigBlind: number, maxStacks = 3, perStack = 8): ChipColor[][] {
  if (amount <= 0) return [];
  // One chip unit is a quarter of a big blind, so even small bets show a few chips.
  let left = Math.max(1, Math.round((amount * 4) / Math.max(1, bigBlind)));
  const stacks: ChipColor[][] = [];
  for (const [color, value] of CHIP_VALUES) {
    const n = Math.floor(left / value);
    if (!n) continue;
    left -= n * value;
    stacks.push(Array.from({ length: Math.min(n, perStack) }, () => color));
  }
  if (!stacks.length) stacks.push(["white"]);
  return stacks.slice(0, maxStacks);
}

// The pot as the server counts it includes the bets still sitting in front of players this round.
// The chips in the middle of the table are only what has already been gathered in.
export function potBreakdown(hand: Pick<HandView, "pot"> | null, seats: { streetBet: number }[]): { total: number; gathered: number } {
  if (!hand) return { total: 0, gathered: 0 };
  const out = seats.reduce((s, x) => s + (x?.streetBet || 0), 0);
  return { total: hand.pot, gathered: Math.max(0, hand.pot - out) };
}

// A point part of the way from a seat towards the middle of the table, for bets and the dealer button.
export function towardCentre(pos: { left: number; top: number }, share: number, nudge = 0): { left: number; top: number } {
  const left = 50 + (pos.left - 50) * share;
  const top = 50 + (pos.top - 50) * share;
  // Nudge sideways (along the rail) so the dealer button doesn't sit on top of the bet.
  const dx = pos.top - 50;
  const dy = -(pos.left - 50);
  const len = Math.hypot(dx, dy) || 1;
  return { left: Math.round((left + (dx / len) * nudge) * 10) / 10, top: Math.round((top + (dy / len) * nudge) * 10) / 10 };
}

// How many chips to draw in a bet's stack: more for bigger bets, measured in big blinds.
export function chipCount(amount: number, bigBlind: number): number {
  if (amount <= 0) return 0;
  const bbs = amount / Math.max(1, bigBlind);
  return Math.min(5, Math.max(1, Math.ceil(Math.log2(bbs + 1))));
}

export type SoundCue = "deal" | "flip" | "chips" | "check" | "fold" | "turn" | "win";

type CueSeat = { streetBet: number; folded: boolean } | null;
type CueHand = { id: number; board: string[]; toAct: number; street: string; log: { action: string }[] } | null;

// Which sounds to play when the table moves from one state to the next.
export function soundCues(prev: { hand: CueHand; seats: CueSeat[] } | null, next: { hand: CueHand; seats: CueSeat[] }, mySeat: number): SoundCue[] {
  const cues: SoundCue[] = [];
  const a = prev?.hand ?? null;
  const b = next.hand;
  if (!b) return cues;
  if (!a || a.id !== b.id) {
    cues.push("deal");
  } else {
    if (b.board.length > a.board.length) cues.push("flip");
    const newLog = b.log.slice(a.log.length).map((e) => e.action);
    if (newLog.some((x) => /^(call|bet|raise|.*blind)/.test(x))) cues.push("chips");
    else if (newLog.some((x) => x.startsWith("check"))) cues.push("check");
    if (newLog.some((x) => /fold/.test(x))) cues.push("fold");
    if (a.street !== "done" && b.street === "done") cues.push("win");
  }
  if (b.street !== "done" && b.toAct === mySeat && mySeat >= 0 && (!a || a.toAct !== mySeat || a.id !== b.id)) cues.push("turn");
  return cues;
}

const ACTION_WORDS: [RegExp, string][] = [
  [/^fold/, "Fold"],
  [/^check/, "Check"],
  [/^call/, "Call"],
  [/^bet/, "Bet"],
  [/^raise/, "Raise"],
];

// What each player last did in the current betting round, for the label on their seat.
// `from` is where this round starts in the hand log. Blinds are left out: the seat already
// shows SB and BB.
export function lastActions(log: LogEntry[], from: number): Record<number, string> {
  const out: Record<number, string> = {};
  for (const e of log.slice(Math.max(0, from))) {
    if (e.seat === undefined || e.seat < 0) continue;
    const hit = ACTION_WORDS.find(([re]) => re.test(e.action));
    if (!hit) continue;
    out[e.seat] = /all-in/.test(e.action) ? "All-in" : hit[1];
  }
  return out;
}

// The nine kinds of poker hand, weakest first, with a short example of each.
export const HAND_RANKS: { name: string; example: string }[] = [
  { name: "High Card", example: "Nothing paired, e.g. A K 9 6 3" },
  { name: "Pair", example: "Two of a rank, e.g. 8 8" },
  { name: "Two Pair", example: "Two different pairs, e.g. J J 4 4" },
  { name: "Three of a Kind", example: "Three of a rank, e.g. 7 7 7" },
  { name: "Straight", example: "Five in a row, e.g. 5 6 7 8 9" },
  { name: "Flush", example: "Five of one suit" },
  { name: "Full House", example: "Three of a kind and a pair" },
  { name: "Four of a Kind", example: "Four of a rank, e.g. Q Q Q Q" },
  { name: "Straight Flush", example: "Five in a row, all one suit" },
];
