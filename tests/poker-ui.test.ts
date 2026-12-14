import { describe, expect, it } from "vitest";
import { createRequire } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import {
  bettingNote,
  buyInChoice,
  cardName,
  cardSrc,
  lobbyDefaults,
  logLine,
  raiseButtonLabel,
  raisePresets,
  seatPositions,
  stakesLabel,
  waitingNote,
} from "@/lib/poker-ui";
import type { HandView, Legal, Settings } from "@/lib/types";

const require = createRequire(import.meta.url);
const { cleanSettings } = require("../server/src/room.js");
const { fullDeck } = require("../server/src/cards.js");

const legal = (over: Partial<Legal> = {}): Legal => ({
  canFold: true,
  canCheck: false,
  toCall: 20,
  canRaise: true,
  minRaiseTo: 60,
  maxRaiseTo: 1000,
  allInTo: 1000,
  isBet: false,
  structure: "nl",
  raisesLeft: null,
  ...over,
});
const hand = (over: Partial<HandView> = {}): HandView => ({
  id: 3,
  street: "flop",
  board: ["Ah", "Kd", "7c"],
  pot: 100,
  currentBet: 40,
  toAct: 0,
  sbSeat: 1,
  bbSeat: 2,
  log: [],
  result: null,
  ...over,
});

describe("card art", () => {
  it("has an image in public/cards for every card the server can deal, plus the back", () => {
    for (const code of fullDeck() as string[]) {
      const file = path.join("public", cardSrc(code));
      expect(existsSync(file), file).toBe(true);
    }
    expect(cardSrc("??")).toBe("/cards/back.webp");
    expect(existsSync("public/cards/back.webp")).toBe(true);
  });

  it("records where the art comes from and its licenses", () => {
    const credits = readFileSync("public/cards/CREDITS.md", "utf8");
    expect(credits).toMatch(/public domain/i);
    expect(credits).toMatch(/LGPL/);
    expect(existsSync("public/cards/LICENSE-card-back-LGPL-2.1.txt")).toBe(true);
  });

  it("names cards for screen readers", () => {
    expect(cardName("As")).toBe("Ace of spades");
    expect(cardName("Th")).toBe("10 of hearts");
    expect(cardName("2c")).toBe("2 of clubs");
    expect(cardName("??")).toBe("Face-down card");
    expect(cardSrc("Qd")).toBe("/cards/Qd.webp");
  });
});

describe("stakes", () => {
  it("quotes big-bet games by blinds and limit games by bet sizes", () => {
    expect(stakesLabel("nl", 5, 10)).toBe("No-Limit Hold'em 5/10");
    expect(stakesLabel("pl", 1, 2)).toBe("Pot-Limit Hold'em 1/2");
    expect(stakesLabel("fl", 5, 10)).toBe("Fixed-Limit Hold'em 10/20");
  });
});

describe("raise presets", () => {
  it("sizes no-limit raises from the pot after calling, inside the legal range", () => {
    // Pot 100 (including the 40 bet), 20 to call: a pot raise goes to 40 + 120 = 160.
    const p = raisePresets(legal(), hand());
    expect(p.map((x) => x.label)).toEqual(["Min", "½ pot", "¾ pot", "Pot", "All-in"]);
    expect(p.find((x) => x.label === "Pot")!.to).toBe(160);
    expect(p.find((x) => x.label === "½ pot")!.to).toBe(100);
    expect(p.find((x) => x.label === "All-in")!.to).toBe(1000);
    for (const x of p) {
      expect(x.to).toBeGreaterThanOrEqual(60);
      expect(x.to).toBeLessThanOrEqual(1000);
    }
  });

  it("gives pot-limit no all-in button and stops at the pot", () => {
    const p = raisePresets(legal({ structure: "pl", maxRaiseTo: 160 }), hand());
    expect(p.map((x) => x.label)).not.toContain("All-in");
    expect(Math.max(...p.map((x) => x.to))).toBe(160);
  });

  it("drops sizes that collapse together for a short stack", () => {
    const p = raisePresets(legal({ minRaiseTo: 60, maxRaiseTo: 70, allInTo: 70 }), hand());
    const tos = p.map((x) => x.to);
    expect(new Set(tos).size).toBe(tos.length);
  });

  it("has no presets in fixed-limit or when raising isn't allowed", () => {
    expect(raisePresets(legal({ structure: "fl", minRaiseTo: 60, maxRaiseTo: 60 }), hand())).toEqual([]);
    expect(raisePresets(legal({ canRaise: false, minRaiseTo: null, maxRaiseTo: null }), hand())).toEqual([]);
  });
});

describe("labels and notes", () => {
  it("labels bets, raises and all-ins", () => {
    expect(raiseButtonLabel(legal({ isBet: true }), 50)).toBe("Bet 50");
    expect(raiseButtonLabel(legal(), 120)).toBe("Raise to 120");
    expect(raiseButtonLabel(legal(), 1000)).toBe("All-in 1000");
  });

  it("explains fixed-limit caps and pot-limit maximums", () => {
    expect(bettingNote(legal({ structure: "fl", raisesLeft: 2 }), hand())).toBe("2 raises left this round.");
    expect(bettingNote(legal({ structure: "fl", raisesLeft: 1 }), hand())).toBe("1 raise left this round.");
    expect(bettingNote(legal({ structure: "fl", raisesLeft: null }), hand())).toMatch(/Heads-up/);
    expect(bettingNote(legal({ structure: "fl", canRaise: false }), hand({ capped: true }))).toBe("Betting is capped this round.");
    expect(bettingNote(legal({ structure: "pl", maxRaiseTo: 160 }), hand())).toBe("Pot-limit: up to 160.");
    expect(bettingNote(legal(), hand())).toBe("");
  });

  it("writes log lines with player names", () => {
    expect(logLine({ seat: 2, action: "raises to", amount: 60 }, (s) => `P${s}`)).toBe("P2 raises to 60");
    expect(logLine({ action: "flop" }, () => "x")).toBe("flop");
  });

  it("tells a waiting player why they aren't in the hand", () => {
    const base = { handLive: false, toActName: null, seated: true, waitBB: false, postBB: false, sittingOut: false, running: true };
    expect(waitingNote({ ...base, handLive: true, toActName: "Ana" })).toBe("Waiting for Ana…");
    expect(waitingNote({ ...base, seated: false })).toMatch(/empty seat/);
    expect(waitingNote({ ...base, waitBB: true })).toMatch(/big blind reaches you/);
    expect(waitingNote({ ...base, waitBB: true, postBB: true })).toMatch(/post a big blind/);
    expect(waitingNote({ ...base, sittingOut: true })).toBe("You're sitting out.");
  });
});

describe("seat layout", () => {
  it("puts your own seat at the bottom centre of the table", () => {
    const pos = seatPositions(6, 3);
    expect(pos[3].left).toBeCloseTo(50, 0);
    expect(pos[3].top).toBeGreaterThan(85);
    expect(pos.every((p) => p.left > 0 && p.left < 100 && p.top > 0 && p.top < 100)).toBe(true);
  });
});

describe("buy-ins match the server", () => {
  it("uses the same default limits as the server for every structure", () => {
    for (const structure of ["nl", "pl", "fl"] as const) {
      for (const bigBlind of [2, 10, 50]) {
        const ui = lobbyDefaults(structure, bigBlind);
        const server = cleanSettings({ structure, bigBlind });
        expect(ui.min, `${structure} ${bigBlind} min`).toBe(server.minBuyIn);
        expect(ui.max, `${structure} ${bigBlind} max`).toBe(server.maxBuyIn);
        // The server refuses a minimum below the floor and raises it to the floor.
        expect(cleanSettings({ structure, bigBlind, minBuyIn: 1 }).minBuyIn).toBe(ui.floor);
      }
    }
  });

  it("lets a returning player keep the chips they left with", () => {
    const settings = cleanSettings({ bigBlind: 10 }) as Settings;
    expect(buyInChoice(settings, 2500)).toEqual({ fixed: true, amount: 2500 });
    const fresh = buyInChoice(settings, null);
    expect(fresh.fixed).toBe(false);
    if (!fresh.fixed) {
      expect(fresh.min).toBe(400);
      expect(fresh.max).toBe(1000);
    }
    // Below the minimum you buy in again.
    expect(buyInChoice(settings, 50).fixed).toBe(false);
  });
});
