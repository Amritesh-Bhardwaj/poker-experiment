# UI review: after2

Site: http://localhost:3000. 2026-12-14T22:55:02.491Z.

**Average screen score: 83/100** across 55 screens. Findings: 26 high, 145 medium, 108 low.

## phone (390x844)

| Screen | Score | High | Medium | Low | Layout shift |
|---|---|---|---|---|---|
| The lobby on first visit (`phone-01-lobby.png`) | 100 | 0 | 0 | 0 | 0 |
| A new table before anyone sits (`phone-02-table-empty.png`) | 99 | 0 | 0 | 1 | 0 |
| Choosing a buy-in for a seat (`phone-03-buy-in.png`) | 99 | 0 | 0 | 1 | 0 |
| Seated with two AI players, before dealing (`phone-04-seated.png`) | 75 | 1 | 3 | 3 | 0 |
| Your turn, preflop (`phone-05-my-turn-preflop.png`) | 93 | 0 | 1 | 3 | 0.084 |
| Your turn, flop (`phone-06-my-turn-flop.png`) | 97 | 0 | 0 | 3 | 0.06 |
| Your turn, turn (`phone-07-my-turn-turn.png`) | 97 | 0 | 0 | 3 | 0.059 |
| Your turn, river (`phone-08-my-turn-river.png`) | 97 | 0 | 0 | 3 | 0.059 |
| End of a hand (`phone-09-hand-result-1.png`) | 46 | 3 | 5 | 4 | 0 |
| Picking a raise size (`phone-10-raise-sizing.png`) | 89 | 0 | 2 | 3 | 0.06 |
| End of a hand (`phone-11-hand-result-2.png`) | 42 | 3 | 6 | 4 | 0.2 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| high | overlap | button.primary "Start dealing" | 67% of the smaller one is covered by button in menu-row (<button>Remove Odds Oracle</button>) | 1 |
| high | overlap | [data-testid=stack-0] | 75% of the smaller one is covered by button in menu-row (<button title="No LLM key on the server: this seat will play) | 1 |
| high | overlap | span.tag.win "Flush" | 100% of the smaller one is covered by button in menu-row (<button title="No LLM key on the server: this seat will play) | 1 |
| high | overlap | span.tag.win "Flush" | 100% of the smaller one is covered by button in menu-row (<button>Add AI player</button>) | 1 |
| high | overlap | span.tag "Mucked" | 57% of the smaller one is covered by button in menu-row (<button title="No LLM key on the server: this seat will play) | 1 |
| high | overlap | button "Show my cards" | 64% of the smaller one is covered by button in menu-row (<button>Remove Odds Oracle</button>) | 1 |
| high | overlap | button "Add chips" | 68% of the smaller one is covered by button in menu-row (<button>Remove Odds Oracle</button>) | 1 |
| medium | layout-shift |  | Layout shift score 0.200 (good is under 0.1) | 1 |
| medium | overflow | button in menu-row (<button>Remove Odds Oracle</button>) | Sticks out of its container section.dock "Controls" by 77px | 1 |
| medium | overflow | button in menu-row (<button>Remove Calculator Cat</button>) | Sticks out of its container section.dock "Controls" by 77px | 1 |
| medium | overlap | button "Add gpt-oss (no key yet)" | 16% of the smaller one is covered by button in menu-row (<button>Remove Calculator Cat</button>) | 1 |
| medium | overlap | [data-testid=seat-2] | 24% of the smaller one is covered by div.bet "10" | 2 |
| medium | overlap | [data-testid=seat-0] | 17% of the smaller one is covered by button in menu-row (<button>Add AI player</button>) | 2 |
| medium | overlap | div.nameplate "Bot phone 1,000" | 37% of the smaller one is covered by button in menu-row (<button title="No LLM key on the server: this seat will play) | 1 |
| medium | overlap | [data-testid=hand-guide] | 42% of the smaller one is covered by button in menu-row (<button>Remove Odds Oracle</button>) | 1 |
| medium | overlap | button "Leave seat" | 20% of the smaller one is covered by button in menu-row (<button>Remove Calculator Cat</button>) | 1 |
| medium | overlap | button "Pause after this hand" | 40% of the smaller one is covered by button in menu-row (<button>Remove Calculator Cat</button>) | 2 |
| medium | overlap | span.dealer "D" | 25% of the smaller one is covered by [data-testid=seat-1] | 2 |
| medium | overlap | div.nameplate "Bot phone 940" | 28% of the smaller one is covered by button in menu-row (<button>Add AI player</button>) | 1 |
| medium | overlap | [data-testid=hand-guide] | 22% of the smaller one is covered by button in menu-row (<button title="No LLM key on the server: this seat will play) | 1 |
| low | truncated | span.game-name "No-Limit Hold'em 5/10" | Text is cut off: "No-Limit Hold'em 5/10" | 10 |
| low | truncated | span.name "Odds Oracle" | Text is cut off: "Odds Oracle" | 8 |
| low | truncated | span.name "Calculator Cat" | Text is cut off: "Calculator Cat" | 8 |
| low | truncated | strong "Flush, Ace high" | Text is cut off: "Flush, Ace high" | 1 |
| low | truncated | strong "Two Pair, Queens and Nines" | Text is cut off: "Two Pair, Queens and Nines" | 1 |

Steps:

- Created table FE5Q6B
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

## phone-landscape (844x390)

| Screen | Score | High | Medium | Low | Layout shift |
|---|---|---|---|---|---|
| The lobby on first visit (`phone-landscape-01-lobby.png`) | 100 | 0 | 0 | 0 | 0 |
| A new table before anyone sits (`phone-landscape-02-table-empty.png`) | 100 | 0 | 0 | 0 | 0 |
| Choosing a buy-in for a seat (`phone-landscape-03-buy-in.png`) | 100 | 0 | 0 | 0 | 0 |
| Seated with two AI players, before dealing (`phone-landscape-04-seated.png`) | 67 | 2 | 3 | 1 | 0 |
| Your turn, preflop (`phone-landscape-05-my-turn-preflop.png`) | 47 | 2 | 8 | 1 | 0.001 |
| Your turn, flop (`phone-landscape-06-my-turn-flop.png`) | 55 | 2 | 6 | 1 | 0.002 |
| Your turn, turn (`phone-landscape-07-my-turn-turn.png`) | 54 | 2 | 6 | 2 | 0.002 |
| Your turn, river (`phone-landscape-08-my-turn-river.png`) | 54 | 2 | 6 | 2 | 0.002 |
| End of a hand (`phone-landscape-09-hand-result-1.png`) | 22 | 4 | 9 | 2 | 0 |
| Picking a raise size (`phone-landscape-10-raise-sizing.png`) | 31 | 2 | 12 | 1 | 0.012 |
| End of a hand (`phone-landscape-11-hand-result-2.png`) | 36 | 3 | 8 | 2 | 0.003 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| high | offscreen | [data-testid=seat-2] | Partly outside the window (left -9, right 140) | 8 |
| high | overlap | button.primary "Start dealing" | 61% of the smaller one is covered by button in menu-row (<button>Remove Odds Oracle</button>) | 1 |
| high | overlap | span.dealer "D" | 64% of the smaller one is covered by [data-testid=seat-0] | 7 |
| high | overlap | button "Show my cards" | 69% of the smaller one is covered by button in menu-row (<button>Remove Odds Oracle</button>) | 1 |
| high | overlap | button "Add chips" | 71% of the smaller one is covered by button in menu-row (<button>Remove Odds Oracle</button>) | 1 |
| high | overlap | [data-testid=hand-guide] | 54% of the smaller one is covered by button in menu-row (<button>Remove Odds Oracle</button>) | 1 |
| medium | overflow | button in menu-row (<button>Remove Odds Oracle</button>) | Sticks out of its container section.dock "Controls" by 76px | 1 |
| medium | overflow | button in menu-row (<button>Remove Calculator Cat</button>) | Sticks out of its container section.dock "Controls" by 76px | 1 |
| medium | overlap | button "Add gpt-oss (no key yet)" | 19% of the smaller one is covered by button in menu-row (<button>Remove Calculator Cat</button>) | 1 |
| medium | overlap | [data-testid=seat-1] | 17% of the smaller one is covered by span.tag.blind "BB" | 1 |
| medium | overlap | [data-testid=seat-2] | 31% of the smaller one is covered by div.bet "10" | 2 |
| medium | overlap | div.nameplate "Calculator Cat AI 990" | 22% of the smaller one is covered by div.bet "10" | 1 |
| medium | overlap | [data-testid=seat-1] | 25% of the smaller one is covered by span.tag.action "Check" | 2 |
| medium | overlap | [data-testid=seat-1] | 24% of the smaller one is covered by span.tag "Folded" | 2 |
| medium | overlap | button.icon-btn.invite "Invite" | 35% of the smaller one is covered by button in menu-row (<button>Add AI player</button>) | 1 |
| medium | overlap | button.icon-btn.invite "Invite" | 47% of the smaller one is covered by button in menu-row (<button title="No LLM key on the server: this seat will play) | 2 |
| medium | overlap | button.icon-btn "Sound on" | 15% of the smaller one is covered by button in menu-row (<button>Add AI player</button>) | 1 |
| medium | overlap | button.icon-btn "Sound on" | 47% of the smaller one is covered by button in menu-row (<button title="No LLM key on the server: this seat will play) | 2 |
| medium | overlap | button.icon-btn.show-phone "Log & chat" | 23% of the smaller one is covered by button in menu-row (<button title="No LLM key on the server: this seat will play) | 2 |
| medium | overlap | [data-testid=hand-guide] | 20% of the smaller one is covered by button in menu-row (<button title="No LLM key on the server: this seat will play) | 1 |
| medium | overlap | button "Leave seat" | 20% of the smaller one is covered by button in menu-row (<button>Remove Calculator Cat</button>) | 2 |
| medium | overlap | button "Pause after this hand" | 40% of the smaller one is covered by button in menu-row (<button>Remove Calculator Cat</button>) | 2 |
| medium | overlap | span.dealer "D" | 42% of the smaller one is covered by [data-testid=seat-0] | 2 |
| medium | overlap | span.dealer "D" | 26% of the smaller one is covered by div.nameplate "Odds Oracle AI 1,040" | 2 |
| medium | overlap | [data-testid=seat-0] | 23% of the smaller one is covered by div.bet "10" | 1 |
| medium | overlap | img.card.card-md "Jack of diamonds" | 20% of the smaller one is covered by div.bet "10" | 1 |
| medium | overlap | img.card.card-md "6 of diamonds" | 21% of the smaller one is covered by div.bet "10" | 1 |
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
| low | truncated | strong "Two Pair, Eights and Sevens" | Text is cut off: "Two Pair, Eights and Sevens" | 3 |
| low | truncated | strong "Two Pair, Jacks and Fours" | Text is cut off: "Two Pair, Jacks and Fours" | 1 |

Steps:

- Created table DRAWSY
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
| Seated with two AI players, before dealing (`tablet-04-seated.png`) | 95 | 0 | 1 | 1 | 0 |
| Your turn, preflop (`tablet-05-my-turn-preflop.png`) | 95 | 0 | 1 | 1 | 0.06 |
| Your turn, flop (`tablet-06-my-turn-flop.png`) | 99 | 0 | 0 | 1 | 0.041 |
| Your turn, turn (`tablet-07-my-turn-turn.png`) | 99 | 0 | 0 | 1 | 0.041 |
| Your turn, river (`tablet-08-my-turn-river.png`) | 99 | 0 | 0 | 1 | 0.041 |
| End of a hand (`tablet-09-hand-result-1.png`) | 91 | 0 | 2 | 1 | 0 |
| Picking a raise size (`tablet-10-raise-sizing.png`) | 95 | 0 | 1 | 1 | 0.071 |
| End of a hand (`tablet-11-hand-result-2.png`) | 87 | 0 | 3 | 1 | 0.125 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| medium | layout-shift |  | Layout shift score 0.125 (good is under 0.1) | 1 |
| medium | overlap | button "Add gpt-oss (no key yet)" | 21% of the smaller one is covered by button in menu-row (<button>Remove Calculator Cat</button>) | 1 |
| medium | overlap | [data-testid=seat-2] | 17% of the smaller one is covered by div.bet "10" | 2 |
| medium | overlap | button "Add chips" | 18% of the smaller one is covered by button in menu-row (<button>Remove Calculator Cat</button>) | 1 |
| medium | overlap | button "Pause after this hand" | 40% of the smaller one is covered by button in menu-row (<button>Remove Calculator Cat</button>) | 2 |
| medium | overlap | [data-testid=hand-guide] | 30% of the smaller one is covered by button in menu-row (<button>Remove Calculator Cat</button>) | 1 |
| low | truncated | span.name "Calculator Cat" | Text is cut off: "Calculator Cat" | 8 |

Steps:

- Created table BXBTEM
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

## tablet-landscape (1024x768)

| Screen | Score | High | Medium | Low | Layout shift |
|---|---|---|---|---|---|
| The lobby on first visit (`tablet-landscape-01-lobby.png`) | 100 | 0 | 0 | 0 | 0 |
| A new table before anyone sits (`tablet-landscape-02-table-empty.png`) | 91 | 0 | 2 | 1 | 0 |
| Choosing a buy-in for a seat (`tablet-landscape-03-buy-in.png`) | 91 | 0 | 2 | 1 | 0 |
| Seated with two AI players, before dealing (`tablet-landscape-04-seated.png`) | 80 | 0 | 4 | 4 | 0 |
| Your turn, preflop (`tablet-landscape-05-my-turn-preflop.png`) | 60 | 0 | 9 | 4 | 0.103 |
| Your turn, flop (`tablet-landscape-06-my-turn-flop.png`) | 64 | 0 | 8 | 4 | 0.041 |
| Your turn, turn (`tablet-landscape-07-my-turn-turn.png`) | 64 | 0 | 8 | 4 | 0.021 |
| Your turn, river (`tablet-landscape-08-my-turn-river.png`) | 64 | 0 | 8 | 4 | 0.021 |
| End of a hand (`tablet-landscape-09-hand-result-1.png`) | 76 | 0 | 5 | 4 | 0 |
| Picking a raise size (`tablet-landscape-10-raise-sizing.png`) | 72 | 0 | 6 | 4 | 0.03 |
| End of a hand (`tablet-landscape-11-hand-result-2.png`) | 80 | 0 | 4 | 4 | 0.044 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| medium | layout-shift |  | Layout shift score 0.103 (good is under 0.1) | 1 |
| medium | overlap | [data-testid=hand-guide] | 18% of the smaller one is covered by button in menu-row (<button>Remove Calculator Cat</button>) | 3 |
| medium | overlap | button "Add gpt-oss (no key yet)" | 21% of the smaller one is covered by button in menu-row (<button>Remove Calculator Cat</button>) | 1 |
| medium | overlap | span.dealer "D" | 50% of the smaller one is covered by [data-testid=seat-0] | 5 |
| medium | overlap | button "Pause after this hand" | 40% of the smaller one is covered by button in menu-row (<button>Remove Calculator Cat</button>) | 2 |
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

- Created table DWD2KR
- Sat down
- Added two AI players
- Started dealing
- Hand 0 preflop (0-preflop): acted
- Hand 1 preflop (1-preflop): acted
- Hand 1 flop (1-flop): acted
- Hand 1 turn (1-turn): acted
- Hand 1 river (1-river): acted
- Hand 2: raised with a preset
- Hand 2 flop (2-flop): acted
- Hand 2 turn (2-turn): acted
- Hand 2 river (2-river): acted
- Hand 3 preflop (3-preflop): acted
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
| Seated with two AI players, before dealing (`desktop-04-seated.png`) | 89 | 0 | 2 | 3 | 0 |
| Your turn, preflop (`desktop-05-my-turn-preflop.png`) | 97 | 0 | 0 | 3 | 0.069 |
| Your turn, flop (`desktop-06-my-turn-flop.png`) | 97 | 0 | 0 | 3 | 0.009 |
| Your turn, turn (`desktop-07-my-turn-turn.png`) | 97 | 0 | 0 | 3 | 0.009 |
| Your turn, river (`desktop-08-my-turn-river.png`) | 97 | 0 | 0 | 3 | 0.01 |
| End of a hand (`desktop-09-hand-result-1.png`) | 89 | 0 | 2 | 3 | 0 |
| Picking a raise size (`desktop-10-raise-sizing.png`) | 97 | 0 | 0 | 3 | 0.019 |
| End of a hand (`desktop-11-hand-result-2.png`) | 89 | 0 | 2 | 3 | 0.028 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| medium | overlap | [data-testid=hand-guide] | 18% of the smaller one is covered by button in menu-row (<button>Remove Calculator Cat</button>) | 3 |
| medium | overlap | button "Add gpt-oss (no key yet)" | 21% of the smaller one is covered by button in menu-row (<button>Remove Calculator Cat</button>) | 1 |
| medium | overlap | button "Pause after this hand" | 40% of the smaller one is covered by button in menu-row (<button>Remove Calculator Cat</button>) | 2 |
| low | truncated | [data-testid=hand-number] | Text is cut off: "Hand -" | 3 |
| low | truncated | span.name "Odds Oracle" | Text is cut off: "Odds Oracle" | 8 |
| low | truncated | span.name "Calculator Cat" | Text is cut off: "Calculator Cat" | 8 |
| low | truncated | [data-testid=hand-number] | Text is cut off: "Hand 1" | 7 |

Steps:

- Created table ELULEW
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
