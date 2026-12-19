'use strict';
// What the AI seats remember about each player at the table, built from finished hands:
// how often they play a hand (VPIP), raise before the flop (PFR), bet or raise after the
// flop, and call or fold when someone bets into them. The strategy uses this to widen or
// narrow what it puts each opponent on: a player who raises every hand isn't always strong.
//
// At showdowns it also notes what players turned over after betting or calling: someone
// who keeps showing air after betting is bluffing, someone who calls down with nothing is
// a calling station. That is the strongest signal of the lot.
//
// Kept in memory per room; it starts fresh if the room restarts. Estimates are smoothed
// toward typical values until a player has played enough hands to say otherwise.
const { connect, boardInfo } = require('./features');
const { cardId } = require('../fasteval');
const { PREFLOP_PCT } = require('./preflop-table');
const { handClass } = require('./features');

const PRIOR = { vpip: 0.3, pfr: 0.18, agg: 0.35, callVsBet: 0.45, foldVsBet: 0.45, bluffShown: 0.25, weakCallShown: 0.25, raiseShownPct: 0.12, callShownPct: 0.3 };
const WEIGHT = 12; // how many observations the typical values count as
const SHOWN_WEIGHT = 4; // showdowns are rarer, so they move the estimate sooner
const EMPTY = { hands: 0, vpip: 0, pfr: 0, postActs: 0, postAgg: 0, facedBet: 0, calledBet: 0, foldedBet: 0, aggShown: 0, aggShownWeak: 0, callShown: 0, callShownWeak: 0, pfrShown: 0, pfrShownPct: 0, pfcShown: 0, pfcShownPct: 0 };
const STREET_LEN = { flop: 3, turn: 4, river: 5 };

class TableStats {
  constructor() {
    this.players = new Map();
  }

  _row(id) {
    let r = this.players.get(id);
    if (!r) {
      r = { ...EMPTY };
      this.players.set(id, r);
    }
    return r;
  }

  // hand: table.hand after it finished; seats: table.seats (to map seat numbers to players).
  record(hand, seats) {
    if (!hand || !hand.log) return;
    const idOf = new Map();
    for (const i of hand.players.keys()) if (seats[i]) idOf.set(i, seats[i].id);
    const vpip = new Set();
    const pfr = new Set();
    const postKinds = new Map(); // seat -> [{ len, kind }] for bets, raises and calls after the flop
    let street = null;
    let betOnStreet = false;
    for (const e of hand.log) {
      if (e.seat === undefined || !e.street) continue;
      const id = idOf.get(e.seat);
      if (!id) continue;
      if (e.street !== street) {
        street = e.street;
        betOnStreet = street === 'preflop';
      }
      const a = e.action;
      const kind = a.startsWith('raise') ? 'raise' : a.startsWith('bet') ? 'bet' : a.startsWith('call') ? 'call' : a.startsWith('check') ? 'check' : a.startsWith('fold') ? 'fold' : 'post';
      if (kind === 'post') continue;
      if (street === 'preflop') {
        if (kind === 'call' || kind === 'raise' || kind === 'bet') vpip.add(id);
        if (kind === 'raise' || kind === 'bet') pfr.add(id);
        continue;
      }
      const r = this._row(id);
      if (kind === 'bet' || kind === 'raise' || kind === 'call') {
        if (!postKinds.has(e.seat)) postKinds.set(e.seat, []);
        postKinds.get(e.seat).push({ len: STREET_LEN[street], kind: kind === 'call' ? 'call' : 'agg' });
      }
      if (kind !== 'fold') {
        r.postActs++;
        if (kind === 'bet' || kind === 'raise') r.postAgg++;
      }
      if (betOnStreet && (kind === 'call' || kind === 'fold' || kind === 'raise')) {
        r.facedBet++;
        if (kind === 'call') r.calledBet++;
        if (kind === 'fold') r.foldedBet++;
      }
      if (kind === 'bet' || kind === 'raise') betOnStreet = true;
    }
    // Showdown: what did the players still in turn over?
    const live = [...hand.players].filter(([, p]) => !p.folded);
    if (live.length >= 2 && hand.board.length === 5) {
      const boardIds = hand.board.map(cardId);
      for (const [seat, p] of live) {
        const id = idOf.get(seat);
        const acts = postKinds.get(seat) || [];
        if (!id || p.holeCards.length !== 2) continue;
        const [a, b] = p.holeCards.map(cardId);
        const r = this._row(id);
        // How good were the hands they raised or called with before the flop?
        const pct = PREFLOP_PCT[handClass(p.holeCards)];
        if (pfr.has(id)) {
          r.pfrShown++;
          r.pfrShownPct += pct;
        } else if (vpip.has(id)) {
          r.pfcShown++;
          r.pfcShownPct += pct;
        }
        // Judge each bet or call by how the hand stood on that street.
        const agg = acts.filter((x) => x.kind === 'agg');
        const calls = acts.filter((x) => x.kind === 'call');
        if (agg.length) {
          r.aggShown++;
          if (agg.some((x) => connect(a, b, boardInfo(boardIds, x.len)) <= 1)) r.aggShownWeak++;
        }
        if (calls.length) {
          r.callShown++;
          if (calls.some((x) => connect(a, b, boardInfo(boardIds, x.len)) <= 1)) r.callShownWeak++;
        }
      }
    }
    for (const id of idOf.values()) {
      const r = this._row(id);
      r.hands++;
      if (vpip.has(id)) r.vpip++;
      if (pfr.has(id)) r.pfr++;
    }
  }

  // Smoothed estimates for one player, or the typical values if we've never seen them.
  get(id) {
    const r = this.players.get(id) || EMPTY;
    const est = (count, n, prior, w = WEIGHT) => (count + prior * w) / (n + w);
    return {
      hands: r.hands,
      vpip: est(r.vpip, r.hands, PRIOR.vpip),
      pfr: est(r.pfr, r.hands, PRIOR.pfr),
      agg: est(r.postAgg, r.postActs, PRIOR.agg),
      callVsBet: est(r.calledBet, r.facedBet, PRIOR.callVsBet),
      foldVsBet: est(r.foldedBet, r.facedBet, PRIOR.foldVsBet),
      bluffShown: est(r.aggShownWeak, r.aggShown, PRIOR.bluffShown, SHOWN_WEIGHT),
      weakCallShown: est(r.callShownWeak, r.callShown, PRIOR.weakCallShown, SHOWN_WEIGHT),
      raiseShownPct: (r.pfrShownPct + PRIOR.raiseShownPct * SHOWN_WEIGHT) / (r.pfrShown + SHOWN_WEIGHT),
      callShownPct: (r.pfcShownPct + PRIOR.callShownPct * SHOWN_WEIGHT) / (r.pfcShown + SHOWN_WEIGHT),
    };
  }
}

module.exports = { TableStats, PRIOR };
