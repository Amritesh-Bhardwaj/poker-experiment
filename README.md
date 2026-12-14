# Pocket Table

Play-money Texas Hold'em that friends join from a link, with AI players at the table. All chips are fake: nothing can be bought, sold or cashed out.

```
Vercel  ── Next.js frontend: lobby, table, actions          (this folder)
   │ WebSocket (Socket.IO)
Render  ── Node + Express + Socket.IO game server            (server/)
   │        poker engine, timers, AI seats
Neon    ── Postgres, optional: chips and hand history        (DATABASE_URL)
```

## How a game night works

1. Open the site, type your name, press **Create table**. You get a 6-character code and a page like `/t/K7Q2MX`.
2. Press **Copy invite link** and send it to friends. They open it, type a name and press **Sit here**.
3. As host, add AI players (**Add AI** for the equity bot, **Add gpt-oss** for the LLM seat) and press **Start dealing**.
4. Hands deal automatically. Each player gets a shot clock (30 s by default); two timeouts in a row sit you out until you press **I'm back**. Busted players can rebuy play chips.

Refreshing the page or a dropped phone connection rejoins your seat (your identity is kept in the browser).

## The game engine (`server/src`)

- `evaluator.js`: best 5 of 7 cards with full kicker comparison, true ties, wheel straights, and two-trips full houses. Tested against [pokersolver](https://www.npmjs.com/package/pokersolver) on 20,000 random matchups.
- `table.js`: no-limit Hold'em rules: heads-up blind order, minimum raise sizes, all-ins for less than a full raise (which don't reopen raising), side pots, uncalled bets returned, odd chips left of the button, running out the board when everyone is all-in.
- `room.js`: rooms, seats, shot clock, rebuys, AI turns, persistence hooks.
- `bots/equity.js`: the default AI. Monte Carlo win probability against random hands, compared with pot odds, with some randomized bet sizing and occasional bluffs. Fast and free, and beatable.
- `bots/llm.js`: the LLM seat. Sends the spot to an OpenAI-compatible API (default `openai/gpt-oss-20b` on Groq) and asks for a JSON action. Any timeout, rate limit, error or illegal answer falls back to the equity bot, and the table shows how many decisions the LLM really made versus fell back.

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
# game server
cd server && npm install && npm start      # http://localhost:4000
npm test                                    # engine, evaluator, bots, and an end-to-end socket test

# frontend (new terminal, repo root)
npm install && npm run dev                  # http://localhost:3000
```

The frontend talks to `NEXT_PUBLIC_SERVER_URL` (default `http://localhost:4000`).

## Deploy (free tiers)

Vercel can hold WebSockets now, but each connection is tied to one function instance and room state has to live in an external store. A poker table needs one authoritative state, so the game server runs as a normal long-lived Node process.

1. **Game server on Render** (free web service: 512 MB, sleeps after 15 minutes without traffic, about a minute to wake, 750 hours a month). In Render, choose **New > Blueprint** and pick this repo and branch: `render.yaml` sets it up in the Singapore region. Fill in `CLIENT_ORIGIN` with your Vercel URL.
2. **Database on Neon** (optional; free plan: 1 GB per project, scales to zero after 5 minutes idle, doesn't expire). Create a project and put its connection string in `DATABASE_URL` on Render. Without it, rooms live in memory, which is fine for a game night. Render's own free Postgres is deleted 30 days after it's created, which is why it isn't used here.
3. **Frontend on Vercel**: import this repo, set `NEXT_PUBLIC_SERVER_URL` to the Render URL (e.g. `https://pocket-table-server.onrender.com`), deploy.
4. **LLM seat** (optional): put a Groq API key in `LLM_API_KEY` on Render. `LLM_BASE_URL` and `LLM_MODEL` point it at any other OpenAI-compatible host.

The first visit after the server has been asleep shows "Connecting to the game server" for up to a minute while Render wakes it.
