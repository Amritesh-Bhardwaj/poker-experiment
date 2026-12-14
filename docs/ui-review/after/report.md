# UI review: after

Site: http://localhost:3000. 2026-12-14T22:42:07.713Z.

**Average screen score: 64/100** across 22 screens. Findings: 18 high, 140 medium, 57 low.

## phone (390x844)

| Screen | Score | High | Medium | Low | Layout shift |
|---|---|---|---|---|---|
| The lobby on first visit (`phone-01-lobby.png`) | 90 | 1 | 0 | 0 | 0 |
| A new table before anyone sits (`phone-02-table-empty.png`) | 91 | 0 | 2 | 1 | 0 |
| Choosing a buy-in for a seat (`phone-03-buy-in.png`) | 91 | 0 | 2 | 1 | 0 |
| Seated with two AI players, before dealing (`phone-04-seated.png`) | 67 | 1 | 5 | 3 | 0 |
| Your turn, preflop (`phone-05-my-turn-preflop.png`) | 0 | 3 | 18 | 3 | 0.141 |
| Your turn, flop (`phone-06-my-turn-flop.png`) | 7 | 1 | 20 | 3 | 0.141 |
| Your turn, turn (`phone-07-my-turn-turn.png`) | 7 | 1 | 20 | 3 | 0.141 |
| Your turn, river (`phone-08-my-turn-river.png`) | 7 | 1 | 20 | 3 | 0.141 |
| End of a hand (`phone-09-hand-result-1.png`) | 49 | 2 | 7 | 3 | 0 |
| Picking a raise size (`phone-10-raise-sizing.png`) | 0 | 3 | 19 | 3 | 0.141 |
| End of a hand (`phone-11-hand-result-2.png`) | 29 | 4 | 7 | 3 | 0.424 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| high | contrast | span.gold "Table" | Contrast 1.00:1, needs 3:1 (background is a gradient, approximate) | 1 |
| high | layout-shift |  | Layout shift score 0.424 (good is under 0.1) | 1 |
| high | overlap | button.primary "Start dealing" | 67% of the smaller one is covered by button | 1 |
| high | overlap | [data-testid=seat-2] | 50% of the smaller one is covered by div.bet "10" | 2 |
| high | overlap | button.act-call "Call 10" | 59% of the smaller one is covered by button | 1 |
| high | overlap | input "Raise amount" | 73% of the smaller one is covered by button | 5 |
| high | overlap | span.tag.win "Pair" | 100% of the smaller one is covered by button | 1 |
| high | overlap | span.tag "Pair" | 100% of the smaller one is covered by button | 1 |
| high | overlap | span.dealer "D" | 100% of the smaller one is covered by [data-testid=seat-1] | 2 |
| high | overlap | span.tag.win "Two Pair" | 100% of the smaller one is covered by button | 1 |
| high | overlap | span.tag "Folded" | 100% of the smaller one is covered by button | 1 |
| medium | contrast | button.danger.act-fold "Fold" | Contrast 3.21:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | contrast | button.act-call "Call 10" | Contrast 3.16:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | contrast | button.act-call "Check" | Contrast 3.16:1, needs 4.5:1 (background is a gradient, approximate) | 4 |
| medium | contrast | span.award "+30" | Contrast 4.41:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | contrast | span.award "+60" | Contrast 4.41:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | layout-shift |  | Layout shift score 0.141 (good is under 0.1) | 5 |
| medium | overflow | button | Sticks out of its container section.dock "Controls" by 77px | 1 |
| medium | overlap | button "Add gpt-oss (no key yet)" | 16% of the smaller one is covered by button | 1 |
| medium | overlap | img.card.card-md "7 of spades" | 21% of the smaller one is covered by [data-testid=seat-1] | 4 |
| medium | overlap | button.danger.act-fold "Fold" | 18% of the smaller one is covered by button | 1 |
| medium | overlap | button.chip-btn "½ pot" | 15% of the smaller one is covered by button | 4 |
| medium | overlap | button.chip-btn "¾ pot" | 15% of the smaller one is covered by button | 5 |
| medium | overlap | button.chip-btn "Pot" | 15% of the smaller one is covered by button | 4 |
| medium | overlap | button "Leave seat" | 20% of the smaller one is covered by button | 7 |
| medium | overlap | button "Pause after this hand" | 40% of the smaller one is covered by button | 7 |
| medium | overlap | img.card.card-sm "Face-down card" | 34% of the smaller one is covered by span.tag.action "Check" | 3 |
| medium | overlap | button.act-call "Check" | 31% of the smaller one is covered by button | 4 |
| medium | overlap | button.primary.act-raise "Bet 10" | 20% of the smaller one is covered by button | 3 |
| medium | overlap | [data-testid=seat-0] | 17% of the smaller one is covered by button | 2 |
| medium | overlap | div.nameplate "Bot phone 1,020" | 21% of the smaller one is covered by button | 1 |
| medium | overlap | img.card.card-md "3 of clubs" | 21% of the smaller one is covered by [data-testid=seat-1] | 1 |
| medium | overlap | img.card.card-sm "Face-down card" | 29% of the smaller one is covered by span.tag.action "Call" | 1 |
| medium | overlap | button.primary.act-raise "Raise to 30" | 20% of the smaller one is covered by button | 1 |
| medium | overlap | button.chip-btn.active "Pot" | 15% of the smaller one is covered by button | 1 |
| medium | overlap | button.chip-btn "All-in" | 15% of the smaller one is covered by button | 1 |
| medium | overlap | div.nameplate "Bot phone 1,050" | 21% of the smaller one is covered by button | 1 |
| medium | tap-target | a.brand "Pocket Table lobby" | 30x44px, smaller than 44x44px | 10 |
| medium | tap-target | button.icon-btn "Sound on" | 42x44px, smaller than 44x44px | 10 |
| medium | tap-target | button.chip-btn.active "Min" | 50x36px, smaller than 44x44px | 4 |
| medium | tap-target | button.chip-btn "½ pot" | 62x36px, smaller than 44x44px | 4 |
| medium | tap-target | button.chip-btn "¾ pot" | 63x36px, smaller than 44x44px | 5 |
| medium | tap-target | button.chip-btn "Pot" | 49x36px, smaller than 44x44px | 4 |
| medium | tap-target | button.chip-btn "All-in" | 61x36px, smaller than 44x44px | 5 |
| medium | tap-target | button.chip-btn "Min" | 50x36px, smaller than 44x44px | 1 |
| medium | tap-target | button.chip-btn.active "Pot" | 49x36px, smaller than 44x44px | 1 |
| low | truncated | span.game-name "No-Limit Hold'em 5/10" | Text is cut off: "No-Limit Hold'em 5/10" | 10 |
| low | truncated | span.name "Odds Oracle" | Text is cut off: "Odds Oracle" | 8 |
| low | truncated | span.name "Calculator Cat" | Text is cut off: "Calculator Cat" | 8 |

Steps:

- Created table TWTWSC
- Sat down
- Added two AI players
- Started dealing
- Hand 0 preflop (0-preflop): acted
- Hand 1 flop (1-flop): acted
- Hand 1 turn (1-turn): acted
- Hand 1 river (1-river): acted
- Hand 2: raised with a preset
- Hand 2 flop (2-flop): acted
- Hand 2 turn (2-turn): acted
- Hand 2 river (2-river): acted
- Hand 3 preflop (3-preflop): acted
- Hand 3 flop (3-flop): acted
- Hand 3 flop (3-flop): acted
- Hand 3 turn (3-turn): acted
- Hand 3 turn (3-turn): acted
- Hand 3 river (3-river): acted
- Hand 3 river (3-river): acted
- Played to hand 4

## desktop (1440x900)

| Screen | Score | High | Medium | Low | Layout shift |
|---|---|---|---|---|---|
| The lobby on first visit (`desktop-01-lobby.png`) | 90 | 1 | 0 | 0 | 0 |
| A new table before anyone sits (`desktop-02-table-empty.png`) | 99 | 0 | 0 | 1 | 0 |
| Choosing a buy-in for a seat (`desktop-03-buy-in.png`) | 99 | 0 | 0 | 1 | 0 |
| Seated with two AI players, before dealing (`desktop-04-seated.png`) | 93 | 0 | 1 | 3 | 0 |
| Your turn, preflop (`desktop-05-my-turn-preflop.png`) | 84 | 0 | 3 | 4 | 0.052 |
| Your turn, flop (`desktop-06-my-turn-flop.png`) | 84 | 0 | 3 | 4 | 0.052 |
| Your turn, turn (`desktop-07-my-turn-turn.png`) | 84 | 0 | 3 | 4 | 0.052 |
| Your turn, river (`desktop-08-my-turn-river.png`) | 84 | 0 | 3 | 4 | 0.052 |
| End of a hand (`desktop-09-hand-result-1.png`) | 89 | 0 | 2 | 3 | 0 |
| Picking a raise size (`desktop-10-raise-sizing.png`) | 88 | 0 | 2 | 4 | 0.052 |
| End of a hand (`desktop-11-hand-result-2.png`) | 85 | 0 | 3 | 3 | 0.155 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| high | contrast | span.gold "Table" | Contrast 1.00:1, needs 3:1 (background is a gradient, approximate) | 1 |
| medium | contrast | button.danger.act-fold "Fold" | Contrast 3.21:1, needs 4.5:1 (background is a gradient, approximate) | 4 |
| medium | contrast | button.act-call "Call 10" | Contrast 3.16:1, needs 4.5:1 (background is a gradient, approximate) | 2 |
| medium | contrast | button.act-call "Call 50" | Contrast 3.16:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | contrast | button.act-call "Call 80" | Contrast 3.16:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | contrast | span.award "+310" | Contrast 4.41:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | contrast | button.act-call "Check" | Contrast 3.16:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | contrast | span.award "+60" | Contrast 4.41:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | layout-shift |  | Layout shift score 0.155 (good is under 0.1) | 1 |
| medium | overlap | button "Add gpt-oss (no key yet)" | 21% of the smaller one is covered by button | 1 |
| medium | overlap | button "Pause after this hand" | 40% of the smaller one is covered by button | 7 |
| low | truncated | [data-testid=hand-number] | Text is cut off: "Hand -" | 3 |
| low | truncated | span.name "Odds Oracle" | Text is cut off: "Odds Oracle" | 8 |
| low | truncated | span.name "Calculator Cat" | Text is cut off: "Calculator Cat" | 8 |
| low | truncated | span.name "Bot desktop" | Text is cut off: "Bot desktop" | 5 |
| low | truncated | [data-testid=hand-number] | Text is cut off: "Hand 1" | 7 |

Steps:

- Created table 4KPLEK
- Sat down
- Added two AI players
- Started dealing
- Hand 0 preflop (0-preflop): acted
- Hand 1 flop (1-flop): acted
- Hand 1 turn (1-turn): acted
- Hand 1 river (1-river): acted
- Hand 2: raised with a preset
- Hand 2 flop (2-flop): acted
- Hand 2 turn (2-turn): acted
- Hand 2 river (2-river): acted
- Hand 3 preflop (3-preflop): acted
- Hand 3 flop (3-flop): acted
- Hand 3 turn (3-turn): acted
- Hand 3 turn (3-turn): acted
- Hand 3 river (3-river): acted
- Played to hand 4
