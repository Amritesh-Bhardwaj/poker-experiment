# How Pocket Table compares with popular free poker games

This compares the look and feel of Pocket Table with the things most free online poker games have in
common. It lists shared conventions of the genre only. Nothing here copies any one game's art,
branding, names, layout or look.

## Where I looked (December 2026)

- PokerNews, "Where to play online poker games for free": the list of free and play-money sites
  (WSOP, Replay Poker, Poker Patio, PokerStars Play Money and others).
  https://www.pokernews.com/strategy/where-to-play-online-poker-games-for-free-27137.htm
- PokerListings, Replay Poker review: custom avatars, a four-colour deck option, a preferred seat,
  tables you share by link. https://www.pokerlistings.com/poker-sites/replay-poker
- pokerfuse on Replay Poker's move to an HTML5 client.
  https://pokerfuse.com/news/casinos-and-gambling/replay-poker-completes-full-roll-out-its-new-html5-platform/
- App Store pages for WSOP and Zynga Poker: 5- and 9-seat tables, emotes, gifts and friends.
  https://apps.apple.com/us/app/id719525810 and https://apps.apple.com/us/app/-/id354902315
- Poker Patio, "Our design philosophy": simple, no pop-ups, quick to get in, easy betting, made for
  phones. https://pokerpatio.com/blog/our-design-philosophy-and-long-term-goals-at-poker-patio/
- The Game Haus, "The evolution of poker visuals": the pot tied to the hand, readable stacks, bets
  moving to the pot, a clear all-in cue, an instant highlight on who acts, steady action buttons
  that are bigger on phones. https://thegamehaus.com/gamingg/the-evolution-of-poker-visuals-from-text-lobbies-to-rich-table-uis/2026/01/12/
- PokerListings on the Juicy Stakes table redesign: your seat centred at the bottom, avatars, a
  visible timer, the winning hand shown, a bet slider.
  https://www.pokerlistings.com/news/enjoy-the-shiny-new-table-design-and-features-at-juicy-stakes-poker
- A look at Poker Patio's public lobby and a table in a browser.

## Genre conventions, and where Pocket Table stood

| Convention | Before | After this change |
|---|---|---|
| Oval felt with a padded wood rail | Plain oval with a flat brown border | Lit felt, inner line, grained rail, sized to fit the window |
| Seat pods with avatars | Name boxes only, no avatar | Round avatar from the player's initials (robot face for AI players) beside a name and stack plate |
| Visible turn timer | Thin bar under the name | Ring around the acting player's avatar that turns red near the end, plus a bar across the action dock |
| Your seat at the bottom, your cards larger | At the bottom, same size cards | At the bottom, larger cards |
| Bet chips in front of seats moving to the pot | A red dot and a number | Chip stacks sized to the bet that slide out from the seat |
| Pot in the middle | One number that also counted the bets still in front of players | Chips already gathered in the middle, with the total pot |
| Dealer button on the felt | Under the nameplate, often hidden | On the felt beside the dealer's seat, moving round each hand |
| Deal and flip animation | None | Cards deal in and flip; the pot and labels pop; respects reduced-motion settings |
| What each player did | Only in the side log | A label on each seat (Check, Call, Raise, Fold, All-in) |
| Distinct all-in and winner cues | Text tags | Red all-in plate, gold glow and a floating "+chips" on the winner |
| Action bar with presets and a slider | Present, but below the fold on phones and short laptops | Docked at the bottom of the screen, bigger buttons, colour per action |
| Hand history and chat | Two boxes beside the table, mostly empty | Tabs beside the table on desktop, a "Log & chat" sheet on phones |
| Sound | None | Deal, flip, chip, check and your-turn sounds made in the browser, with a mute button |
| Lobby with a clear way in | A plain form | A welcome section with a table preview, then "Start a table" and "Join a friend" |
| Host tools out of the way | Remove buttons on the felt | Setup buttons in the dock before dealing, then a Players menu |

## Not done here

- Custom or uploaded avatars, emotes and gifts.
- A lobby list of open tables: the game server keeps tables private to whoever has the link.
- A four-colour deck option.

All new visuals are drawn in CSS or as inline SVG written for this project, and the sounds are made
by the browser's Web Audio API, so there are no new image or sound files and no new licences.
The card faces are the existing open-source set recorded in public/cards/CREDITS.md.
