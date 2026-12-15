import { describe, expect, it } from "vitest";
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import ActionBar from "@/components/ActionBar";
import BuyInForm from "@/components/BuyInForm";
import Card from "@/components/Card";
import Seat, { Avatar } from "@/components/Seat";
import ChipStack from "@/components/Chips";
import HostControls from "@/components/HostControls";
import HandGuide from "@/components/HandGuide";
import type { HandView, Legal, SeatView, TableState } from "@/lib/types";

const require = createRequire(import.meta.url);
const { Table } = require("../server/src/table.js");

const noop = () => {};
const html = (el: React.ReactElement) => renderToStaticMarkup(el);
const count = (s: string, re: RegExp) => (s.match(re) || []).length;

// A real table from the game server, so these tests break if the server's state shape and
// the UI drift apart.
function serverTable(structure: "nl" | "pl" | "fl", players = 3) {
  const t = new Table({ smallBlind: 5, bigBlind: 10, maxSeats: 6, structure });
  for (let i = 0; i < players; i++) t.sit(i, { id: "p" + i, name: "P" + i, stack: 1000 });
  t.startHand();
  return t;
}
function viewForActor(t: InstanceType<typeof Table>) {
  const id = t.seats[t.hand.toAct].id;
  return t.view(id) as Pick<TableState, "legal" | "hand" | "seats" | "mySeat">;
}

describe("ActionBar with live server state", () => {
  it("no-limit: fold, call, raise with a slider and an all-in preset", () => {
    const v = viewForActor(serverTable("nl"));
    const out = html(<ActionBar legal={v.legal!} hand={v.hand!} onAct={noop} />);
    expect(out).toContain(">Fold<");
    expect(out).toContain(">Call 10<");
    expect(out).toContain("Raise to 20");
    expect(out).toContain('type="range"');
    expect(out).toContain('min="20"');
    expect(out).toContain('max="1000"');
    expect(out).toContain(">All-in<");
  });

  it("pot-limit: the slider stops at the pot and there is no all-in button", () => {
    const v = viewForActor(serverTable("pl"));
    const out = html(<ActionBar legal={v.legal!} hand={v.hand!} onAct={noop} />);
    // Under the gun at 5/10: call 10 makes the pot 25, so the most is a raise of 25, to 35.
    expect(out).toContain('max="35"');
    expect(out).not.toContain(">All-in<");
    expect(out).toContain("Pot-limit: up to 35.");
  });

  it("fixed-limit: one raise button of the fixed size and the raises left", () => {
    const v = viewForActor(serverTable("fl"));
    const out = html(<ActionBar legal={v.legal!} hand={v.hand!} onAct={noop} />);
    expect(out).toContain("Raise to 20");
    expect(out).not.toContain('type="range"');
    expect(out).toContain("3 raises left this round.");
  });

  it("fixed-limit heads-up: raising isn't capped", () => {
    const v = viewForActor(serverTable("fl", 2));
    const out = html(<ActionBar legal={v.legal!} hand={v.hand!} onAct={noop} />);
    expect(out).toContain("Heads-up: raising isn&#x27;t capped.");
  });

  it("fixed-limit: once betting is capped, only fold and call are offered", () => {
    const t = serverTable("fl", 3);
    // Raise, re-raise, cap (the big blind counts as the bet).
    for (const to of [20, 30, 40]) t.act(t.seats[t.hand.toAct].id, { type: "raise", amount: to });
    const v = viewForActor(t);
    const out = html(<ActionBar legal={v.legal!} hand={v.hand!} onAct={noop} />);
    expect(out).toContain(">Fold<");
    expect(out).toMatch(/>Call \d+</);
    expect(out).not.toContain("Raise to");
    expect(out).toContain("Betting is capped this round.");
  });
});

describe("ActionBar edge cases", () => {
  const hand: HandView = { id: 1, street: "turn", board: [], pot: 300, currentBet: 200, toAct: 0, sbSeat: 1, bbSeat: 2, log: [], result: null };
  it("says when calling puts you all-in", () => {
    const legal: Legal = { canFold: true, canCheck: false, toCall: 80, canRaise: false, minRaiseTo: null, maxRaiseTo: null, allInTo: 80, isBet: false, structure: "nl", raisesLeft: null };
    const out = html(<ActionBar legal={legal} hand={hand} onAct={noop} />);
    expect(out).toContain("Call all-in 80");
    expect(out).not.toContain("Raise");
  });

  it("offers check and bet when nobody has bet", () => {
    const legal: Legal = { canFold: false, canCheck: true, toCall: 0, canRaise: true, minRaiseTo: 10, maxRaiseTo: 500, allInTo: 500, isBet: true, structure: "nl", raisesLeft: null };
    const out = html(<ActionBar legal={legal} hand={{ ...hand, currentBet: 0 }} onAct={noop} />);
    expect(out).toContain(">Check<");
    expect(out).toContain("Bet 10");
    expect(out).not.toContain(">Fold<");
  });
});

describe("Card", () => {
  it("draws faces from the card art with a readable name", () => {
    const out = html(<Card code="As" />);
    expect(out).toContain('src="/cards/As.webp"');
    expect(out).toContain('alt="Ace of spades"');
  });
  it("draws hidden cards with the card back", () => {
    const out = html(<Card code="??" size="sm" />);
    expect(out).toContain('src="/cards/back.webp"');
    expect(out).toContain('alt="Face-down card"');
    expect(out).toContain("card-back");
  });
  it("marks cards in the winning hand", () => {
    expect(html(<Card code="Kd" highlight />)).toContain("card-win");
  });
  it("lights up your own cards that make your hand", () => {
    expect(html(<Card code="Kd" mine />)).toContain("card-mine");
    expect(html(<Card code="Kd" />)).not.toContain("card-mine");
  });
  it("shows the winner glow, not both, when a card is in the winning hand too", () => {
    const out = html(<Card code="Kd" mine highlight />);
    expect(out).toContain("card-win");
    expect(out).not.toContain("card-mine");
  });
});

describe("HandGuide", () => {
  const pair = { category: 1, name: "Pair", detail: "Pair of Aces", best: ["As", "Ad", "Kc", "9h", "4s"], made: ["As", "Ad"] };
  it("names your best hand and fills the meter up to its rank", () => {
    const out = html(<HandGuide hand={pair} />);
    expect(out).toContain("Your hand");
    expect(out).toContain("Pair of Aces");
    expect(out.match(/class="on"/g)?.length).toBe(2);
  });
  it("lists every ranking best first and marks the one you hold", () => {
    const out = html(<HandGuide hand={pair} />);
    const royal = out.indexOf("Straight Flush");
    const high = out.indexOf("High Card");
    expect(royal).toBeGreaterThan(-1);
    expect(high).toBeGreaterThan(royal);
    expect(out).toMatch(/<li class="current"><span class="rank-name">Pair<\/span>/);
    expect(out).toContain("Only you can see your hand here.");
  });
  it("shows only the rankings when you have no cards", () => {
    const out = html(<HandGuide hand={null} />);
    expect(out).toContain("Hand rankings");
    expect(out).not.toContain("Your hand");
    expect(out).not.toContain('class="current"');
  });
});

describe("Seat", () => {
  const base: NonNullable<SeatView> = {
    seat: 2, id: "p2", name: "Ana", stack: 1234, isBot: false, botType: null, sittingOut: false, waitBB: false,
    postBB: false, inHand: true, folded: false, allIn: false, streetBet: 0, cards: ["??", "??"],
  };
  const props = {
    isMe: false, acting: false, blind: null, timeLeft: null, handName: null, winner: false,
    mucked: false, winningCards: new Set<string>(),
  } as const;

  it("shows name, stack, a portrait, blind and two face-down cards", () => {
    const out = html(<Seat seat={{ ...base, name: "Ana Lima" }} {...props} blind="BB" />);
    expect(out).toContain("Ana Lima");
    expect(out).toContain("1,234");
    expect(out).toMatch(/src="\/avatars\/p\d\d\.svg"/);
    expect(out).toContain(">BB<");
    expect(out).toContain("blind-bb");
    expect(count(out, /back\.webp/g)).toBe(2);
  });

  it("says when a new player is waiting for the big blind", () => {
    expect(html(<Seat seat={{ ...base, inHand: false, cards: null, waitBB: true }} {...props} />)).toContain("Waiting for big blind");
    expect(html(<Seat seat={{ ...base, inHand: false, cards: null, waitBB: true, postBB: true }} {...props} />)).toContain("Posts next hand");
    expect(html(<Seat seat={{ ...base, sittingOut: true }} {...props} />)).toContain("Sitting out");
  });

  it("shows the winning hand and a running clock", () => {
    const out = html(<Seat seat={{ ...base, cards: ["Ah", "Ad"] }} {...props} winner handName="Three of a Kind" acting timeLeft={0.5} />);
    expect(out).toContain("Three of a Kind");
    expect(out).toContain("winner");
    // The clock runs down as a bar under the name plate.
    expect(out).toContain('role="timer"');
    expect(out).toContain("seat-clock");
    expect(out).toContain("--left:50%");
  });

  it("marks a clock that is nearly out", () => {
    expect(html(<Seat seat={base} {...props} acting timeLeft={0.1} />)).toContain("hurry");
    expect(html(<Seat seat={base} {...props} acting timeLeft={0.6} />)).not.toContain("hurry");
  });

  it("labels AI players with a robot badge and no remove button on the felt", () => {
    const out = html(<Seat seat={{ ...base, isBot: true, botType: "llm" }} {...props} />);
    expect(out).toContain(">LLM<");
    expect(out).toContain("avatar-bot");
    expect(html(<Seat seat={base} {...props} />)).not.toContain("avatar-bot");
    expect(out).not.toContain("Remove");
  });

  it("shows what the player just did this round, coloured by the kind of action", () => {
    const raised = html(<Seat seat={base} {...props} lastAction="Raise" />);
    expect(raised).toContain(">Raise<");
    expect(raised).toContain("act-raise");
    expect(html(<Seat seat={base} {...props} lastAction="Call" />)).toContain("act-call");
    // A status such as folded wins over the last action.
    const folded = html(<Seat seat={{ ...base, folded: true }} {...props} lastAction="Fold" />);
    expect(count(folded, />Fold(ed)?</g)).toBe(1);
  });

  it("has no clock when the player isn't acting", () => {
    expect(html(<Seat seat={base} {...props} />)).not.toContain('role="timer"');
  });

  it("draws your own cards larger than other players'", () => {
    expect(html(<Seat seat={{ ...base, cards: ["Ah", "Kd"] }} {...props} isMe />)).toContain("card-md");
    expect(html(<Seat seat={{ ...base, cards: ["Ah", "Kd"] }} {...props} />)).toContain("card-sm");
  });
});

describe("BuyInForm", () => {
  it("offers a range between the table limits", () => {
    const out = html(<BuyInForm title="Buy in" min={400} max={1000} initial={1000} confirmLabel="Sit down with" onConfirm={noop} />);
    expect(out).toContain('min="400"');
    expect(out).toContain('max="1000"');
    expect(out).toContain("Sit down with 1000");
    expect(out).toContain("Between 400 and 1000 play chips.");
  });
  it("keeps a starting amount inside the limits", () => {
    const out = html(<BuyInForm title="Buy in" min={400} max={1000} initial={5000} confirmLabel="Rebuy" onConfirm={noop} />);
    expect(out).toContain("Rebuy 1000");
  });
  it("shows a fixed amount without a slider", () => {
    const out = html(<BuyInForm title="Sit" min={2500} max={2500} initial={2500} confirmLabel="Sit down with" onConfirm={noop} />);
    expect(out).not.toContain('type="range"');
    expect(out).toContain("2500 chips");
  });
});

describe("HostControls", () => {
  const bot: NonNullable<SeatView> = {
    seat: 1, id: "b1", name: "Odds Oracle", stack: 1000, isBot: true, botType: "equity", sittingOut: false, waitBB: false,
    postBB: false, inHand: false, folded: false, allIn: false, streetBet: 0, cards: null,
  };
  const props = { seatedCount: 2, seats: [null, bot], llmAvailable: false, send: noop };

  it("keeps only the main setup buttons in the open and the rest in the More menu", () => {
    const out = html(<HostControls {...props} running={false} />);
    const menu = out.indexOf("<details");
    expect(out.indexOf(">Start dealing<")).toBeLessThan(menu);
    expect(out.indexOf(">Add AI player<")).toBeLessThan(menu);
    expect(out.indexOf("Add gpt-oss")).toBeGreaterThan(menu);
    expect(out).toContain(">More<");
  });

  it("puts setup buttons in the open before dealing starts", () => {
    const out = html(<HostControls {...props} running={false} />);
    expect(out).toContain(">Start dealing<");
    expect(out).toContain(">Add AI player<");
    expect(out).toContain("Add gpt-oss (no key yet)");
    expect(out).toContain(">Remove Odds Oracle<");
  });

  it("can't start dealing with one player", () => {
    const out = html(<HostControls {...props} seatedCount={1} running={false} />);
    expect(out).toMatch(/<button class="primary" disabled="">Start dealing/);
    expect(out).toContain("Dealing starts with two players.");
  });

  it("keeps the table clear while a game runs, with players in a menu", () => {
    const out = html(<HostControls {...props} running />);
    expect(out).toContain(">Pause after this hand<");
    expect(out).not.toContain("Start dealing");
    expect(out).toContain("<details");
    expect(out).toContain(">Remove Odds Oracle<");
  });
});

describe("Avatar", () => {
  it("gives a name the same portrait every time, and the robot badge only to AI players", () => {
    const a = html(<Avatar name="Ana" isBot={false} />);
    expect(a).toBe(html(<Avatar name="Ana" isBot={false} />));
    expect(a).toMatch(/src="\/avatars\/p\d\d\.svg"/);
    expect(a).not.toContain("avatar-bot");
    expect(html(<Avatar name="Ana" isBot />)).toContain("avatar-bot");
  });
});

describe("ChipStack", () => {
  it("draws chip images from the licensed chip art, more for bigger amounts", () => {
    const small = html(<ChipStack amount={10} bigBlind={10} />);
    const big = html(<ChipStack amount={4380} bigBlind={10} />);
    expect(small).toContain('src="/chips/white-side.png"');
    expect(count(small, /chip-img/g)).toBe(1);
    expect(count(big, /chip-img/g)).toBeGreaterThan(count(small, /chip-img/g));
    expect(count(big, /chip-col/g)).toBeLessThanOrEqual(3);
  });
  it("draws nothing for an empty amount", () => {
    expect(html(<ChipStack amount={0} bigBlind={10} />)).not.toContain("chip-img");
  });
});
