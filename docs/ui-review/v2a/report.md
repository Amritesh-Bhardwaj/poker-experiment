# UI review: v2a

Site: http://localhost:3000. 2026-12-15T01:43:53.907Z.

**Average screen score: 71/100** across 55 screens. Findings: 74 high, 186 medium, 120 low.

## phone (390x844)

| Screen | Score | High | Medium | Low | Layout shift |
|---|---|---|---|---|---|
| The lobby on first visit (`phone-01-lobby.png`) | 91 | 0 | 2 | 1 | 0 |
| A new table before anyone sits (`phone-02-table-empty.png`) | 63 | 0 | 9 | 1 | 0 |
| Choosing a buy-in for a seat (`phone-03-buy-in.png`) | 63 | 0 | 9 | 1 | 0 |
| Seated with two AI players, before dealing (`phone-04-seated.png`) | 87 | 1 | 0 | 3 | 0 |
| Your turn, preflop (`phone-05-my-turn-preflop.png`) | 45 | 2 | 8 | 3 | 0.084 |
| Your turn, flop (`phone-06-my-turn-flop.png`) | 36 | 2 | 10 | 4 | 0.075 |
| Your turn, turn (`phone-07-my-turn-turn.png`) | 48 | 2 | 7 | 4 | 0.072 |
| Your turn, river (`phone-08-my-turn-river.png`) | 48 | 2 | 7 | 4 | 0.072 |
| End of a hand (`phone-09-hand-result-1.png`) | 96 | 0 | 0 | 4 | 0 |
| Picking a raise size (`phone-10-raise-sizing.png`) | 49 | 2 | 7 | 3 | 0.027 |
| End of a hand (`phone-11-hand-result-2.png`) | 92 | 0 | 1 | 4 | 0.211 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| high | contrast | button.primary "Start dealing" | Contrast 1.13:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| high | contrast | span.blind.blind-sb "SB" | Contrast 2.89:1, needs 4.5:1 (background is a gradient, approximate) | 5 |
| high | contrast | button.act.act-call "Call 10" | Contrast 2.56:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| high | contrast | button.act.act-call "Call 20" | Contrast 2.56:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| high | contrast | button.act.act-call "Check" | Contrast 2.56:1, needs 4.5:1 (background is a gradient, approximate) | 3 |
| medium | contrast | span.blind.blind-bb "BB" | Contrast 3.21:1, needs 4.5:1 (background is a gradient, approximate) | 5 |
| medium | contrast | button.act.act-fold "Fold" | Contrast 3.75:1, needs 4.5:1 (background is a gradient, approximate) | 2 |
| medium | contrast | button.act.act-raise "Raise to 20" | Contrast 3.59:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | contrast | span.tag.action "Check" | Contrast 4.38:1, needs 4.5:1 | 3 |
| medium | contrast | button.act.act-raise "Raise to 40" | Contrast 3.59:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | contrast | button.act.act-raise "Bet 10" | Contrast 3.59:1, needs 4.5:1 (background is a gradient, approximate) | 2 |
| medium | contrast | span.tag.action "Call" | Contrast 4.38:1, needs 4.5:1 | 1 |
| medium | contrast | button.act.act-raise "Raise to 30" | Contrast 3.59:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | layout-shift |  | Layout shift score 0.211 (good is under 0.1) | 1 |
| medium | overlap | [data-testid=seat-2] | 41% of the smaller one is covered by img.chip-img in chip-col (<img class="chip-img" alt="" width="64" height="38" draggabl) | 3 |
| medium | tap-target | a "ToonHead" | 62x17px, smaller than 44x44px | 1 |
| medium | tap-target | a "CC BY 4.0" | 258x36px, smaller than 44x44px | 1 |
| medium | tap-target | button.sit "Sit here, seat 1" | 58x40px, smaller than 44x44px | 1 |
| medium | tap-target | button.sit "Sit here, seat 2" | 58x40px, smaller than 44x44px | 2 |
| medium | tap-target | button.sit "Sit here, seat 3" | 58x40px, smaller than 44x44px | 2 |
| medium | tap-target | button.sit "Sit here, seat 4" | 58x40px, smaller than 44x44px | 2 |
| medium | tap-target | button.sit "Sit here, seat 5" | 58x40px, smaller than 44x44px | 2 |
| medium | tap-target | button.sit "Sit here, seat 6" | 58x40px, smaller than 44x44px | 2 |
| medium | tap-target | button.sit "Sit here, seat 7" | 58x40px, smaller than 44x44px | 2 |
| medium | tap-target | button.sit "Sit here, seat 8" | 58x40px, smaller than 44x44px | 2 |
| medium | tap-target | button.sit "Sit here, seat 9" | 58x40px, smaller than 44x44px | 2 |
| medium | tap-target | button.sit.active "Sit here, seat 1" | 58x40px, smaller than 44x44px | 1 |
| medium | tap-target | button.chip-btn.active "Min" | 85x40px, smaller than 44x44px | 4 |
| medium | tap-target | button.chip-btn "½ pot" | 85x40px, smaller than 44x44px | 4 |
| medium | tap-target | button.chip-btn "¾ pot" | 85x40px, smaller than 44x44px | 5 |
| medium | tap-target | button.chip-btn "Pot" | 85x40px, smaller than 44x44px | 4 |
| medium | tap-target | button.chip-btn "Min" | 115x40px, smaller than 44x44px | 1 |
| medium | tap-target | button.chip-btn.active "Pot" | 115x40px, smaller than 44x44px | 1 |
| low | truncated | span.settings-sum "No-Limit 5/10 · 9 seats · buy-in 400–1,0" | Text is cut off: "No-Limit 5/10 · 9 seats · buy-" | 1 |
| low | truncated | span.game-name "No-Limit Hold'em 5/10" | Text is cut off: "No-Limit Hold'em 5/10" | 10 |
| low | truncated | span.name "Odds Oracle" | Text is cut off: "Odds Oracle" | 8 |
| low | truncated | span.name "Calculator Cat" | Text is cut off: "Calculator Cat" | 8 |
| low | truncated | strong "Two Pair, Nines and Fives" | Text is cut off: "Two Pair, Nines and Fives" | 4 |
| low | truncated | strong "Two Pair, Queens and Twos" | Text is cut off: "Two Pair, Queens and Twos" | 1 |

Steps:

- Created table EB38RL
- Sat down
- Added two AI players
- Started dealing
- Hand 1 preflop (1-preflop): acted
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
- Hand 3 river (3-river): acted
- Hand 3 river (3-river): acted
- Played to hand 4

## phone-landscape (844x390)

| Screen | Score | High | Medium | Low | Layout shift |
|---|---|---|---|---|---|
| The lobby on first visit (`phone-landscape-01-lobby.png`) | 92 | 0 | 2 | 0 | 0 |
| A new table before anyone sits (`phone-landscape-02-table-empty.png`) | 64 | 0 | 9 | 0 | 0 |
| Choosing a buy-in for a seat (`phone-landscape-03-buy-in.png`) | 64 | 0 | 9 | 0 | 0 |
| Seated with two AI players, before dealing (`phone-landscape-04-seated.png`) | 87 | 1 | 0 | 3 | 0 |
| Your turn, preflop (`phone-landscape-05-my-turn-preflop.png`) | 51 | 3 | 4 | 3 | 0.001 |
| Your turn, flop (`phone-landscape-06-my-turn-flop.png`) | 65 | 2 | 3 | 3 | 0.002 |
| Your turn, turn (`phone-landscape-07-my-turn-turn.png`) | 65 | 2 | 3 | 3 | 0.002 |
| Your turn, river (`phone-landscape-08-my-turn-river.png`) | 65 | 2 | 3 | 3 | 0.002 |
| End of a hand (`phone-landscape-09-hand-result-1.png`) | 96 | 0 | 0 | 4 | 0 |
| Picking a raise size (`phone-landscape-10-raise-sizing.png`) | 43 | 3 | 6 | 3 | 0.002 |
| End of a hand (`phone-landscape-11-hand-result-2.png`) | 84 | 0 | 3 | 4 | 0.003 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| high | contrast | button.primary "Start dealing" | Contrast 1.10:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| high | contrast | span.blind.blind-sb "SB" | Contrast 2.89:1, needs 4.5:1 (background is a gradient, approximate) | 5 |
| high | contrast | button.act.act-call "Call 10" | Contrast 2.56:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| high | contrast | button.act.act-call "Call 20" | Contrast 2.56:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| high | contrast | button.act.act-call "Call 30" | Contrast 2.56:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| high | contrast | button.act.act-call "Check" | Contrast 2.56:1, needs 4.5:1 (background is a gradient, approximate) | 2 |
| high | overlap | [data-testid=seat-1] | 79% of the smaller one is covered by img.chip-img in chip-col (<img class="chip-img" alt="" width="64" height="38" draggabl) | 1 |
| high | overlap | span.dealer "D" | 74% of the smaller one is covered by img.chip-img in chip-col (<img class="chip-img" alt="" width="64" height="38" draggabl) | 1 |
| medium | contrast | span.blind.blind-bb "BB" | Contrast 3.21:1, needs 4.5:1 (background is a gradient, approximate) | 5 |
| medium | contrast | button.act.act-fold "Fold" | Contrast 3.75:1, needs 4.5:1 (background is a gradient, approximate) | 3 |
| medium | contrast | button.act.act-raise "Raise to 20" | Contrast 3.59:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | contrast | button.act.act-raise "Raise to 40" | Contrast 3.59:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | contrast | button.act.act-raise "Raise to 60" | Contrast 3.59:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | contrast | span.tag.action "Check" | Contrast 4.38:1, needs 4.5:1 | 1 |
| medium | contrast | button.act.act-raise "Bet 10" | Contrast 3.59:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | contrast | span.tag.action "Call" | Contrast 4.38:1, needs 4.5:1 | 1 |
| medium | contrast | button.act.act-raise "Raise to 30" | Contrast 3.59:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | overlap | [data-testid=seat-1] | 17% of the smaller one is covered by div.bet "5" | 1 |
| medium | overlap | span.dealer "D" | 37% of the smaller one is covered by [data-testid=seat-0] | 2 |
| medium | overlap | span.dealer "D" | 41% of the smaller one is covered by img.card.card-md "Ace of diamonds" | 2 |
| medium | overlap | span.dealer "D" | 22% of the smaller one is covered by div.bet.bet-me "10" | 1 |
| medium | overlap | [data-testid=seat-1] | 21% of the smaller one is covered by span.tag.win "Two Pair" | 1 |
| medium | tap-target | a "ToonHead" | 62x17px, smaller than 44x44px | 1 |
| medium | tap-target | a "CC BY 4.0" | 60x17px, smaller than 44x44px | 1 |
| medium | tap-target | button.sit "Sit here, seat 1" | 64x36px, smaller than 44x44px | 1 |
| medium | tap-target | button.sit "Sit here, seat 2" | 64x36px, smaller than 44x44px | 2 |
| medium | tap-target | button.sit "Sit here, seat 3" | 64x36px, smaller than 44x44px | 2 |
| medium | tap-target | button.sit "Sit here, seat 4" | 64x36px, smaller than 44x44px | 2 |
| medium | tap-target | button.sit "Sit here, seat 5" | 64x36px, smaller than 44x44px | 2 |
| medium | tap-target | button.sit "Sit here, seat 6" | 64x36px, smaller than 44x44px | 2 |
| medium | tap-target | button.sit "Sit here, seat 7" | 64x36px, smaller than 44x44px | 2 |
| medium | tap-target | button.sit "Sit here, seat 8" | 64x36px, smaller than 44x44px | 2 |
| medium | tap-target | button.sit "Sit here, seat 9" | 64x36px, smaller than 44x44px | 2 |
| medium | tap-target | button.sit.active "Sit here, seat 1" | 64x36px, smaller than 44x44px | 1 |
| low | truncated | span.name "Bot phone-landscape" | Text is cut off: "Bot phone-landscape" | 8 |
| low | truncated | span.name "Odds Oracle" | Text is cut off: "Odds Oracle" | 8 |
| low | truncated | span.name "Calculator Cat" | Text is cut off: "Calculator Cat" | 8 |
| low | truncated | strong "Pair of Queens" | Text is cut off: "Pair of Queens" | 2 |

Steps:

- Created table PPSGC7
- Sat down
- Added two AI players
- Started dealing
- Hand 1 preflop (1-preflop): acted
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

## tablet (768x1024)

| Screen | Score | High | Medium | Low | Layout shift |
|---|---|---|---|---|---|
| The lobby on first visit (`tablet-01-lobby.png`) | 92 | 0 | 2 | 0 | 0 |
| A new table before anyone sits (`tablet-02-table-empty.png`) | 100 | 0 | 0 | 0 | 0 |
| Choosing a buy-in for a seat (`tablet-03-buy-in.png`) | 100 | 0 | 0 | 0 | 0 |
| Seated with two AI players, before dealing (`tablet-04-seated.png`) | 89 | 1 | 0 | 1 | 0 |
| Your turn, preflop (`tablet-05-my-turn-preflop.png`) | 31 | 4 | 7 | 1 | 0.001 |
| Your turn, flop (`tablet-06-my-turn-flop.png`) | 17 | 5 | 8 | 1 | 0 |
| Your turn, turn (`tablet-07-my-turn-turn.png`) | 7 | 6 | 8 | 1 | 0 |
| Your turn, river (`tablet-08-my-turn-river.png`) | 0 | 8 | 7 | 1 | 0 |
| End of a hand (`tablet-09-hand-result-1.png`) | 99 | 0 | 0 | 1 | 0 |
| Picking a raise size (`tablet-10-raise-sizing.png`) | 31 | 4 | 7 | 1 | 0.024 |
| End of a hand (`tablet-11-hand-result-2.png`) | 95 | 0 | 1 | 1 | 0 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| high | contrast | button.primary "Start dealing" | Contrast 1.13:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| high | contrast | span.blind.blind-sb "SB" | Contrast 2.89:1, needs 4.5:1 (background is a gradient, approximate) | 5 |
| high | contrast | button.act.act-call "Call 10" | Contrast 2.56:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| high | contrast | button.act.act-call "Call 20" | Contrast 2.56:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| high | contrast | button.act.act-call "Call 70" | Contrast 2.56:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| high | contrast | button.act.act-call "Call 170" | Contrast 2.56:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| high | contrast | button.act.act-call "Check" | Contrast 2.56:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| high | overlap | [data-testid=seat-2] | 97% of the smaller one is covered by div.bet "10" | 5 |
| high | overlap | [data-testid=seat-2] | 100% of the smaller one is covered by img.chip-img in chip-col (<img class="chip-img" alt="" width="64" height="38" draggabl) | 5 |
| medium | contrast | span.blind.blind-bb "BB" | Contrast 3.21:1, needs 4.5:1 (background is a gradient, approximate) | 5 |
| medium | contrast | button.act.act-fold "Fold" | Contrast 3.75:1, needs 4.5:1 (background is a gradient, approximate) | 4 |
| medium | contrast | button.act.act-raise "Raise to 20" | Contrast 3.59:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | contrast | span.tag.action "Call" | Contrast 4.38:1, needs 4.5:1 | 2 |
| medium | contrast | button.act.act-raise "Raise to 40" | Contrast 3.59:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | contrast | span.tag.action "Check" | Contrast 4.38:1, needs 4.5:1 | 1 |
| medium | contrast | button.act.act-raise "Raise to 140" | Contrast 3.59:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | contrast | button.act.act-raise "Raise to 340" | Contrast 3.59:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | contrast | button.act.act-raise "Raise to 30" | Contrast 3.59:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | overlap | span.dealer "D" | 34% of the smaller one is covered by [data-testid=seat-1] | 2 |
| medium | tap-target | a "ToonHead" | 62x17px, smaller than 44x44px | 1 |
| medium | tap-target | a "CC BY 4.0" | 60x17px, smaller than 44x44px | 1 |
| medium | tap-target | button.chip-btn.active "Min" | 179x40px, smaller than 44x44px | 4 |
| medium | tap-target | button.chip-btn "½ pot" | 179x40px, smaller than 44x44px | 4 |
| medium | tap-target | button.chip-btn "¾ pot" | 179x40px, smaller than 44x44px | 5 |
| medium | tap-target | button.chip-btn "Pot" | 179x40px, smaller than 44x44px | 4 |
| medium | tap-target | button.chip-btn "Min" | 241x40px, smaller than 44x44px | 1 |
| medium | tap-target | button.chip-btn.active "Pot" | 241x40px, smaller than 44x44px | 1 |
| low | truncated | span.name "Calculator Cat" | Text is cut off: "Calculator Cat" | 8 |

Steps:

- Created table FV4XCH
- Sat down
- Added two AI players
- Started dealing
- Hand 1 preflop (1-preflop): acted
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

## tablet-landscape (1024x768)

| Screen | Score | High | Medium | Low | Layout shift |
|---|---|---|---|---|---|
| The lobby on first visit (`tablet-landscape-01-lobby.png`) | 92 | 0 | 2 | 0 | 0 |
| A new table before anyone sits (`tablet-landscape-02-table-empty.png`) | 95 | 0 | 1 | 1 | 0 |
| Choosing a buy-in for a seat (`tablet-landscape-03-buy-in.png`) | 95 | 0 | 1 | 1 | 0 |
| Seated with two AI players, before dealing (`tablet-landscape-04-seated.png`) | 82 | 1 | 1 | 4 | 0 |
| Your turn, preflop (`tablet-landscape-05-my-turn-preflop.png`) | 56 | 2 | 5 | 4 | 0.122 |
| Your turn, flop (`tablet-landscape-06-my-turn-flop.png`) | 60 | 2 | 4 | 4 | 0.022 |
| Your turn, turn (`tablet-landscape-07-my-turn-turn.png`) | 60 | 2 | 4 | 4 | 0.021 |
| Your turn, river (`tablet-landscape-08-my-turn-river.png`) | 60 | 2 | 4 | 4 | 0.021 |
| End of a hand (`tablet-landscape-09-hand-result-1.png`) | 92 | 0 | 1 | 4 | 0 |
| Picking a raise size (`tablet-landscape-10-raise-sizing.png`) | 60 | 2 | 4 | 4 | 0.054 |
| End of a hand (`tablet-landscape-11-hand-result-2.png`) | 92 | 0 | 1 | 4 | 0.064 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| high | contrast | button.primary "Start dealing" | Contrast 1.13:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| high | contrast | span.blind.blind-sb "SB" | Contrast 2.89:1, needs 4.5:1 (background is a gradient, approximate) | 5 |
| high | contrast | button.act.act-call "Call 10" | Contrast 2.56:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| high | contrast | button.act.act-call "Call 20" | Contrast 2.56:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| high | contrast | button.act.act-call "Call 60" | Contrast 2.56:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| high | contrast | button.act.act-call "Call 110" | Contrast 2.56:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| high | contrast | button.act.act-call "Check" | Contrast 2.56:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | contrast | span.blind.blind-bb "BB" | Contrast 3.21:1, needs 4.5:1 (background is a gradient, approximate) | 5 |
| medium | contrast | button.act.act-fold "Fold" | Contrast 3.75:1, needs 4.5:1 (background is a gradient, approximate) | 4 |
| medium | contrast | button.act.act-raise "Raise to 20" | Contrast 3.59:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | contrast | button.act.act-raise "Raise to 40" | Contrast 3.59:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | contrast | button.act.act-raise "Raise to 120" | Contrast 3.59:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | contrast | button.act.act-raise "Raise to 220" | Contrast 3.59:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | contrast | span.tag.action "Call" | Contrast 4.38:1, needs 4.5:1 | 1 |
| medium | contrast | button.act.act-raise "Raise to 30" | Contrast 3.59:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | layout-shift |  | Layout shift score 0.122 (good is under 0.1) | 1 |
| medium | tap-target | a "ToonHead" | 62x17px, smaller than 44x44px | 1 |
| medium | tap-target | a "CC BY 4.0" | 60x17px, smaller than 44x44px | 1 |
| medium | tap-target | button.side-shut.hide-phone "Hide log and chat" | 36x44px, smaller than 44x44px | 10 |
| low | truncated | [data-testid=hand-number] | Text is cut off: "Hand -" | 3 |
| low | truncated | span.name "Bot tablet-landscape" | Text is cut off: "Bot tablet-landscape" | 8 |
| low | truncated | span.name "Odds Oracle" | Text is cut off: "Odds Oracle" | 8 |
| low | truncated | span.name "Calculator Cat" | Text is cut off: "Calculator Cat" | 8 |
| low | truncated | [data-testid=hand-number] | Text is cut off: "Hand 1" | 7 |

Steps:

- Created table V5BYCE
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
- Hand 3 river (3-river): acted
- Hand 3 river (3-river): acted
- Played to hand 4

## desktop (1440x900)

| Screen | Score | High | Medium | Low | Layout shift |
|---|---|---|---|---|---|
| The lobby on first visit (`desktop-01-lobby.png`) | 98 | 0 | 0 | 2 | 0 |
| A new table before anyone sits (`desktop-02-table-empty.png`) | 99 | 0 | 0 | 1 | 0 |
| Choosing a buy-in for a seat (`desktop-03-buy-in.png`) | 99 | 0 | 0 | 1 | 0 |
| Seated with two AI players, before dealing (`desktop-04-seated.png`) | 88 | 1 | 0 | 2 | 0 |
| Your turn, preflop (`desktop-05-my-turn-preflop.png`) | 62 | 2 | 4 | 2 | 0.105 |
| Your turn, flop (`desktop-06-my-turn-flop.png`) | 66 | 2 | 3 | 2 | 0.007 |
| Your turn, turn (`desktop-07-my-turn-turn.png`) | 66 | 2 | 3 | 2 | 0.007 |
| Your turn, river (`desktop-08-my-turn-river.png`) | 66 | 2 | 3 | 2 | 0.007 |
| End of a hand (`desktop-09-hand-result-1.png`) | 98 | 0 | 0 | 2 | 0 |
| Picking a raise size (`desktop-10-raise-sizing.png`) | 66 | 2 | 3 | 2 | 0.009 |
| End of a hand (`desktop-11-hand-result-2.png`) | 98 | 0 | 0 | 2 | 0.021 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| high | contrast | button.primary "Start dealing" | Contrast 1.13:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| high | contrast | span.blind.blind-sb "SB" | Contrast 2.89:1, needs 4.5:1 (background is a gradient, approximate) | 5 |
| high | contrast | button.act.act-call "Call 10" | Contrast 2.56:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| high | contrast | button.act.act-call "Check" | Contrast 2.56:1, needs 4.5:1 (background is a gradient, approximate) | 4 |
| medium | contrast | span.blind.blind-bb "BB" | Contrast 3.21:1, needs 4.5:1 (background is a gradient, approximate) | 5 |
| medium | contrast | button.act.act-fold "Fold" | Contrast 3.75:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | contrast | button.act.act-raise "Raise to 20" | Contrast 3.59:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | contrast | span.tag.action "Check" | Contrast 4.38:1, needs 4.5:1 | 3 |
| medium | contrast | button.act.act-raise "Bet 10" | Contrast 3.59:1, needs 4.5:1 (background is a gradient, approximate) | 3 |
| medium | contrast | span.tag.action "Call" | Contrast 4.38:1, needs 4.5:1 | 1 |
| medium | contrast | button.act.act-raise "Raise to 30" | Contrast 3.59:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | layout-shift |  | Layout shift score 0.105 (good is under 0.1) | 1 |
| low | tap-target | a "ToonHead" | 62x17px, smaller than 24x24px | 1 |
| low | tap-target | a "CC BY 4.0" | 60x17px, smaller than 24x24px | 1 |
| low | truncated | [data-testid=hand-number] | Text is cut off: "Hand -" | 3 |
| low | truncated | span.name "Calculator Cat" | Text is cut off: "Calculator Cat" | 8 |
| low | truncated | [data-testid=hand-number] | Text is cut off: "Hand 1" | 7 |

Steps:

- Created table LZE3RU
- Sat down
- Added two AI players
- Started dealing
- Hand 1 preflop (1-preflop): acted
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
- Hand 3 river (3-river): acted
- Played to hand 4
