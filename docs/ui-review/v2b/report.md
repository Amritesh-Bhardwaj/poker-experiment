# UI review: v2b

Site: http://localhost:3000. 2026-12-15T01:51:24.412Z.

**Average screen score: 94/100** across 55 screens. Findings: 7 high, 40 medium, 89 low.

## phone (390x844)

| Screen | Score | High | Medium | Low | Layout shift |
|---|---|---|---|---|---|
| The lobby on first visit (`phone-01-lobby.png`) | 99 | 0 | 0 | 1 | 0 |
| A new table before anyone sits (`phone-02-table-empty.png`) | 99 | 0 | 0 | 1 | 0 |
| Choosing a buy-in for a seat (`phone-03-buy-in.png`) | 99 | 0 | 0 | 1 | 0 |
| Seated with two AI players, before dealing (`phone-04-seated.png`) | 97 | 0 | 0 | 3 | 0 |
| Your turn, preflop (`phone-05-my-turn-preflop.png`) | 93 | 0 | 1 | 3 | 0.005 |
| Your turn, flop (`phone-06-my-turn-flop.png`) | 93 | 0 | 1 | 3 | 0.002 |
| Your turn, turn (`phone-07-my-turn-turn.png`) | 93 | 0 | 1 | 3 | 0 |
| Your turn, river (`phone-08-my-turn-river.png`) | 93 | 0 | 1 | 3 | 0 |
| End of a hand (`phone-09-hand-result-1.png`) | 97 | 0 | 0 | 3 | 0 |
| Picking a raise size (`phone-10-raise-sizing.png`) | 93 | 0 | 1 | 3 | 0.042 |
| End of a hand (`phone-11-hand-result-2.png`) | 96 | 0 | 0 | 4 | 0.004 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| medium | contrast | button.act.act-call "Call 10" | Contrast 4.39:1, needs 4.5:1 (background is a gradient, approximate) | 2 |
| medium | contrast | button.act.act-call "Check" | Contrast 4.39:1, needs 4.5:1 (background is a gradient, approximate) | 3 |
| low | truncated | span.settings-sum "No-Limit 5/10 · 9 seats · buy-in 400–1,0" | Text is cut off: "No-Limit 5/10 · 9 seats · buy-" | 1 |
| low | truncated | span.game-name "No-Limit Hold'em 5/10" | Text is cut off: "No-Limit Hold'em 5/10" | 10 |
| low | truncated | span.name "Odds Oracle" | Text is cut off: "Odds Oracle" | 8 |
| low | truncated | span.name "Calculator Cat" | Text is cut off: "Calculator Cat" | 8 |
| low | truncated | strong "Flush, King high" | Text is cut off: "Flush, King high" | 1 |

Steps:

- Created table JS7QWN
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

## phone-landscape (844x390)

| Screen | Score | High | Medium | Low | Layout shift |
|---|---|---|---|---|---|
| The lobby on first visit (`phone-landscape-01-lobby.png`) | 100 | 0 | 0 | 0 | 0 |
| A new table before anyone sits (`phone-landscape-02-table-empty.png`) | 100 | 0 | 0 | 0 | 0 |
| Choosing a buy-in for a seat (`phone-landscape-03-buy-in.png`) | 100 | 0 | 0 | 0 | 0 |
| Seated with two AI players, before dealing (`phone-landscape-04-seated.png`) | 97 | 0 | 0 | 3 | 0 |
| Your turn, preflop (`phone-landscape-05-my-turn-preflop.png`) | 79 | 1 | 2 | 3 | 0.001 |
| Your turn, flop (`phone-landscape-06-my-turn-flop.png`) | 93 | 0 | 1 | 3 | 0.001 |
| Your turn, turn (`phone-landscape-07-my-turn-turn.png`) | 65 | 2 | 3 | 3 | 0.001 |
| Your turn, river (`phone-landscape-08-my-turn-river.png`) | 75 | 1 | 3 | 3 | 0 |
| End of a hand (`phone-landscape-09-hand-result-1.png`) | 93 | 0 | 1 | 3 | 0 |
| Picking a raise size (`phone-landscape-10-raise-sizing.png`) | 71 | 1 | 4 | 3 | 0.009 |
| End of a hand (`phone-landscape-11-hand-result-2.png`) | 84 | 0 | 3 | 4 | 0.004 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| high | overlap | [data-testid=seat-1] | 79% of the smaller one is covered by img.chip-img in chip-col (<img class="chip-img" alt="" width="64" height="38" draggabl) | 3 |
| high | overlap | span.dealer "D" | 74% of the smaller one is covered by img.chip-img in chip-col (<img class="chip-img" alt="" width="64" height="38" draggabl) | 1 |
| medium | contrast | button.act.act-call "Call 10" | Contrast 4.39:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | contrast | button.act.act-call "Check" | Contrast 4.39:1, needs 4.5:1 (background is a gradient, approximate) | 2 |
| medium | contrast | button.act.act-call "Call 20" | Contrast 4.39:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | contrast | button.act.act-call "Call 50" | Contrast 4.39:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | overlap | [data-testid=seat-1] | 17% of the smaller one is covered by div.bet "5" | 3 |
| medium | overlap | [data-testid=seat-1] | 17% of the smaller one is covered by span.tag "Folded" | 3 |
| medium | overlap | span.dealer "D" | 37% of the smaller one is covered by [data-testid=seat-0] | 2 |
| medium | overlap | span.dealer "D" | 41% of the smaller one is covered by img.card.card-md "Ace of diamonds" | 2 |
| medium | overlap | span.dealer "D" | 22% of the smaller one is covered by div.bet.bet-me "10" | 1 |
| medium | overlap | [data-testid=seat-1] | 22% of the smaller one is covered by span.tag "High Card" | 1 |
| low | truncated | span.name "Bot phone-landscape" | Text is cut off: "Bot phone-landscape" | 8 |
| low | truncated | span.name "Odds Oracle" | Text is cut off: "Odds Oracle" | 8 |
| low | truncated | span.name "Calculator Cat" | Text is cut off: "Calculator Cat" | 8 |
| low | truncated | strong "Pair of Jacks" | Text is cut off: "Pair of Jacks" | 1 |

Steps:

- Created table EQQBCY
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

## tablet (768x1024)

| Screen | Score | High | Medium | Low | Layout shift |
|---|---|---|---|---|---|
| The lobby on first visit (`tablet-01-lobby.png`) | 100 | 0 | 0 | 0 | 0 |
| A new table before anyone sits (`tablet-02-table-empty.png`) | 100 | 0 | 0 | 0 | 0 |
| Choosing a buy-in for a seat (`tablet-03-buy-in.png`) | 100 | 0 | 0 | 0 | 0 |
| Seated with two AI players, before dealing (`tablet-04-seated.png`) | 99 | 0 | 0 | 1 | 0 |
| Your turn, preflop (`tablet-05-my-turn-preflop.png`) | 81 | 1 | 2 | 1 | 0.001 |
| Your turn, flop (`tablet-06-my-turn-flop.png`) | 95 | 0 | 1 | 1 | 0 |
| Your turn, turn (`tablet-07-my-turn-turn.png`) | 95 | 0 | 1 | 1 | 0 |
| Your turn, river (`tablet-08-my-turn-river.png`) | 95 | 0 | 1 | 1 | 0 |
| End of a hand (`tablet-09-hand-result-1.png`) | 99 | 0 | 0 | 1 | 0 |
| Picking a raise size (`tablet-10-raise-sizing.png`) | 81 | 1 | 2 | 1 | 0.03 |
| End of a hand (`tablet-11-hand-result-2.png`) | 99 | 0 | 0 | 1 | 0.001 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| high | overlap | [data-testid=seat-2] | 93% of the smaller one is covered by img.chip-img in chip-col (<img class="chip-img" alt="" width="64" height="38" draggabl) | 2 |
| medium | contrast | button.act.act-call "Call 10" | Contrast 4.39:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | contrast | button.act.act-call "Check" | Contrast 4.39:1, needs 4.5:1 (background is a gradient, approximate) | 3 |
| medium | contrast | button.act.act-call "Call 20" | Contrast 4.39:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | overlap | [data-testid=seat-2] | 37% of the smaller one is covered by div.bet "10" | 2 |
| low | truncated | span.name "Calculator Cat" | Text is cut off: "Calculator Cat" | 8 |

Steps:

- Created table QXQLW4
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

## tablet-landscape (1024x768)

| Screen | Score | High | Medium | Low | Layout shift |
|---|---|---|---|---|---|
| The lobby on first visit (`tablet-landscape-01-lobby.png`) | 100 | 0 | 0 | 0 | 0 |
| A new table before anyone sits (`tablet-landscape-02-table-empty.png`) | 99 | 0 | 0 | 1 | 0 |
| Choosing a buy-in for a seat (`tablet-landscape-03-buy-in.png`) | 99 | 0 | 0 | 1 | 0 |
| Seated with two AI players, before dealing (`tablet-landscape-04-seated.png`) | 98 | 0 | 0 | 2 | 0 |
| Your turn, preflop (`tablet-landscape-05-my-turn-preflop.png`) | 90 | 0 | 2 | 2 | 0.134 |
| Your turn, flop (`tablet-landscape-06-my-turn-flop.png`) | 94 | 0 | 1 | 2 | 0.022 |
| Your turn, turn (`tablet-landscape-07-my-turn-turn.png`) | 94 | 0 | 1 | 2 | 0.021 |
| Your turn, river (`tablet-landscape-08-my-turn-river.png`) | 94 | 0 | 1 | 2 | 0.021 |
| End of a hand (`tablet-landscape-09-hand-result-1.png`) | 98 | 0 | 0 | 2 | 0 |
| Picking a raise size (`tablet-landscape-10-raise-sizing.png`) | 94 | 0 | 1 | 2 | 0.053 |
| End of a hand (`tablet-landscape-11-hand-result-2.png`) | 98 | 0 | 0 | 2 | 0.065 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| medium | contrast | button.act.act-call "Call 10" | Contrast 4.39:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | contrast | button.act.act-call "Check" | Contrast 4.39:1, needs 4.5:1 (background is a gradient, approximate) | 4 |
| medium | layout-shift |  | Layout shift score 0.134 (good is under 0.1) | 1 |
| low | truncated | [data-testid=hand-number] | Text is cut off: "Hand -" | 3 |
| low | truncated | span.name "Bot tablet-landscape" | Text is cut off: "Bot tablet-landscape" | 8 |
| low | truncated | [data-testid=hand-number] | Text is cut off: "Hand 1" | 7 |

Steps:

- Created table X67KFV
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
| The lobby on first visit (`desktop-01-lobby.png`) | 100 | 0 | 0 | 0 | 0 |
| A new table before anyone sits (`desktop-02-table-empty.png`) | 99 | 0 | 0 | 1 | 0 |
| Choosing a buy-in for a seat (`desktop-03-buy-in.png`) | 99 | 0 | 0 | 1 | 0 |
| Seated with two AI players, before dealing (`desktop-04-seated.png`) | 99 | 0 | 0 | 1 | 0 |
| Your turn, preflop (`desktop-05-my-turn-preflop.png`) | 95 | 0 | 1 | 1 | 0.097 |
| Your turn, flop (`desktop-06-my-turn-flop.png`) | 95 | 0 | 1 | 1 | 0.007 |
| Your turn, turn (`desktop-07-my-turn-turn.png`) | 95 | 0 | 1 | 1 | 0.007 |
| Your turn, river (`desktop-08-my-turn-river.png`) | 95 | 0 | 1 | 1 | 0.009 |
| End of a hand (`desktop-09-hand-result-1.png`) | 99 | 0 | 0 | 1 | 0 |
| Picking a raise size (`desktop-10-raise-sizing.png`) | 95 | 0 | 1 | 1 | 0.012 |
| End of a hand (`desktop-11-hand-result-2.png`) | 99 | 0 | 0 | 1 | 0.021 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| medium | contrast | button.act.act-call "Call 10" | Contrast 4.39:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | contrast | button.act.act-call "Check" | Contrast 4.39:1, needs 4.5:1 (background is a gradient, approximate) | 2 |
| medium | contrast | button.act.act-call "Call 20" | Contrast 4.39:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| medium | contrast | button.act.act-call "Call 50" | Contrast 4.39:1, needs 4.5:1 (background is a gradient, approximate) | 1 |
| low | truncated | [data-testid=hand-number] | Text is cut off: "Hand -" | 3 |
| low | truncated | [data-testid=hand-number] | Text is cut off: "Hand 1" | 7 |

Steps:

- Created table BHAFWV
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
- Played to hand 4
