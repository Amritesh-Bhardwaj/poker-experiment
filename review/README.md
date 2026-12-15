# UI review bot

`review/ui-review.mjs` plays the site in headless Chromium at a phone size (390x844) and a desktop
size (1440x900). It goes through the lobby, makes a table, sits down, adds two AI players and plays
three hands, raising once with a preset. It takes a screenshot of each screen and checks it with
`review/audit.js`:

- **contrast**: text against its background, against WCAG AA (4.5:1, or 3:1 for large text)
- **tap-target**: buttons and fields smaller than 44px on phone or 24px on desktop
- **overlap**: buttons, chips, cards and labels covering each other
- **overflow**: sideways scrolling, or fields sticking out of their panel
- **truncated**: text cut off with an ellipsis
- **above-the-fold**: your action buttons not fully on screen when it is your turn
- **offscreen**: seats, pot or board outside the window
- **layout-shift**: things jumping around after they appear (CLS)
- console errors and uncaught page errors

Each screen starts at 100 and loses 10 per high, 4 per medium and 1 per low finding. The report goes
to `review-output/<label>/report.md`, with `report.json` and the screenshots beside it.

## Running it

In GitHub: the **UI review** workflow runs on pull requests that touch the site, and can be started
from the Actions tab. The report is on the run's summary page.

Locally, with the site and game server running:

```sh
npx playwright install chromium        # once
cd server && npx wrangler dev --port 8787 --var CLIENT_ORIGIN:http://localhost:3000 &
cd .. && NEXT_PUBLIC_SERVER_URL=http://localhost:8787 npm run dev &
BASE_URL=http://localhost:3000 npm run review:ui -- mylabel
```

`REVIEW_HANDS` changes how many hands it plays, and `REVIEW_MIN_SCORE` makes it fail below a score.
