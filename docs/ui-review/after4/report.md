# UI review: after4

Site: http://localhost:3000. 2026-12-14T23:10:22.397Z.

**Average screen score: 91/100** across 55 screens. Findings: 21 high, 39 medium, 104 low.

## phone (390x844)

| Screen | Score | High | Medium | Low | Layout shift |
|---|---|---|---|---|---|
| The lobby on first visit (`phone-01-lobby.png`) | 99 | 0 | 0 | 1 | 0 |
| A new table before anyone sits (`phone-02-table-empty.png`) | 99 | 0 | 0 | 1 | 0 |
| Choosing a buy-in for a seat (`phone-03-buy-in.png`) | 99 | 0 | 0 | 1 | 0 |
| Seated with two AI players, before dealing (`phone-04-seated.png`) | 97 | 0 | 0 | 3 | 0 |
| Your turn, preflop (`phone-05-my-turn-preflop.png`) | 97 | 0 | 0 | 3 | 0.081 |
| Your turn, flop (`phone-06-my-turn-flop.png`) | 77 | 2 | 0 | 3 | 0.059 |
| Your turn, turn (`phone-07-my-turn-turn.png`) | 73 | 2 | 1 | 3 | 0.059 |
| Your turn, river (`phone-08-my-turn-river.png`) | 73 | 2 | 1 | 3 | 0.059 |
| End of a hand (`phone-09-hand-result-1.png`) | 97 | 0 | 0 | 3 | 0 |
| Picking a raise size (`phone-10-raise-sizing.png`) | 83 | 1 | 1 | 3 | 0.354 |
| End of a hand (`phone-11-hand-result-2.png`) | 88 | 0 | 2 | 4 | 0.196 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| high | layout-shift |  | Layout shift score 0.354 (good is under 0.1) | 1 |
| high | overlap | [data-testid=board] | 56% of the smaller one is covered by div.bet "10" | 3 |
| high | overlap | img.card.card-md "6 of clubs" | 56% of the smaller one is covered by div.bet "10" | 3 |
| medium | layout-shift |  | Layout shift score 0.196 (good is under 0.1) | 1 |
| medium | overlap | img.card.card-md "Jack of spades" | 20% of the smaller one is covered by div.bet "20" | 2 |
| medium | overlap | span.dealer "D" | 25% of the smaller one is covered by [data-testid=seat-1] | 2 |
| low | truncated | span.settings-sum "No-Limit 5/10 · 9 seats · buy-in 400–1,0" | Text is cut off: "No-Limit 5/10 · 9 seats · buy-" | 1 |
| low | truncated | span.game-name "No-Limit Hold'em 5/10" | Text is cut off: "No-Limit Hold'em 5/10" | 10 |
| low | truncated | span.name "Odds Oracle" | Text is cut off: "Odds Oracle" | 8 |
| low | truncated | span.name "Calculator Cat" | Text is cut off: "Calculator Cat" | 8 |
| low | truncated | strong "Full House, Kings full of Sevens" | Text is cut off: "Full House, Kings full of Seve" | 1 |

Steps:

- Created table G6WWN3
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

## phone-landscape (844x390)

| Screen | Score | High | Medium | Low | Layout shift |
|---|---|---|---|---|---|
| The lobby on first visit (`phone-landscape-01-lobby.png`) | 100 | 0 | 0 | 0 | 0 |
| A new table before anyone sits (`phone-landscape-02-table-empty.png`) | 100 | 0 | 0 | 0 | 0 |
| Choosing a buy-in for a seat (`phone-landscape-03-buy-in.png`) | 100 | 0 | 0 | 0 | 0 |
| Seated with two AI players, before dealing (`phone-landscape-04-seated.png`) | 91 | 0 | 2 | 1 | 0 |
| Your turn, preflop (`phone-landscape-05-my-turn-preflop.png`) | 63 | 2 | 4 | 1 | 0 |
| Your turn, flop (`phone-landscape-06-my-turn-flop.png`) | 67 | 2 | 3 | 1 | 0.001 |
| Your turn, turn (`phone-landscape-07-my-turn-turn.png`) | 67 | 2 | 3 | 1 | 0.001 |
| Your turn, river (`phone-landscape-08-my-turn-river.png`) | 67 | 2 | 3 | 1 | 0.001 |
| End of a hand (`phone-landscape-09-hand-result-1.png`) | 71 | 2 | 2 | 1 | 0 |
| Picking a raise size (`phone-landscape-10-raise-sizing.png`) | 35 | 2 | 11 | 1 | 0.001 |
| End of a hand (`phone-landscape-11-hand-result-2.png`) | 63 | 2 | 4 | 1 | 0.001 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| high | overlap | span.dealer "D" | 65% of the smaller one is covered by [data-testid=seat-0] | 7 |
| high | overlap | [data-testid=seat-1] | 86% of the smaller one is covered by span.tag.blind "BB" | 1 |
| high | overlap | [data-testid=seat-1] | 86% of the smaller one is covered by span.tag.action "Check" | 3 |
| high | overlap | [data-testid=seat-1] | 64% of the smaller one is covered by span.tag "Two Pair" | 1 |
| high | overlap | [data-testid=seat-1] | 86% of the smaller one is covered by span.tag.action "Call" | 1 |
| high | overlap | [data-testid=seat-1] | 79% of the smaller one is covered by span.tag.win "Pair" | 1 |
| medium | overlap | [data-testid=seat-0] | 22% of the smaller one is covered by [data-testid=seat-1] | 8 |
| medium | overlap | [data-testid=seat-0] | 29% of the smaller one is covered by div.nameplate "Odds Oracle AI 1,000" | 1 |
| medium | overlap | [data-testid=seat-0] | 29% of the smaller one is covered by div.nameplate "Odds Oracle AI 995" | 7 |
| medium | overlap | [data-testid=seat-2] | 39% of the smaller one is covered by div.bet "10" | 2 |
| medium | overlap | div.nameplate "Calculator Cat AI 990" | 28% of the smaller one is covered by div.bet "10" | 1 |
| medium | overlap | div.nameplate "Odds Oracle AI 990" | 20% of the smaller one is covered by span.tag.action "Check" | 3 |
| medium | overlap | span.dealer "D" | 48% of the smaller one is covered by [data-testid=seat-1] | 2 |
| medium | overlap | span.dealer "D" | 26% of the smaller one is covered by div.nameplate "Odds Oracle AI 990" | 2 |
| medium | overlap | [data-testid=seat-0] | 31% of the smaller one is covered by div.bet "10" | 1 |
| medium | overlap | img.card.card-md "Queen of diamonds" | 26% of the smaller one is covered by div.bet "10" | 1 |
| medium | overlap | img.card.card-md "Jack of hearts" | 27% of the smaller one is covered by div.bet "10" | 1 |
| medium | overlap | [data-testid=seat-1] | 29% of the smaller one is covered by span.tag.blind "SB" | 1 |
| medium | overlap | div.nameplate "Odds Oracle AI 990" | 22% of the smaller one is covered by span.tag.action "Call" | 1 |
| medium | overlap | div.nameplate "Calculator Cat AI 980" | 28% of the smaller one is covered by div.bet "10" | 1 |
| low | truncated | span.name "Bot phone-landscape" | Text is cut off: "Bot phone-landscape" | 8 |

Steps:

- Created table 2Z2SXT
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

## tablet (768x1024)

| Screen | Score | High | Medium | Low | Layout shift |
|---|---|---|---|---|---|
| The lobby on first visit (`tablet-01-lobby.png`) | 100 | 0 | 0 | 0 | 0 |
| A new table before anyone sits (`tablet-02-table-empty.png`) | 100 | 0 | 0 | 0 | 0 |
| Choosing a buy-in for a seat (`tablet-03-buy-in.png`) | 100 | 0 | 0 | 0 | 0 |
| Seated with two AI players, before dealing (`tablet-04-seated.png`) | 99 | 0 | 0 | 1 | 0 |
| Your turn, preflop (`tablet-05-my-turn-preflop.png`) | 99 | 0 | 0 | 1 | 0.055 |
| Your turn, flop (`tablet-06-my-turn-flop.png`) | 99 | 0 | 0 | 1 | 0.045 |
| Your turn, turn (`tablet-07-my-turn-turn.png`) | 99 | 0 | 0 | 1 | 0.045 |
| Your turn, river (`tablet-08-my-turn-river.png`) | 99 | 0 | 0 | 1 | 0.045 |
| End of a hand (`tablet-09-hand-result-1.png`) | 99 | 0 | 0 | 1 | 0 |
| Picking a raise size (`tablet-10-raise-sizing.png`) | 99 | 0 | 0 | 1 | 0.047 |
| End of a hand (`tablet-11-hand-result-2.png`) | 95 | 0 | 1 | 1 | 0.134 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| medium | layout-shift |  | Layout shift score 0.134 (good is under 0.1) | 1 |
| low | truncated | span.name "Calculator Cat" | Text is cut off: "Calculator Cat" | 8 |

Steps:

- Created table H3NWJQ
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
| Seated with two AI players, before dealing (`tablet-landscape-04-seated.png`) | 96 | 0 | 0 | 4 | 0 |
| Your turn, preflop (`tablet-landscape-05-my-turn-preflop.png`) | 92 | 0 | 1 | 4 | 0.104 |
| Your turn, flop (`tablet-landscape-06-my-turn-flop.png`) | 96 | 0 | 0 | 4 | 0.021 |
| Your turn, turn (`tablet-landscape-07-my-turn-turn.png`) | 96 | 0 | 0 | 4 | 0.021 |
| Your turn, river (`tablet-landscape-08-my-turn-river.png`) | 96 | 0 | 0 | 4 | 0.021 |
| End of a hand (`tablet-landscape-09-hand-result-1.png`) | 96 | 0 | 0 | 4 | 0 |
| Picking a raise size (`tablet-landscape-10-raise-sizing.png`) | 96 | 0 | 0 | 4 | 0.03 |
| End of a hand (`tablet-landscape-11-hand-result-2.png`) | 96 | 0 | 0 | 4 | 0.057 |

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

- Created table DGGEWT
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
| Your turn, preflop (`desktop-05-my-turn-preflop.png`) | 97 | 0 | 0 | 3 | 0.07 |
| Your turn, flop (`desktop-06-my-turn-flop.png`) | 97 | 0 | 0 | 3 | 0.01 |
| Your turn, turn (`desktop-07-my-turn-turn.png`) | 97 | 0 | 0 | 3 | 0.009 |
| Your turn, river (`desktop-08-my-turn-river.png`) | 97 | 0 | 0 | 3 | 0.009 |
| End of a hand (`desktop-09-hand-result-1.png`) | 97 | 0 | 0 | 3 | 0 |
| Picking a raise size (`desktop-10-raise-sizing.png`) | 97 | 0 | 0 | 3 | 0.015 |
| End of a hand (`desktop-11-hand-result-2.png`) | 97 | 0 | 0 | 3 | 0.028 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| low | truncated | [data-testid=hand-number] | Text is cut off: "Hand -" | 3 |
| low | truncated | span.name "Odds Oracle" | Text is cut off: "Odds Oracle" | 8 |
| low | truncated | span.name "Calculator Cat" | Text is cut off: "Calculator Cat" | 8 |
| low | truncated | [data-testid=hand-number] | Text is cut off: "Hand 1" | 7 |

Steps:

- Created table CK5WPB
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
