# UI review: after3

Site: http://localhost:3000. 2026-12-14T23:03:39.780Z.

**Average screen score: 88/100** across 55 screens. Findings: 17 high, 99 medium, 107 low.

## phone (390x844)

| Screen | Score | High | Medium | Low | Layout shift |
|---|---|---|---|---|---|
| The lobby on first visit (`phone-01-lobby.png`) | 99 | 0 | 0 | 1 | 0 |
| A new table before anyone sits (`phone-02-table-empty.png`) | 99 | 0 | 0 | 1 | 0 |
| Choosing a buy-in for a seat (`phone-03-buy-in.png`) | 99 | 0 | 0 | 1 | 0 |
| Seated with two AI players, before dealing (`phone-04-seated.png`) | 97 | 0 | 0 | 3 | 0 |
| Your turn, preflop (`phone-05-my-turn-preflop.png`) | 93 | 0 | 1 | 3 | 0.081 |
| Your turn, flop (`phone-06-my-turn-flop.png`) | 97 | 0 | 0 | 3 | 0.06 |
| Your turn, turn (`phone-07-my-turn-turn.png`) | 96 | 0 | 0 | 4 | 0.067 |
| Your turn, river (`phone-08-my-turn-river.png`) | 96 | 0 | 0 | 4 | 0.067 |
| End of a hand (`phone-09-hand-result-1.png`) | 96 | 0 | 0 | 4 | 0 |
| Picking a raise size (`phone-10-raise-sizing.png`) | 89 | 0 | 2 | 3 | 0.061 |
| End of a hand (`phone-11-hand-result-2.png`) | 93 | 0 | 1 | 3 | 0.016 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| medium | overlap | [data-testid=seat-2] | 24% of the smaller one is covered by div.bet "10" | 2 |
| medium | overlap | span.dealer "D" | 25% of the smaller one is covered by [data-testid=seat-1] | 2 |
| low | truncated | span.settings-sum "No-Limit 5/10 · 9 seats · buy-in 400–1,0" | Text is cut off: "No-Limit 5/10 · 9 seats · buy-" | 1 |
| low | truncated | span.game-name "No-Limit Hold'em 5/10" | Text is cut off: "No-Limit Hold'em 5/10" | 10 |
| low | truncated | span.name "Odds Oracle" | Text is cut off: "Odds Oracle" | 8 |
| low | truncated | span.name "Calculator Cat" | Text is cut off: "Calculator Cat" | 8 |
| low | truncated | strong "Two Pair, Sevens and Fours" | Text is cut off: "Two Pair, Sevens and Fours" | 3 |

Steps:

- Created table 85WF47
- Sat down
- Added two AI players
- Started dealing
- Hand 0 preflop (0-preflop): acted
- Hand 1 flop (1-flop): acted
- Hand 1 turn (1-turn): acted
- Hand 1 river (1-river): acted
- Hand 2: raised with a preset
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
| Seated with two AI players, before dealing (`phone-landscape-04-seated.png`) | 89 | 1 | 0 | 1 | 0 |
| Your turn, preflop (`phone-landscape-05-my-turn-preflop.png`) | 47 | 2 | 8 | 1 | 0 |
| Your turn, flop (`phone-landscape-06-my-turn-flop.png`) | 55 | 2 | 6 | 1 | 0.002 |
| Your turn, turn (`phone-landscape-07-my-turn-turn.png`) | 55 | 2 | 6 | 1 | 0.001 |
| Your turn, river (`phone-landscape-08-my-turn-river.png`) | 55 | 2 | 6 | 1 | 0 |
| End of a hand (`phone-landscape-09-hand-result-1.png`) | 75 | 2 | 1 | 1 | 0 |
| Picking a raise size (`phone-landscape-10-raise-sizing.png`) | 31 | 2 | 12 | 1 | 0.01 |
| End of a hand (`phone-landscape-11-hand-result-2.png`) | 66 | 2 | 3 | 2 | 0.008 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| high | offscreen | [data-testid=seat-2] | Partly outside the window (left -9, right 140) | 8 |
| high | overlap | span.dealer "D" | 64% of the smaller one is covered by [data-testid=seat-0] | 7 |
| medium | overlap | [data-testid=seat-1] | 17% of the smaller one is covered by span.tag.blind "BB" | 1 |
| medium | overlap | [data-testid=seat-2] | 31% of the smaller one is covered by div.bet "10" | 2 |
| medium | overlap | div.nameplate "Calculator Cat AI 990" | 22% of the smaller one is covered by div.bet "10" | 1 |
| medium | overlap | [data-testid=seat-1] | 25% of the smaller one is covered by span.tag.action "Check" | 1 |
| medium | overlap | [data-testid=seat-1] | 24% of the smaller one is covered by span.tag "Folded" | 3 |
| medium | overlap | span.dealer "D" | 42% of the smaller one is covered by [data-testid=seat-0] | 2 |
| medium | overlap | span.dealer "D" | 26% of the smaller one is covered by div.nameplate "Odds Oracle AI 1,090" | 2 |
| medium | overlap | [data-testid=seat-0] | 23% of the smaller one is covered by div.bet "10" | 1 |
| medium | overlap | img.card.card-md "Queen of clubs" | 20% of the smaller one is covered by div.bet "10" | 1 |
| medium | overlap | img.card.card-md "Jack of spades" | 21% of the smaller one is covered by div.bet "10" | 1 |
| medium | overlap | [data-testid=seat-1] | 27% of the smaller one is covered by span.tag.action "Call" | 1 |
| medium | overlap | div.nameplate "Calculator Cat AI 980" | 22% of the smaller one is covered by div.bet "10" | 1 |
| medium | overlap | [data-testid=seat-1] | 16% of the smaller one is covered by span.tag "Pair" | 1 |
| medium | tap-target | button.chip-btn.active "Min" | 57x40px, smaller than 44x44px | 4 |
| medium | tap-target | button.chip-btn "½ pot" | 57x40px, smaller than 44x44px | 4 |
| medium | tap-target | button.chip-btn "¾ pot" | 57x40px, smaller than 44x44px | 5 |
| medium | tap-target | button.chip-btn "Pot" | 57x40px, smaller than 44x44px | 4 |
| medium | tap-target | button.chip-btn "All-in" | 57x40px, smaller than 44x44px | 5 |
| medium | tap-target | button.chip-btn "Min" | 73x40px, smaller than 44x44px | 1 |
| medium | tap-target | button.chip-btn.active "Pot" | 73x40px, smaller than 44x44px | 1 |
| low | truncated | span.name "Bot phone-landscape" | Text is cut off: "Bot phone-landscape" | 8 |
| low | truncated | strong "Two Pair, Queens and Sevens" | Text is cut off: "Two Pair, Queens and Sevens" | 1 |

Steps:

- Created table WAP8UC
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

## tablet (768x1024)

| Screen | Score | High | Medium | Low | Layout shift |
|---|---|---|---|---|---|
| The lobby on first visit (`tablet-01-lobby.png`) | 100 | 0 | 0 | 0 | 0 |
| A new table before anyone sits (`tablet-02-table-empty.png`) | 100 | 0 | 0 | 0 | 0 |
| Choosing a buy-in for a seat (`tablet-03-buy-in.png`) | 100 | 0 | 0 | 0 | 0 |
| Seated with two AI players, before dealing (`tablet-04-seated.png`) | 99 | 0 | 0 | 1 | 0 |
| Your turn, preflop (`tablet-05-my-turn-preflop.png`) | 95 | 0 | 1 | 1 | 0.06 |
| Your turn, flop (`tablet-06-my-turn-flop.png`) | 99 | 0 | 0 | 1 | 0.041 |
| Your turn, turn (`tablet-07-my-turn-turn.png`) | 99 | 0 | 0 | 1 | 0.041 |
| Your turn, river (`tablet-08-my-turn-river.png`) | 75 | 2 | 1 | 1 | 0.041 |
| End of a hand (`tablet-09-hand-result-1.png`) | 99 | 0 | 0 | 1 | 0.024 |
| Picking a raise size (`tablet-10-raise-sizing.png`) | 95 | 0 | 1 | 1 | 0.071 |
| End of a hand (`tablet-11-hand-result-2.png`) | 95 | 0 | 1 | 1 | 0.122 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| high | overlap | [data-testid=board] | 73% of the smaller one is covered by div.bet "20" | 1 |
| high | overlap | img.card.card-md "4 of diamonds" | 73% of the smaller one is covered by div.bet "20" | 1 |
| medium | layout-shift |  | Layout shift score 0.122 (good is under 0.1) | 1 |
| medium | overlap | [data-testid=seat-2] | 17% of the smaller one is covered by div.bet "10" | 3 |
| low | truncated | span.name "Calculator Cat" | Text is cut off: "Calculator Cat" | 8 |

Steps:

- Created table 95F2XD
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
| A new table before anyone sits (`tablet-landscape-02-table-empty.png`) | 91 | 0 | 2 | 1 | 0 |
| Choosing a buy-in for a seat (`tablet-landscape-03-buy-in.png`) | 91 | 0 | 2 | 1 | 0 |
| Seated with two AI players, before dealing (`tablet-landscape-04-seated.png`) | 88 | 0 | 2 | 4 | 0 |
| Your turn, preflop (`tablet-landscape-05-my-turn-preflop.png`) | 64 | 0 | 8 | 4 | 0.092 |
| Your turn, flop (`tablet-landscape-06-my-turn-flop.png`) | 64 | 0 | 8 | 4 | 0.022 |
| Your turn, turn (`tablet-landscape-07-my-turn-turn.png`) | 64 | 0 | 8 | 4 | 0.021 |
| Your turn, river (`tablet-landscape-08-my-turn-river.png`) | 64 | 0 | 8 | 4 | 0.021 |
| End of a hand (`tablet-landscape-09-hand-result-1.png`) | 84 | 0 | 3 | 4 | 0 |
| Picking a raise size (`tablet-landscape-10-raise-sizing.png`) | 72 | 0 | 6 | 4 | 0.023 |
| End of a hand (`tablet-landscape-11-hand-result-2.png`) | 88 | 0 | 2 | 4 | 0.062 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| medium | overlap | span.dealer "D" | 50% of the smaller one is covered by [data-testid=seat-0] | 5 |
| medium | tap-target | button.active "Hand -" | 106x36px, smaller than 44x44px | 3 |
| medium | tap-target | button "Chat" | 106x36px, smaller than 44x44px | 10 |
| medium | tap-target | button.active "Hand 1" | 106x36px, smaller than 44x44px | 5 |
| medium | tap-target | button.chip-btn.active "Min" | 50x40px, smaller than 44x44px | 4 |
| medium | tap-target | button.chip-btn "½ pot" | 62x40px, smaller than 44x44px | 4 |
| medium | tap-target | button.chip-btn "¾ pot" | 63x40px, smaller than 44x44px | 5 |
| medium | tap-target | button.chip-btn "Pot" | 49x40px, smaller than 44x44px | 4 |
| medium | tap-target | button.chip-btn "All-in" | 61x40px, smaller than 44x44px | 5 |
| medium | tap-target | button.active "Hand 2" | 106x36px, smaller than 44x44px | 2 |
| medium | tap-target | button.chip-btn "Min" | 50x40px, smaller than 44x44px | 1 |
| medium | tap-target | button.chip-btn.active "Pot" | 49x40px, smaller than 44x44px | 1 |
| low | truncated | [data-testid=hand-number] | Text is cut off: "Hand -" | 3 |
| low | truncated | span.name "Bot tablet-landscape" | Text is cut off: "Bot tablet-landscape" | 8 |
| low | truncated | span.name "Odds Oracle" | Text is cut off: "Odds Oracle" | 8 |
| low | truncated | span.name "Calculator Cat" | Text is cut off: "Calculator Cat" | 8 |
| low | truncated | [data-testid=hand-number] | Text is cut off: "Hand 1" | 7 |

Steps:

- Created table 8MM6T6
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
| Your turn, preflop (`desktop-05-my-turn-preflop.png`) | 97 | 0 | 0 | 3 | 0.08 |
| Your turn, flop (`desktop-06-my-turn-flop.png`) | 97 | 0 | 0 | 3 | 0.009 |
| Your turn, turn (`desktop-07-my-turn-turn.png`) | 97 | 0 | 0 | 3 | 0.009 |
| Your turn, river (`desktop-08-my-turn-river.png`) | 97 | 0 | 0 | 3 | 0.019 |
| End of a hand (`desktop-09-hand-result-1.png`) | 97 | 0 | 0 | 3 | 0.008 |
| Picking a raise size (`desktop-10-raise-sizing.png`) | 97 | 0 | 0 | 3 | 0.019 |
| End of a hand (`desktop-11-hand-result-2.png`) | 97 | 0 | 0 | 3 | 0.028 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| low | truncated | [data-testid=hand-number] | Text is cut off: "Hand -" | 3 |
| low | truncated | span.name "Odds Oracle" | Text is cut off: "Odds Oracle" | 8 |
| low | truncated | span.name "Calculator Cat" | Text is cut off: "Calculator Cat" | 8 |
| low | truncated | [data-testid=hand-number] | Text is cut off: "Hand 1" | 7 |

Steps:

- Created table FYE4LC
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
