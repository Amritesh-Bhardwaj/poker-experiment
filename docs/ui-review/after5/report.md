# UI review: after5

Site: http://localhost:3000. 2026-12-14T23:17:51.279Z.

**Average screen score: 95/100** across 55 screens. Findings: 4 high, 24 medium, 124 low.

## phone (390x844)

| Screen | Score | High | Medium | Low | Layout shift |
|---|---|---|---|---|---|
| The lobby on first visit (`phone-01-lobby.png`) | 99 | 0 | 0 | 1 | 0 |
| A new table before anyone sits (`phone-02-table-empty.png`) | 99 | 0 | 0 | 1 | 0 |
| Choosing a buy-in for a seat (`phone-03-buy-in.png`) | 99 | 0 | 0 | 1 | 0 |
| Seated with two AI players, before dealing (`phone-04-seated.png`) | 97 | 0 | 0 | 3 | 0 |
| Your turn, preflop (`phone-05-my-turn-preflop.png`) | 87 | 1 | 0 | 3 | 0.002 |
| Your turn, flop (`phone-06-my-turn-flop.png`) | 97 | 0 | 0 | 3 | 0.003 |
| Your turn, turn (`phone-07-my-turn-turn.png`) | 97 | 0 | 0 | 3 | 0.002 |
| Your turn, river (`phone-08-my-turn-river.png`) | 96 | 0 | 0 | 4 | 0.003 |
| End of a hand (`phone-09-hand-result-1.png`) | 96 | 0 | 0 | 4 | 0 |
| Picking a raise size (`phone-10-raise-sizing.png`) | 79 | 1 | 2 | 3 | 0.003 |
| End of a hand (`phone-11-hand-result-2.png`) | 92 | 0 | 1 | 4 | 0.008 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| high | overlap | [data-testid=seat-2] | 59% of the smaller one is covered by div.bet "10" | 2 |
| medium | overlap | span.dealer "D" | 37% of the smaller one is covered by div.bet "10" | 1 |
| medium | overlap | span.dealer "D" | 27% of the smaller one is covered by [data-testid=seat-1] | 2 |
| low | truncated | span.settings-sum "No-Limit 5/10 · 9 seats · buy-in 400–1,0" | Text is cut off: "No-Limit 5/10 · 9 seats · buy-" | 1 |
| low | truncated | span.game-name "No-Limit Hold'em 5/10" | Text is cut off: "No-Limit Hold'em 5/10" | 10 |
| low | truncated | span.name "Odds Oracle" | Text is cut off: "Odds Oracle" | 8 |
| low | truncated | span.name "Calculator Cat" | Text is cut off: "Calculator Cat" | 8 |
| low | truncated | strong "Two Pair, Tens and Nines" | Text is cut off: "Two Pair, Tens and Nines" | 2 |
| low | truncated | strong "Pair of Fives" | Text is cut off: "Pair of Fives" | 1 |

Steps:

- Created table 5Z5W2F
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
| Your turn, preflop (`phone-landscape-05-my-turn-preflop.png`) | 93 | 0 | 1 | 3 | 0 |
| Your turn, flop (`phone-landscape-06-my-turn-flop.png`) | 93 | 0 | 1 | 3 | 0.003 |
| Your turn, turn (`phone-landscape-07-my-turn-turn.png`) | 85 | 0 | 3 | 3 | 0.002 |
| Your turn, river (`phone-landscape-08-my-turn-river.png`) | 81 | 0 | 4 | 3 | 0.002 |
| End of a hand (`phone-landscape-09-hand-result-1.png`) | 92 | 0 | 1 | 4 | 0 |
| Picking a raise size (`phone-landscape-10-raise-sizing.png`) | 63 | 1 | 6 | 3 | 0.002 |
| End of a hand (`phone-landscape-11-hand-result-2.png`) | 78 | 1 | 2 | 4 | 0.003 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| high | overlap | span.dealer "D" | 83% of the smaller one is covered by div.bet "10" | 1 |
| high | overlap | span.dealer "D" | 55% of the smaller one is covered by img.card.card-md "Queen of diamonds" | 1 |
| medium | overlap | [data-testid=seat-1] | 17% of the smaller one is covered by div.bet "5" | 2 |
| medium | overlap | [data-testid=seat-1] | 34% of the smaller one is covered by span.tag.action "Check" | 1 |
| medium | overlap | [data-testid=board] | 17% of the smaller one is covered by span.dealer "D" | 2 |
| medium | overlap | img.card.card-md "4 of spades" | 17% of the smaller one is covered by span.dealer "D" | 1 |
| medium | overlap | [data-testid=seat-1] | 37% of the smaller one is covered by span.tag.action "Bet" | 1 |
| medium | overlap | img.card.card-md "9 of clubs" | 15% of the smaller one is covered by div.bet "50" | 1 |
| medium | overlap | [data-testid=seat-1] | 33% of the smaller one is covered by span.tag "Folded" | 2 |
| medium | overlap | span.dealer "D" | 25% of the smaller one is covered by [data-testid=seat-0] | 2 |
| medium | overlap | span.dealer "D" | 36% of the smaller one is covered by img.card.card-md "Queen of diamonds" | 1 |
| medium | overlap | [data-testid=seat-0] | 50% of the smaller one is covered by div.bet "10" | 1 |
| medium | overlap | img.card.card-md "Queen of diamonds" | 38% of the smaller one is covered by div.bet "10" | 1 |
| medium | overlap | img.card.card-md "9 of diamonds" | 39% of the smaller one is covered by div.bet "10" | 1 |
| medium | overlap | [data-testid=seat-1] | 36% of the smaller one is covered by span.tag.action "Call" | 1 |
| medium | overlap | [data-testid=seat-1] | 18% of the smaller one is covered by span.tag "Two Pair" | 1 |
| low | truncated | span.name "Bot phone-landscape" | Text is cut off: "Bot phone-landscape" | 8 |
| low | truncated | span.name "Odds Oracle" | Text is cut off: "Odds Oracle" | 8 |
| low | truncated | span.name "Calculator Cat" | Text is cut off: "Calculator Cat" | 8 |
| low | truncated | strong "Straight, Jack high" | Text is cut off: "Straight, Jack high" | 1 |
| low | truncated | strong "Three Nines" | Text is cut off: "Three Nines" | 1 |

Steps:

- Created table NFVTL8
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

## tablet (768x1024)

| Screen | Score | High | Medium | Low | Layout shift |
|---|---|---|---|---|---|
| The lobby on first visit (`tablet-01-lobby.png`) | 100 | 0 | 0 | 0 | 0 |
| A new table before anyone sits (`tablet-02-table-empty.png`) | 100 | 0 | 0 | 0 | 0 |
| Choosing a buy-in for a seat (`tablet-03-buy-in.png`) | 100 | 0 | 0 | 0 | 0 |
| Seated with two AI players, before dealing (`tablet-04-seated.png`) | 99 | 0 | 0 | 1 | 0 |
| Your turn, preflop (`tablet-05-my-turn-preflop.png`) | 95 | 0 | 1 | 1 | 0.001 |
| Your turn, flop (`tablet-06-my-turn-flop.png`) | 99 | 0 | 0 | 1 | 0.003 |
| Your turn, turn (`tablet-07-my-turn-turn.png`) | 99 | 0 | 0 | 1 | 0 |
| Your turn, river (`tablet-08-my-turn-river.png`) | 99 | 0 | 0 | 1 | 0 |
| End of a hand (`tablet-09-hand-result-1.png`) | 99 | 0 | 0 | 1 | 0 |
| Picking a raise size (`tablet-10-raise-sizing.png`) | 95 | 0 | 1 | 1 | 0.003 |
| End of a hand (`tablet-11-hand-result-2.png`) | 99 | 0 | 0 | 1 | 0 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| medium | overlap | [data-testid=seat-2] | 49% of the smaller one is covered by div.bet "10" | 2 |
| low | truncated | span.name "Calculator Cat" | Text is cut off: "Calculator Cat" | 8 |

Steps:

- Created table HUD2PQ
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

## tablet-landscape (1024x768)

| Screen | Score | High | Medium | Low | Layout shift |
|---|---|---|---|---|---|
| The lobby on first visit (`tablet-landscape-01-lobby.png`) | 100 | 0 | 0 | 0 | 0 |
| A new table before anyone sits (`tablet-landscape-02-table-empty.png`) | 99 | 0 | 0 | 1 | 0 |
| Choosing a buy-in for a seat (`tablet-landscape-03-buy-in.png`) | 99 | 0 | 0 | 1 | 0 |
| Seated with two AI players, before dealing (`tablet-landscape-04-seated.png`) | 96 | 0 | 0 | 4 | 0 |
| Your turn, preflop (`tablet-landscape-05-my-turn-preflop.png`) | 92 | 0 | 1 | 4 | 0.104 |
| Your turn, flop (`tablet-landscape-06-my-turn-flop.png`) | 96 | 0 | 0 | 4 | 0.021 |
| Your turn, turn (`tablet-landscape-07-my-turn-turn.png`) | 96 | 0 | 0 | 4 | 0.021 |
| Your turn, river (`tablet-landscape-08-my-turn-river.png`) | 96 | 0 | 0 | 4 | 0.021 |
| End of a hand (`tablet-landscape-09-hand-result-1.png`) | 96 | 0 | 0 | 4 | 0 |
| Picking a raise size (`tablet-landscape-10-raise-sizing.png`) | 96 | 0 | 0 | 4 | 0.03 |
| End of a hand (`tablet-landscape-11-hand-result-2.png`) | 96 | 0 | 0 | 4 | 0.063 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| medium | layout-shift |  | Layout shift score 0.104 (good is under 0.1) | 1 |
| low | truncated | [data-testid=hand-number] | Text is cut off: "Hand -" | 3 |
| low | truncated | span.name "Bot tablet-landscape" | Text is cut off: "Bot tablet-landscape" | 8 |
| low | truncated | span.name "Odds Oracle" | Text is cut off: "Odds Oracle" | 8 |
| low | truncated | span.name "Calculator Cat" | Text is cut off: "Calculator Cat" | 8 |
| low | truncated | [data-testid=hand-number] | Text is cut off: "Hand 1" | 7 |

Steps:

- Created table JAQ2J4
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
- Played to hand 4

## desktop (1440x900)

| Screen | Score | High | Medium | Low | Layout shift |
|---|---|---|---|---|---|
| The lobby on first visit (`desktop-01-lobby.png`) | 100 | 0 | 0 | 0 | 0 |
| A new table before anyone sits (`desktop-02-table-empty.png`) | 99 | 0 | 0 | 1 | 0 |
| Choosing a buy-in for a seat (`desktop-03-buy-in.png`) | 99 | 0 | 0 | 1 | 0 |
| Seated with two AI players, before dealing (`desktop-04-seated.png`) | 97 | 0 | 0 | 3 | 0 |
| Your turn, preflop (`desktop-05-my-turn-preflop.png`) | 97 | 0 | 0 | 3 | 0.071 |
| Your turn, flop (`desktop-06-my-turn-flop.png`) | 97 | 0 | 0 | 3 | 0.01 |
| Your turn, turn (`desktop-07-my-turn-turn.png`) | 97 | 0 | 0 | 3 | 0.009 |
| Your turn, river (`desktop-08-my-turn-river.png`) | 97 | 0 | 0 | 3 | 0.009 |
| End of a hand (`desktop-09-hand-result-1.png`) | 97 | 0 | 0 | 3 | 0 |
| Picking a raise size (`desktop-10-raise-sizing.png`) | 97 | 0 | 0 | 3 | 0.016 |
| End of a hand (`desktop-11-hand-result-2.png`) | 97 | 0 | 0 | 3 | 0.028 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| low | truncated | [data-testid=hand-number] | Text is cut off: "Hand -" | 3 |
| low | truncated | span.name "Odds Oracle" | Text is cut off: "Odds Oracle" | 8 |
| low | truncated | span.name "Calculator Cat" | Text is cut off: "Calculator Cat" | 8 |
| low | truncated | [data-testid=hand-number] | Text is cut off: "Hand 1" | 7 |

Steps:

- Created table Q5XGCX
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
