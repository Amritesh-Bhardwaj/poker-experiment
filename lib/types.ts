// Shapes of the state the game server sends (see server/src/table.js view() and room.js meta()).

export type Structure = "nl" | "pl" | "fl";

export type Legal = {
  canFold: boolean;
  canCheck: boolean;
  toCall: number;
  canRaise: boolean;
  minRaiseTo: number | null;
  maxRaiseTo: number | null;
  allInTo: number;
  isBet: boolean;
  structure: Structure;
  raisesLeft: number | null;
};

export type SeatView = {
  seat: number;
  id: string;
  name: string;
  stack: number;
  isBot: boolean;
  botType: string | null;
  sittingOut: boolean;
  waitBB: boolean;
  postBB: boolean;
  inHand: boolean;
  folded: boolean;
  allIn: boolean;
  streetBet: number;
  cards: string[] | null;
} | null;

export type HandResult = {
  showdown: boolean;
  pots: { amount: number; eligible?: number[]; winners: number[] }[];
  awards: Record<string, number>;
  showOrder?: number[];
  mucked?: number[];
  hands: Record<string, { name: string; best: string[] }>;
};

export type LogEntry = { seat?: number; action: string; amount?: number };

export type HandView = {
  id: number;
  street: string;
  board: string[];
  pot: number;
  currentBet: number;
  toAct: number;
  sbSeat: number;
  bbSeat: number;
  betSize?: number;
  raises?: number;
  capped?: boolean;
  log: LogEntry[];
  result: HandResult | null;
};

export type Settings = {
  structure: Structure;
  startingStack: number;
  minBuyIn: number;
  maxBuyIn: number;
  smallBlind: number;
  bigBlind: number;
  actionSeconds: number;
  maxSeats: number;
};

export type Member = { id: string; name: string; connected: boolean; isBot: boolean; seat: number; bank?: number | null };

export type TableState = {
  smallBlind: number;
  bigBlind: number;
  structure: Structure;
  structureName: string;
  raiseCap: number | null;
  button: number;
  seats: SeatView[];
  mySeat: number;
  legal: Legal | null;
  hand: HandView | null;
  // Your own best hand right now (only ever yours), for the hand-strength guide.
  myHand?: MyHand | null;
  room: {
    code: string;
    hostId: string;
    running: boolean;
    deadline: number | null;
    settings: Settings;
    llmAvailable: boolean;
    llmStats: { decisions: number; fallbacks: number; lastFallback: string | null };
    persistence: boolean;
    members: Member[];
    chat: { name: string; text: string; at: number }[];
  };
  you: { id: string; name: string; isHost: boolean } | null;
};

export type MyHand = {
  category: number; // 0 High Card .. 8 Straight Flush
  name: string;
  detail: string;
  best: string[];
  made: string[];
};
