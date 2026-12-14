# UI review: before

Site: http://localhost:3000. 2026-12-14T22:37:20.575Z.

**Average screen score: 59/100** across 22 screens. Findings: 13 high, 190 medium, 32 low.

## phone (390x844)

| Screen | Score | High | Medium | Low | Layout shift |
|---|---|---|---|---|---|
| The lobby on first visit (`phone-01-lobby.png`) | 52 | 0 | 12 | 0 | 0 |
| A new table before anyone sits (`phone-02-table-empty.png`) | 44 | 0 | 14 | 0 | 0 |
| Choosing a buy-in for a seat (`phone-03-buy-in.png`) | 32 | 0 | 17 | 0 | 0 |
| Seated with two AI players, before dealing (`phone-04-seated.png`) | 44 | 1 | 11 | 2 | 0 |
| Your turn, preflop (`phone-05-my-turn-preflop.png`) | 0 | 2 | 22 | 2 | 0.045 |
| Your turn, flop (`phone-06-my-turn-flop.png`) | 2 | 2 | 19 | 2 | 0.03 |
| Your turn, turn (`phone-07-my-turn-turn.png`) | 2 | 2 | 19 | 2 | 0.024 |
| Your turn, river (`phone-08-my-turn-river.png`) | 2 | 2 | 19 | 2 | 0.024 |
| End of a hand (`phone-09-hand-result-1.png`) | 36 | 1 | 13 | 2 | 0 |
| Picking a raise size (`phone-10-raise-sizing.png`) | 0 | 2 | 20 | 2 | 0.026 |
| End of a hand (`phone-11-hand-result-2.png`) | 32 | 1 | 14 | 2 | 0.007 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| high | above-the-fold | div.actions "Your action" | The action controls end at 882px but the window is 844px tall, so the player has to scroll to act | 5 |
| high | offscreen | [data-testid=seat-2] | Partly outside the window (left -10, right 94) | 8 |
| medium | contrast | span.badge "AI" | Contrast 3.87:1, needs 4.5:1 | 8 |
| medium | overflow | input | Sticks out of its container section.panel "New table No-Limit Pot-Limit Fixed-Limit" by 13px | 1 |
| medium | overflow | button.sit "Sit here" | Sticks out of its container section.felt-wrap "POCKET TABLE Waiting for the host to sta" by 4px | 2 |
| medium | overlap | [data-testid=seat-1] | 30% of the smaller one is covered by div.bet "5" | 1 |
| medium | overlap | [data-testid=seat-1] | 30% of the smaller one is covered by button.tiny "Remove" | 7 |
| medium | overlap | img.card.card-sm "Face-down card" | 26% of the smaller one is covered by [data-testid=seat-2] | 6 |
| medium | overlap | [data-testid=seat-2] | 24% of the smaller one is covered by div.bet "10" | 2 |
| medium | overlap | div.nameplate "Calculator Cat AI 990" | 24% of the smaller one is covered by div.bet "10" | 1 |
| medium | overlap | img.card.card-sm "Ace of diamonds" | 26% of the smaller one is covered by [data-testid=seat-2] | 1 |
| medium | overlap | div.nameplate "Calculator Cat AI 980" | 24% of the smaller one is covered by div.bet "10" | 1 |
| medium | tap-target | input | 440x39px, smaller than 44x44px | 1 |
| medium | tap-target | button.active "No-Limit" | 131x37px, smaller than 44x44px | 1 |
| medium | tap-target | button "Pot-Limit" | 131x37px, smaller than 44x44px | 1 |
| medium | tap-target | button "Fixed-Limit" | 131x37px, smaller than 44x44px | 1 |
| medium | tap-target | select "2 3 4 5 6 7 8 9" | 183x38px, smaller than 44x44px | 1 |
| medium | tap-target | button.primary "Create table" | 406x39px, smaller than 44x44px | 1 |
| medium | tap-target | input "Table code" | 213x39px, smaller than 44x44px | 1 |
| medium | tap-target | button "Join" | 183x39px, smaller than 44x44px | 1 |
| medium | tap-target | a.brand "Pocket Table" | 112x24px, smaller than 44x44px | 10 |
| medium | tap-target | button "Copy invite link" | 129x39px, smaller than 44x44px | 10 |
| medium | tap-target | button.sit "Sit here" | 75x36px, smaller than 44x44px | 2 |
| medium | tap-target | button.primary "Start dealing" | 126x39px, smaller than 44x44px | 3 |
| medium | tap-target | button "Add AI (equity bot)" | 148x39px, smaller than 44x44px | 10 |
| medium | tap-target | button "Add gpt-oss (no key yet)" | 193x39px, smaller than 44x44px | 10 |
| medium | tap-target | input "Chat message" | 348x39px, smaller than 44x44px | 10 |
| medium | tap-target | button.sit.active "Sit here" | 75x36px, smaller than 44x44px | 1 |
| medium | tap-target | input.amount "Buy in at seat 1 chips" | 100x39px, smaller than 44x44px | 1 |
| medium | tap-target | button.primary "Sit down with 1000" | 169x39px, smaller than 44x44px | 1 |
| medium | tap-target | button "Cancel" | 75x39px, smaller than 44x44px | 1 |
| medium | tap-target | button.tiny "Remove" | 58x23px, smaller than 44x44px | 8 |
| medium | tap-target | button "Sit out" | 72x39px, smaller than 44x44px | 8 |
| medium | tap-target | button "Leave seat" | 101x39px, smaller than 44x44px | 8 |
| medium | tap-target | button.chip-btn.active "Min" | 42x28px, smaller than 44x44px | 4 |
| medium | tap-target | button.chip-btn "½ pot" | 54x28px, smaller than 44x44px | 4 |
| medium | tap-target | button.chip-btn "¾ pot" | 54x28px, smaller than 44x44px | 5 |
| medium | tap-target | button.chip-btn "Pot" | 42x28px, smaller than 44x44px | 4 |
| medium | tap-target | button.chip-btn "All-in" | 52x28px, smaller than 44x44px | 5 |
| medium | tap-target | input.amount "Raise to" | 100x39px, smaller than 44x44px | 5 |
| medium | tap-target | button "Pause after this hand" | 169x39px, smaller than 44x44px | 7 |
| medium | tap-target | button.chip-btn "Min" | 42x28px, smaller than 44x44px | 1 |
| medium | tap-target | button.chip-btn.active "Pot" | 42x28px, smaller than 44x44px | 1 |
| medium | tap-target | button "Show my cards" | 130x39px, smaller than 44x44px | 1 |
| low | truncated | span.name "Odds Oracle" | Text is cut off: "Odds Oracle" | 8 |
| low | truncated | span.name "Calculator Cat" | Text is cut off: "Calculator Cat" | 8 |

Steps:

- Created table REENGT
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

## desktop (1440x900)

| Screen | Score | High | Medium | Low | Layout shift |
|---|---|---|---|---|---|
| The lobby on first visit (`desktop-01-lobby.png`) | 96 | 0 | 1 | 0 | 0 |
| A new table before anyone sits (`desktop-02-table-empty.png`) | 100 | 0 | 0 | 0 | 0 |
| Choosing a buy-in for a seat (`desktop-03-buy-in.png`) | 100 | 0 | 0 | 0 | 0 |
| Seated with two AI players, before dealing (`desktop-04-seated.png`) | 94 | 0 | 1 | 2 | 0 |
| Your turn, preflop (`desktop-05-my-turn-preflop.png`) | 94 | 0 | 1 | 2 | 0.049 |
| Your turn, flop (`desktop-06-my-turn-flop.png`) | 94 | 0 | 1 | 2 | 0.094 |
| Your turn, turn (`desktop-07-my-turn-turn.png`) | 94 | 0 | 1 | 2 | 0.045 |
| Your turn, river (`desktop-08-my-turn-river.png`) | 94 | 0 | 1 | 2 | 0.044 |
| End of a hand (`desktop-09-hand-result-1.png`) | 94 | 0 | 1 | 2 | 0 |
| Picking a raise size (`desktop-10-raise-sizing.png`) | 94 | 0 | 1 | 2 | 0.054 |
| End of a hand (`desktop-11-hand-result-2.png`) | 90 | 0 | 2 | 2 | 0.236 |

No console errors.

| Severity | Check | Element | Finding | Screens |
|---|---|---|---|---|
| medium | contrast | span.badge "AI" | Contrast 3.87:1, needs 4.5:1 | 8 |
| medium | layout-shift |  | Layout shift score 0.236 (good is under 0.1) | 1 |
| medium | overflow | input | Sticks out of its container section.panel "New table No-Limit Pot-Limit Fixed-Limit" by 13px | 1 |
| low | tap-target | button.tiny "Remove" | 58x23px, smaller than 24x24px | 8 |

Steps:

- Created table TD8HPL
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
- Hand 2 flop (2-flop): acted
- Hand 2 turn (2-turn): acted
- Hand 2 turn (2-turn): acted
- Hand 2 river (2-river): acted
- Hand 2 river (2-river): acted
- Hand 3 preflop (3-preflop): acted
- Hand 3 flop (3-flop): acted
- Hand 3 turn (3-turn): acted
- Hand 3 river (3-river): acted
- Played to hand 4
