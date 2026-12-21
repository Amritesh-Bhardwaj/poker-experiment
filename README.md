# Pocket Table

Play-money Texas Hold'em that friends join from a link, with AI players at the table. All chips are fake: nothing can be bought, sold or cashed out.

```
Vercel      ── Next.js frontend: lobby, table, actions             (this folder)
   │ HTTPS to create a table, one WebSocket per table to play
Cloudflare  ── Worker that routes to one Durable Object per table  (server/)
               poker engine, timers, AI seats, built-in storage for people and chips
```

Each table is its own [Durable Object](https://developers.cloudflare.com/durable-objects/), found by the table code, so everyone at a table talks to the same single copy of the game state. There is no separate database: the object's own storage keeps the settings, players, seats and chips after every hand.

## How a game night works

1. Open the site, type your name, pick **No-Limit**, **Pot-Limit** or **Fixed-Limit**, set the big blind and the buy-in range, and press **Create table**. You get a 6-character code and a page like `/t/K7Q2MX`.
2. Press **Copy invite link** and send it to friends. They open it, type a name, press **Sit here** and choose how many play chips to buy in for.
3. As host, add AI players (**Add AI** for the equity bot, **Add gpt-oss** for the LLM seat) and press **Start dealing**.
4. Hands deal automatically. Each player gets a shot clock (30 s by default); two timeouts in a row sit you out until you press **I'm back**. Busted players can rebuy play chips, and anyone can **Add chips** between hands up to the table maximum.

Refreshing the page or a dropped phone connection rejoins your seat (your identity is kept in the browser).

## The game engine (`server/src`)

- `evaluator.js`: best 5 of 7 cards with full kicker comparison, true ties, wheel straights, and two-trips full houses. Tested against [pokersolver](https://www.npmjs.com/package/pokersolver) on 20,000 random matchups.
- `table.js`: Hold'em in three betting structures, following the [Poker TDA rules](https://www.pokertda.com/view-poker-tda-rules/) and [Robert's Rules of Poker](https://www.pagat.com/docs/RobsPkrRules11.pdf). See [Rules the game follows](#rules-the-game-follows).
- `room.js`: rooms, seats, shot clock, rebuys, AI turns, and the snapshot that is saved between hands.
- `host.js`: one table's connections and the JSON message protocol (join, sit, act, chat, ...). Runs the same in Node tests and on Cloudflare.
- `worker.mjs`: the Cloudflare Worker and the `PokerTable` Durable Object that wraps `host.js`.
- `bots/equity.js` and `bots/strategy.js`: the default AI. Preflop it plays a hand chart that widens with position and 3-bets strong hands. After the flop it estimates each opponent's likely hands from what they did this hand (and, through `bots/stats.js`, from what they have done and shown in earlier hands), measures its odds against those hands, prices calls against the pot, and sizes bets for value with some semi-bluffs and river bluffs. Short stacks play push-or-fold. A decision takes well under 5 ms of CPU, inside Cloudflare's free plan.
- `fasteval.js`: a bitmask hand scorer that returns exactly the same scores as `evaluator.js` but much faster, for the AI's simulations.
- `bots/spot.js`: what an AI seat sees on its turn. The room and the benchmark both use it.
- `bots/llm.js`: the LLM seat. Sends the spot to an OpenAI-compatible API (default `openai/gpt-oss-20b` on Groq) and asks for a JSON action. Any timeout, rate limit, error or illegal answer falls back to the equity bot, and the table shows how many decisions the LLM really made versus fell back.

## Rules the game follows

**Betting structures** (chosen when the table is made):

- **No-limit**: bet or raise up to your whole stack. A raise must be at least the largest bet or raise so far in the round (TDA 45-A). There is no cap on the number of raises (TDA 50).
- **Pot-limit**: the most you can raise is the size of the pot after you call (TDA 56). Before the flop the blinds count as full even if a blind is short.
- **Fixed-limit**: bets and raises are one small bet (the big blind) before the flop and on the flop, and one big bet (twice that) on the turn and river. Betting is **capped at a bet and three raises per round**; heads-up there is no cap (Robert's Rules, Limit Poker 5).

**"Caps"** here means that fixed-limit raise cap. The table also caps buy-ins: each table has a minimum and maximum buy-in (at least 10 big blinds in big-bet games and 20 in limit, which is Robert's ten maximum bets).

**Short all-ins**: in no-limit and pot-limit, an all-in for less than a full raise doesn't reopen the betting for players who already acted, even when several short all-ins add up, unless together they reach a full raise (TDA 49-A). In fixed-limit, an all-in of at least half a bet reopens it (Robert's Rules).

**Button and blinds**: a dead button (TDA 34, 36-B), so nobody skips or repeats a big blind when players leave; heads-up the button posts the small blind and nobody posts the big blind twice in a row (TDA 36-C). New players and players back from sitting out wait for the big blind, or can choose to post a big blind and play the next hand.

**Showdown**: the last player to bet or raise on the river shows first; with no river bet, the first player left of the button (TDA 18-A). Others show only if they can win or tie a pot they're in, and muck otherwise. When a player is all-in and betting is over, every hand is shown (TDA 17). After the hand, anyone who was dealt in can press **Show my cards**. Uncalled bets go back, side pots are split correctly, and odd chips go to the first winner left of the button (TDA 21).

**Table stakes**: chips can only be added between hands, never during one, and only up to the maximum buy-in. A player who leaves and comes back to the same table returns with the chips they left with, so nobody can win big, leave and come back short.

## Card art

The cards are ready-made open-source art: the faces are Byron Knoll's public-domain [vector-playing-cards](https://github.com/notpeter/vector-playing-cards), and the back is from [SVG-cards](https://github.com/htdebeer/SVG-cards) (LGPL-2.1). Sources, authors and licenses are in [`public/cards/CREDITS.md`](public/cards/CREDITS.md).

## Tests

```bash
npm test                    # front end: helpers and components, checked against the real game server state
cd server && npm test       # engine rules, evaluator, bots, rooms and the table protocol
```

## Measuring the AI (`server/bench`)

`cd server && npm run bench` plays the AI against simple opponents (a calling station, a random player, a maniac, a player who moves all in every hand, and a tight-aggressive rule bot) and against a frozen copy of the earlier AI (`bench/equity-v1.js`), on the real table engine, and prints big blinds won per 100 hands with 95% error bars plus thinking time per decision. Heads-up deals are played twice with the seats swapped and 6-handed deals six times with the AI in every seat, so luck mostly cancels out. Add `--deals 3000` for tighter numbers.

Results at 3,000 deals (December 2026):

| Match | New AI | Earlier AI |
|---|---:|---:|
| Heads-up vs tight-aggressive rules | +31.6 ± 20.3 | -3.2 ± 44.0 |
| 6-handed vs 5 tight-aggressive | +29.4 ± 23.3 | -40.2 ± 35.7 |
| Fixed-limit heads-up vs tight-aggressive | +57.1 ± 14.8 | +8.8 ± 20.5 |
| Heads-up vs calling station | +897.0 ± 61.0 | +193.8 ± 13.5 |
| Heads-up vs random | +469.5 ± 56.4 | +517.0 ± 52.0 |
| Heads-up vs maniac | +1265.7 ± 111.6 | +1536.4 ± 99.1 |
| Heads-up vs all-in jammer (after the all-in fix, 2,000 deals) | +732.9 ± 150.6 | +744.6 ± 147.2 |

Head to head the new AI wins +292.8 ± 39.4 bb/100 heads-up and +256.1 ± 49.5 bb/100 against five copies of the earlier one. The earlier AI still does better against the random player and a heads-up maniac, because calling down with any odds is close to ideal against players who don't care about their cards.

## Tuned settings (`server/bench/tune.js`)

Every number the AI uses to decide (how wide it opens, when it bets for value, how big, how often it bluffs, how much of its odds it expects to realize when calling) sits in `DEFAULTS` in `src/bots/strategy.js`. `bench/tune.js` searches them with the cross-entropy method: each round it plays 20 variations on the same deals against the live AI itself, the tight-aggressive bot (heads-up and 6-handed), the earlier AI and the easy opponents, and moves toward the best. The current values come from 47 rounds (December 2026). Checked afterwards on 2,000 fresh deals, the tuned AI beat the previous version by +83.1 ± 33.7 bb/100 heads-up and +36.4 ± 25.6 against five copies 6-handed.

## Automation (all free)

- **CI** (`.github/workflows/ci.yml`): every pull request runs the game server tests, a dry-run bundle of the Worker, and the website's tests, lint, build and type check.
- **AI benchmark** (`.github/workflows/ai-benchmark.yml`): on pull requests that touch the game server, every Monday, and by hand from the Actions tab. It posts the results table on the pull request and fails if the AI gets too slow for Cloudflare's free plan.
- **Tuning** (`.github/workflows/ai-tune.yml`): runs the settings search from the Actions tab and uploads the best settings found.
- **Deploy** (`.github/workflows/deploy-game-server.yml`): pushes to `main` deploy the Worker after the tests pass; Vercel deploys the site.

Public repositories get unlimited GitHub Actions minutes on standard runners, and none of this needs a paid service.

## Game-theory (CFR) experiment (`server/cfr`)

The repo also has a counterfactual regret minimisation (CFR) toolkit, the method family behind Libratus, Pluribus and DeepStack:

- `cfr/kuhn.js` and `cfr/leduc.js` solve Kuhn poker and Leduc Hold'em with CFR+. The tests check them against known answers: Kuhn's game value of -1/18, and Leduc's value of about -0.0856 with an exact best response showing under 0.003 chips per hand of exploitability (0.0004 after 1,000 iterations).
- `cfr/hunl-train.js` trains heads-up no-limit Hold'em on a simplified game (`src/bots/hunl-abstract.js`: half-pot, pot and all-in bets; the 169 starting-hand classes; 16 strength buckets per street after the flop, by expected squared hand strength) with external-sampling Monte Carlo CFR. `cfr/merge.js` combines parallel runs.
- `src/bots/cfrplayer.js` plays a trained strategy in the real game, translating any real bet size into the trained sizes with pseudo-harmonic mapping.
- `.github/workflows/cfr-train.yml` trains on GitHub's free runners: change `cfr/train-request.json` (or start it from the Actions tab) and 8 jobs train for up to 5.5 hours each, then the result is benchmarked against the current AI.

**Result so far (December 2026): not good enough to switch on.** A run of 445 million training hands, with heads-up hands played by the CFR strategy and everything else by the regular AI, came out worse than the regular AI alone against the earlier AI (+182.9 ± 44.1 against +317.8 ± 52.9 bb/100) and the random bot (+169.8 ± 59.4 against +473.5 ± 78.8), and level against the tight-aggressive bot (+45.2 against +49.4). An equilibrium strategy doesn't try to exploit weak players, which is where the regular AI earns most, and this abstraction is coarse. So the live game doesn't use it. Finer card buckets, more bet sizes, and exploiting opponents on top of the equilibrium are the next things to try.

## Why the default AI is not an LLM

The original plan was to run the AI on gpt-oss. The published evidence doesn't support an LLM being the strongest option:

- [GTO Wizard Benchmark](https://arxiv.org/abs/2603.23660) (Mar 2026): every LLM tested lost to GTO Wizard's solver-based AI in heads-up no-limit. The best was GPT-5.3 at maximum reasoning, at -16 bb/100. GPT-4o lost 64.9 bb/100, about the same as a bot that always folds (-64.6). gpt-oss was not tested.
- [Vals AI Poker Agent](https://www.vals.ai/benchmarks/poker_agent) (Dec 2025, LLMs playing each other): GPT OSS 120B ranked 13th of 17 (TrueSkill 1015 against a 1000 baseline), at about 13 s per decision.
- [PokerSkill](https://arxiv.org/abs/2605.30094) (May 2026): even with an expert-written skill library, the best LLM agent lost 57 mbb/hand to GTO Wizard.
- [PokerBench](https://arxiv.org/abs/2501.08328) (AAAI 2025): a fine-tuned Llama-3 8B beat GPT-4 on solver-agreement accuracy but still lost to it head to head over 1,000 hands, so accuracy on a benchmark didn't translate into winning.
- [SpinGPT](https://arxiv.org/abs/2509.22387) (2025/26): a small model can work if it's trained for poker. A Llama-3.1-8B fine-tuned on expert and solver hands beat Slumbot by 13.4 ± 12.9 bb/100 over 30,000 hands.
- What beats strong humans is search plus game theory: [DeepStack](https://arxiv.org/abs/1701.01724) (Science 2017, University of Alberta and Charles University) beat professionals by 486 mbb/game with under 5 s per decision on one GTX 1080, using continual re-solving with depth-limited lookahead and counterfactual value networks. DeepMind's [Student of Games](https://arxiv.org/abs/2112.03178) (Science Advances 2023) generalizes that approach (growing-tree CFR plus a value-and-policy network) and beats Slumbot by 7 ± 3 mbb/hand, but trains at TPU scale.

Free-tier cost matters too: Groq's free tier for gpt-oss-20b and -120b allows 10 requests a minute and 100 a day, which is about 100 decisions a day.

So the LLM seat is here as an experiment. Put it at the table next to the equity bot and your friends, and the result settles the question for this table.

**Next steps for a stronger bot:** train CFR on a small game first (Leduc Hold'em in [OpenSpiel](https://github.com/google-deepmind/open_spiel)), then try depth-limited re-solving in the DeepStack style, or fine-tune a small model on solver output in the SpinGPT style. Both plug into `bots/` with the same `decide(spot)` interface.

## Run it locally

```bash
# game server (runs in Cloudflare's own runtime on your machine, no account needed)
cd server && npm install && npm run dev     # http://localhost:8787
npm test                                    # engine, evaluator, bots, and the table protocol
npm run smoke                               # with `npm run dev` running: 2 players + an AI over real WebSockets

# frontend (new terminal, repo root)
npm install && npm run dev                  # http://localhost:3000
npm test                                    # front-end tests (Vitest)
```

The frontend talks to `NEXT_PUBLIC_SERVER_URL` (default `http://localhost:8787`).

## Deploy (free tiers)

1. **Game server on Cloudflare.** Durable Objects are on the Workers Free plan (SQLite-backed ones only, which is what this uses): 100,000 requests a day, 13,000 GB-s of run time a day, 5 GB of storage. Incoming WebSocket messages count 20 to 1 as requests. ([pricing](https://developers.cloudflare.com/durable-objects/platform/pricing))
   ```bash
   cd server
   npx wrangler login                              # opens Cloudflare in your browser
   npx wrangler deploy                             # prints https://poker-experiment.<your-subdomain>.workers.dev
   ```
   Or connect the repo in the Cloudflare dashboard (Workers Builds) instead: Worker name `poker-experiment`, build command `npm run build`, deploy command `npx wrangler deploy`, and the branch you want live. Root directory can be left empty (the root `wrangler.jsonc` deploys the server) or set to `server`. Every push to that branch then deploys.

   Or let GitHub Actions deploy it: `.github/workflows/deploy-game-server.yml` runs the server tests and deploys on every push to `main` (and by hand from the Actions tab). Add two repository secrets under Settings > Secrets and variables > Actions: `CLOUDFLARE_API_TOKEN` (an API token from the "Edit Cloudflare Workers" template) and `CLOUDFLARE_ACCOUNT_ID`.
2. **Frontend on Vercel**: import this repo, set `NEXT_PUBLIC_SERVER_URL` to that workers.dev address, deploy.
3. **Lock the server to your site**: set `CLIENT_ORIGIN` in `server/wrangler.jsonc` to your Vercel address (e.g. `https://pocket-table.vercel.app`, comma-separate several) and run `npx wrangler deploy` again. Until then any website could open tables on your server.
4. **LLM seat** (optional): `npx wrangler secret put LLM_API_KEY` and paste a Groq key. `LLM_BASE_URL` and `LLM_MODEL` (in `vars`) point it at any other OpenAI-compatible host.

How it behaves on the free plan:

- A table stays in memory while anyone is connected, so turn timers and AI moves keep running. When everyone leaves, dealing stops and Cloudflare can unload it; the next visitor gets it back from storage with the seats and chips from the last finished hand.
- A table nobody opens for 7 days is deleted.
- Cloudflare creates each table near whoever opens it first. Its docs don't say whether that can be inside India.
