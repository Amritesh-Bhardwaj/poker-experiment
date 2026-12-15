# UI review: v2e

Site: http://localhost:3000. 2026-12-15T02:14:38.398Z.

**Average screen score: 93/100** across 55 screens. Findings: 23 high, 16 medium, 94 low.

## phone (390x844)

| Screen | Score | High | Medium | Low | Layout shift |
|---|---|---|---|---|---|
| The lobby on first visit (`phone-01-lobby.png`) | 99 | 0 | 0 | 1 | 0 |
| A new table before anyone sits (`phone-02-table-empty.png`) | 99 | 0 | 0 | 1 | 0 |
| Choosing a buy-in for a seat (`phone-03-buy-in.png`) | 99 | 0 | 0 | 1 | 0 |
| Seated with two AI players, before dealing (`phone-04-seated.png`) | 97 | 0 | 0 | 3 | 0 |
| Your turn, preflop (`phone-05-my-turn-preflop.png`) | 97 | 0 | 0 | 3 | 0.006 |
| Your turn, flop (`phone-06-my-turn-flop.png`) | 97 | 0 | 0 | 3 | 0.004 |
| Your turn, turn (`phone-07-my-turn-turn.png`) | 97 | 0 | 0 | 3 | 0.002 |
| Your turn, river (`phone-08-my-turn-river.png`) | 97 | 0 | 0 | 3 | 0.002 |
| End of a hand (`phone-09-hand-result-1.png`) | 96 | 0 | 0 | 4 | 0 |
| Picking a raise size (`phone-10-raise-sizing.png`) | 97 | 0 | 0 | 3 | 0.051 |
| End of a hand (`phone-11-hand-result-2.png`) | 96 | 0 | 0 | 4 | 0.004 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| low | truncated | span.settings-sum "No-Limit 5/10 · 9 seats · buy-in 400–1,0" | Text is cut off: "No-Limit 5/10 · 9 seats · buy-" | 1 |
| low | truncated | span.game-name "No-Limit Hold'em 5/10" | Text is cut off: "No-Limit Hold'em 5/10" | 10 |
| low | truncated | span.name "Odds Oracle" | Text is cut off: "Odds Oracle" | 8 |
| low | truncated | span.name "Calculator Cat" | Text is cut off: "Calculator Cat" | 8 |
| low | truncated | strong "Pair of Sevens" | Text is cut off: "Pair of Sevens" | 1 |
| low | truncated | strong "Pair of Sixes" | Text is cut off: "Pair of Sixes" | 1 |

Steps:

- Created table 2BBWKX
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
- Hand 3 river (3-river): acted
- Played to hand 4

## phone-landscape (844x390)

| Screen | Score | High | Medium | Low | Layout shift |
|---|---|---|---|---|---|
| The lobby on first visit (`phone-landscape-01-lobby.png`) | 32 | 6 | 2 | 0 | 0 |
| A new table before anyone sits (`phone-landscape-02-table-empty.png`) | 100 | 0 | 0 | 0 | 0 |
| Choosing a buy-in for a seat (`phone-landscape-03-buy-in.png`) | 100 | 0 | 0 | 0 | 0 |
| Seated with two AI players, before dealing (`phone-landscape-04-seated.png`) | 97 | 0 | 0 | 3 | 0 |
| Your turn, preflop (`phone-landscape-05-my-turn-preflop.png`) | 97 | 0 | 0 | 3 | 0.001 |
| Your turn, flop (`phone-landscape-06-my-turn-flop.png`) | 96 | 0 | 0 | 4 | 0.006 |
| Your turn, turn (`phone-landscape-07-my-turn-turn.png`) | 96 | 0 | 0 | 4 | 0.002 |
| Your turn, river (`phone-landscape-08-my-turn-river.png`) | 92 | 0 | 1 | 4 | 0.002 |
| End of a hand (`phone-landscape-09-hand-result-1.png`) | 96 | 0 | 0 | 4 | 0 |
| Picking a raise size (`phone-landscape-10-raise-sizing.png`) | 49 | 4 | 2 | 3 | 0.01 |
| End of a hand (`phone-landscape-11-hand-result-2.png`) | 92 | 0 | 1 | 4 | 0.008 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| high | overlap | img.chip-img in chip-col (<img class="chip-img" src="/chips/blue-side.png" alt="" widt) | 77% of the smaller one is covered by img.card.card-md "Ace of spades" | 1 |
| high | overlap | img.chip-img in chip-col (<img class="chip-img" src="/chips/green-side.png" alt="" wid) | 100% of the smaller one is covered by img.card.card-md "King of diamonds" | 1 |
| high | overlap | img.chip-img in chip-col (<img class="chip-img" src="/chips/red-side.png" alt="" width) | 93% of the smaller one is covered by img.card.card-md "King of diamonds" | 1 |
| high | overlap | [data-testid=seat-0] | 100% of the smaller one is covered by img.chip-img in chip-col (<img class="chip-img" alt="" width="64" height="38" draggabl) | 1 |
| medium | overlap | img.chip-img in chip-col (<img class="chip-img" src="/chips/blue-side.png" alt="" widt) | 46% of the smaller one is covered by img.card.card-md "Ace of spades" | 1 |
| medium | overlap | img.card.card-md "King of diamonds" | 18% of the smaller one is covered by div.bet "70" | 1 |
| medium | overlap | span.dealer "D" | 32% of the smaller one is covered by [data-testid=seat-0] | 2 |
| medium | overlap | [data-testid=seat-0] | 26% of the smaller one is covered by div.bet.bet-me "10" | 1 |
| low | truncated | span.name "Bot phone-landscape" | Text is cut off: "Bot phone-landscape" | 8 |
| low | truncated | span.name "Odds Oracle" | Text is cut off: "Odds Oracle" | 8 |
| low | truncated | span.name "Calculator Cat" | Text is cut off: "Calculator Cat" | 8 |
| low | truncated | strong "Two Pair, Kings and Queens" | Text is cut off: "Two Pair, Kings and Queens" | 4 |
| low | truncated | strong "Three Eights" | Text is cut off: "Three Eights" | 1 |

Steps:

- Created table 9863U4
- Sat down
- Added two AI players
- Started dealing
- Hand 0 preflop (0-preflop): acted
- Hand 1 flop (1-flop): acted
- Hand 1 turn (1-turn): acted
- Hand 1 river (1-river): acted
- Hand 2: raised with a preset
- Hand 2 flop (2-flop): acted
- Hand 2 flop (2-flop): acted
- Hand 2 turn (2-turn): acted
- Hand 2 turn (2-turn): acted
- Hand 2 river (2-river): acted
- Hand 2 river (2-river): acted
- Played to hand 4

## tablet (768x1024)

| Screen | Score | High | Medium | Low | Layout shift |
|---|---|---|---|---|---|
| The lobby on first visit (`tablet-01-lobby.png`) | 66 | 1 | 6 | 0 | 0 |
| A new table before anyone sits (`tablet-02-table-empty.png`) | 100 | 0 | 0 | 0 | 0 |
| Choosing a buy-in for a seat (`tablet-03-buy-in.png`) | 100 | 0 | 0 | 0 | 0 |
| Seated with two AI players, before dealing (`tablet-04-seated.png`) | 99 | 0 | 0 | 1 | 0 |
| Your turn, preflop (`tablet-05-my-turn-preflop.png`) | 55 | 4 | 1 | 1 | 0.001 |
| Your turn, flop (`tablet-06-my-turn-flop.png`) | 99 | 0 | 0 | 1 | 0.001 |
| Your turn, turn (`tablet-07-my-turn-turn.png`) | 99 | 0 | 0 | 1 | 0 |
| Your turn, river (`tablet-08-my-turn-river.png`) | 55 | 4 | 1 | 1 | 0 |
| End of a hand (`tablet-09-hand-result-1.png`) | 99 | 0 | 0 | 1 | 0 |
| Picking a raise size (`tablet-10-raise-sizing.png`) | 55 | 4 | 1 | 1 | 0.002 |
| End of a hand (`tablet-11-hand-result-2.png`) | 99 | 0 | 0 | 1 | 0 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| high | overlap | img.chip-img in chip-col (<img class="chip-img" src="/chips/green-side.png" alt="" wid) | 64% of the smaller one is covered by img.card.card-md "King of diamonds" | 1 |
| high | overlap | [data-testid=seat-2] | 93% of the smaller one is covered by img.chip-img in chip-col (<img class="chip-img" alt="" width="64" height="38" draggabl) | 3 |
| medium | overlap | img.chip-img in chip-col (<img class="chip-img" src="/chips/blue-side.png" alt="" widt) | 32% of the smaller one is covered by img.card.card-md "Ace of spades" | 1 |
| medium | overlap | img.chip-img in chip-col (<img class="chip-img" src="/chips/blue-side.png" alt="" widt) | 15% of the smaller one is covered by img.card.card-md "King of diamonds" | 1 |
| medium | overlap | img.chip-img in chip-col (<img class="chip-img" src="/chips/green-side.png" alt="" wid) | 42% of the smaller one is covered by img.card.card-md "King of diamonds" | 1 |
| medium | overlap | img.chip-img in chip-col (<img class="chip-img" src="/chips/red-side.png" alt="" width) | 44% of the smaller one is covered by img.card.card-md "King of diamonds" | 1 |
| medium | overlap | [data-testid=seat-2] | 37% of the smaller one is covered by div.bet "10" | 3 |
| low | truncated | span.name "Calculator Cat" | Text is cut off: "Calculator Cat" | 8 |

Steps:

- Created table HSE4GB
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
| The lobby on first visit (`tablet-landscape-01-lobby.png`) | 100 | 0 | 0 | 0 | 0 |
| A new table before anyone sits (`tablet-landscape-02-table-empty.png`) | 99 | 0 | 0 | 1 | 0 |
| Choosing a buy-in for a seat (`tablet-landscape-03-buy-in.png`) | 99 | 0 | 0 | 1 | 0 |
| Seated with two AI players, before dealing (`tablet-landscape-04-seated.png`) | 98 | 0 | 0 | 2 | 0 |
| Your turn, preflop (`tablet-landscape-05-my-turn-preflop.png`) | 94 | 0 | 1 | 2 | 0.149 |
| Your turn, flop (`tablet-landscape-06-my-turn-flop.png`) | 98 | 0 | 0 | 2 | 0.022 |
| Your turn, turn (`tablet-landscape-07-my-turn-turn.png`) | 98 | 0 | 0 | 2 | 0.021 |
| Your turn, river (`tablet-landscape-08-my-turn-river.png`) | 98 | 0 | 0 | 2 | 0.021 |
| End of a hand (`tablet-landscape-09-hand-result-1.png`) | 98 | 0 | 0 | 2 | 0 |
| Picking a raise size (`tablet-landscape-10-raise-sizing.png`) | 98 | 0 | 0 | 2 | 0.023 |
| End of a hand (`tablet-landscape-11-hand-result-2.png`) | 98 | 0 | 0 | 2 | 0.059 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| medium | layout-shift |  | Layout shift score 0.149 (good is under 0.1) | 1 |
| low | truncated | [data-testid=hand-number] | Text is cut off: "Hand -" | 3 |
| low | truncated | span.name "Bot tablet-landscape" | Text is cut off: "Bot tablet-landscape" | 8 |
| low | truncated | [data-testid=hand-number] | Text is cut off: "Hand 1" | 7 |

Steps:

- Created table PQD8ZH
- Sat down
- Added two AI players
- Started dealing
- Hand 0 preflop (0-preflop): acted
- Hand 1 flop (1-flop): acted
- Hand 1 turn (1-turn): acted
- Hand 1 river (1-river): acted
- Hand 2: raised with a preset
- Hand 2 preflop (2-preflop): acted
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
| The lobby on first visit (`desktop-01-lobby.png`) | 100 | 0 | 0 | 0 | 0 |
| A new table before anyone sits (`desktop-02-table-empty.png`) | 99 | 0 | 0 | 1 | 0 |
| Choosing a buy-in for a seat (`desktop-03-buy-in.png`) | 99 | 0 | 0 | 1 | 0 |
| Seated with two AI players, before dealing (`desktop-04-seated.png`) | 99 | 0 | 0 | 1 | 0 |
| Your turn, preflop (`desktop-05-my-turn-preflop.png`) | 99 | 0 | 0 | 1 | 0.099 |
| Your turn, flop (`desktop-06-my-turn-flop.png`) | 99 | 0 | 0 | 1 | 0.008 |
| Your turn, turn (`desktop-07-my-turn-turn.png`) | 99 | 0 | 0 | 1 | 0.007 |
| Your turn, river (`desktop-08-my-turn-river.png`) | 99 | 0 | 0 | 1 | 0.007 |
| End of a hand (`desktop-09-hand-result-1.png`) | 99 | 0 | 0 | 1 | 0 |
| Picking a raise size (`desktop-10-raise-sizing.png`) | 99 | 0 | 0 | 1 | 0.012 |
| End of a hand (`desktop-11-hand-result-2.png`) | 99 | 0 | 0 | 1 | 0.021 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| low | truncated | [data-testid=hand-number] | Text is cut off: "Hand -" | 3 |
| low | truncated | [data-testid=hand-number] | Text is cut off: "Hand 1" | 7 |

Steps:

- Created table 67NN6T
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
- Hand 3 river (3-river): acted
- Hand 3 preflop (3-preflop): acted
- Played to hand 4
