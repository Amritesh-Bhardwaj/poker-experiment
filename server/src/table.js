'use strict';
// Texas Hold'em table engine for cash games. Pure game logic: no timers, no sockets.
// The room layer drives it (timers, bots, broadcasting).
//
// Rules follow the Poker TDA rules (betting, re-opening, showdown, odd chips, pot-limit
// pot size) and Robert's Rules of Poker for the cash-game parts the TDA leaves out
// (fixed-limit raise cap, unlimited raising heads-up, dead button, new players waiting
// for the big blind). Rule numbers are noted next to the code that applies them.
const { fullDeck, shuffle, cryptoRandom } = require('./cards');
const { evaluate } = require('./evaluator');
const { describeHand } = require('./handguide');

const STREETS = ['preflop', 'flop', 'turn', 'river'];
const STRUCTURES = ['nl', 'pl', 'fl'];
const STRUCTURE_NAMES = { nl: 'No-Limit', pl: 'Pot-Limit', fl: 'Fixed-Limit' };
// Robert's Rules, Betting and Raising 4(a): a bet and three raises.
const DEFAULT_RAISE_CAP = 4;

class Table {
  constructor({
    smallBlind = 5,
    bigBlind = 10,
    maxSeats = 9,
    structure = 'nl',
    raiseCap = DEFAULT_RAISE_CAP,
    rng = cryptoRandom,
    deckFactory = null,
  } = {}) {
    if (bigBlind < smallBlind) throw new Error('big blind must be >= small blind');
    if (!STRUCTURES.includes(structure)) throw new Error('unknown betting structure');
    this.smallBlind = smallBlind;
    this.bigBlind = bigBlind;
    this.maxSeats = maxSeats;
    this.structure = structure;
    this.raiseCap = raiseCap;
    this.rng = rng;
    this.deckFactory = deckFactory; // tests only: returns a deck whose last element is dealt first
    this.seats = new Array(maxSeats).fill(null);
    // Positions are seat numbers. With a dead button they can point at an empty seat.
    this.button = -1;
    this.sbPos = -1;
    this.bbPos = -1;
    this.hand = null;
    this.handCount = 0;
  }

  // Fixed-limit: small bet (the big blind) preflop and on the flop, big bet (twice that) after.
  betSizeFor(street) {
    if (this.structure !== 'fl') return this.bigBlind;
    return street === 'turn' || street === 'river' ? this.bigBlind * 2 : this.bigBlind;
  }

  // ---------- seating ----------
  // A player who sits down after the game has started waits for the big blind
  // (Robert's Rules, Rules for Using Blinds 4), unless they choose to post one.
  sit(seatIndex, player) {
    if (seatIndex < 0 || seatIndex >= this.maxSeats) throw new Error('bad seat');
    if (this.seats[seatIndex]) throw new Error('seat taken');
    if (this.findSeat(player.id) !== -1) throw new Error('already seated');
    this.seats[seatIndex] = {
      id: player.id,
      name: player.name,
      stack: player.stack,
      isBot: !!player.isBot,
      botType: player.botType || null,
      sittingOut: false,
      leaving: false,
      waitBB: player.waitBB !== undefined ? !!player.waitBB : this.handCount > 0,
      postBB: false,
      outSince: null,
    };
    return seatIndex;
  }

  firstEmptySeat() {
    return this.seats.findIndex((s) => s === null);
  }

  findSeat(playerId) {
    return this.seats.findIndex((s) => s && s.id === playerId);
  }

  // Sitting out: the blinds pass you by, so coming back means waiting for the big blind again.
  sitOut(playerId) {
    const s = this.seats[this.findSeat(playerId)];
    if (!s || s.sittingOut) return;
    s.sittingOut = true;
    s.outSince = this.handCount;
  }

  sitIn(playerId) {
    const s = this.seats[this.findSeat(playerId)];
    if (!s || !s.sittingOut) return;
    s.sittingOut = false;
    if (s.outSince !== null && this.handCount > s.outSince) s.waitBB = true;
    s.outSince = null;
  }

  // A waiting player may post a big blind to be dealt in on the next hand instead.
  setPostBB(playerId, on) {
    const s = this.seats[this.findSeat(playerId)];
    if (!s) throw new Error('not seated');
    if (!s.waitBB) throw new Error('you are already in the game');
    s.postBB = !!on;
  }

  // Leaving during a hand folds the player now and frees the seat when the hand ends.
  leave(playerId) {
    const seat = this.findSeat(playerId);
    if (seat === -1) return;
    if (this.hand && this.hand.players.has(seat) && !this.isHandOver()) {
      this.seats[seat].leaving = true;
      const hp = this.hand.players.get(seat);
      if (!hp.folded) this._fold(seat, 'left the table');
      return;
    }
    this.seats[seat] = null;
  }

  // ---------- hand lifecycle ----------
  isHandOver() {
    return !this.hand || this.hand.street === 'done';
  }

  // Seats that could take part in a hand (including those waiting for the big blind).
  eligibleSeats() {
    const out = [];
    for (let i = 0; i < this.maxSeats; i++) {
      const s = this.seats[i];
      if (s && s.stack > 0 && !s.sittingOut && !s.leaving) out.push(i);
    }
    return out;
  }

  canStartHand() {
    return this.isHandOver() && this.eligibleSeats().length >= 2;
  }

  // Next seat clockwise after `from` that satisfies `pred`.
  _nextSeat(from, pred) {
    for (let k = 1; k <= this.maxSeats; k++) {
      const i = (((from + k) % this.maxSeats) + this.maxSeats) % this.maxSeats;
      if (pred(i)) return i;
    }
    return -1;
  }

  // Works out who is dealt in and where the button and blinds go.
  // Dead button (TDA 34, 36-B; Robert's Rules, Button and Blind Use 2(b)): the big blind
  // moves to the next player due for it, the small blind goes where the big blind was,
  // and the button goes where the small blind was, even if that seat is now empty.
  _placeButtonAndBlinds() {
    const candidates = this.eligibleSeats();
    const isCand = new Set(candidates);
    const active = candidates.filter((i) => !this.seats[i].waitBB);

    // A new game (or not enough players who are in already): everyone is dealt in
    // and the button simply moves to the next player.
    if (this.bbPos < 0 || active.length < 2) {
      for (const i of candidates) this._enter(i);
      return this._freshPositions(candidates);
    }

    const bb = this._nextSeat(this.bbPos, (i) => isCand.has(i));
    const dealt = new Set(active);
    dealt.add(bb);
    if (dealt.size === 2) {
      // Heads-up (TDA 36-C): the small blind is the button. Moving the big blind to the
      // next player due for it means nobody takes the big blind twice in a row.
      const other = [...dealt].find((i) => i !== bb);
      this._enter(bb);
      return { dealt, button: other, sb: other, bb, sbPos: other };
    }
    const sbPos = this.bbPos;
    const button = this.sbPos;
    if (sbPos === bb || button === bb) {
      // Players came and went so much that the positions no longer make sense: start afresh.
      for (const i of candidates) this._enter(i);
      return this._freshPositions(candidates);
    }
    this._enter(bb);
    // Players who chose to post a big blind join now, unless they sit on the button
    // or in the small blind, where a new player can't come in.
    const posters = [];
    for (const i of candidates) {
      const s = this.seats[i];
      if (s.waitBB && s.postBB && i !== button && i !== sbPos) {
        this._enter(i);
        dealt.add(i);
        posters.push(i);
      }
    }
    const sb = dealt.has(sbPos) ? sbPos : -1; // -1: a dead small blind, nobody posts it
    return { dealt, button, sb, bb, sbPos, posters };
  }

  _freshPositions(candidates) {
    const set = new Set(candidates);
    const dealt = new Set(candidates);
    const button = this._nextSeat(this.button < 0 ? this.maxSeats - 1 : this.button, (i) => set.has(i));
    if (dealt.size === 2) {
      const bb = this._nextSeat(button, (i) => set.has(i));
      return { dealt, button, sb: button, bb, sbPos: button };
    }
    const sb = this._nextSeat(button, (i) => set.has(i));
    const bb = this._nextSeat(sb, (i) => set.has(i));
    return { dealt, button, sb, bb, sbPos: sb };
  }

  _enter(i) {
    this.seats[i].waitBB = false;
    this.seats[i].postBB = false;
  }

  startHand() {
    if (!this.canStartHand()) throw new Error('cannot start hand');
    // Free seats of players who left during the last hand.
    this.seats = this.seats.map((s) => (s && s.leaving ? null : s));
    const { dealt, button, sb, bb, sbPos, posters = [] } = this._placeButtonAndBlinds();
    this.button = button;
    this.sbPos = sbPos;
    this.bbPos = bb;
    this.handCount += 1;

    const players = new Map();
    for (let i = 0; i < this.maxSeats; i++) {
      if (dealt.has(i)) {
        players.set(i, { holeCards: [], streetBet: 0, total: 0, folded: false, allIn: false, actedLevel: null });
      }
    }
    const deck = this.deckFactory ? this.deckFactory() : shuffle(fullDeck(), this.rng);
    this.hand = {
      id: this.handCount,
      structure: this.structure,
      deck,
      board: [],
      players,
      street: 'preflop',
      currentBet: 0,
      minRaise: this.bigBlind,
      fullLevel: 0, // the last full bet or raise this street
      raises: 0, // full bets and raises this street (fixed-limit cap)
      capped: false,
      lastAggressor: -1,
      finalAggressor: -1,
      blindShortfall: 0, // pot-limit: missing or short blinds still count preflop (TDA 56-B)
      pending: new Set(),
      toAct: -1,
      log: [],
      result: null,
      shown: new Set(),
      sbSeat: sb,
      bbSeat: bb,
    };
    const h = this.hand;
    const inHand = (i) => players.has(i);

    if (sb >= 0) h.blindShortfall += this.smallBlind - this._post(sb, this.smallBlind, 'small blind');
    else {
      h.blindShortfall += this.smallBlind;
      h.log.push({ action: 'dead small blind' });
    }
    h.blindShortfall += this.bigBlind - this._post(bb, this.bigBlind, 'big blind');
    for (const i of posters) this._post(i, this.bigBlind, 'posts big blind');
    // A short all-in big blind still makes everyone else call the full amount.
    h.currentBet = this.bigBlind;
    h.fullLevel = this.bigBlind;
    h.minRaise = this.betSizeFor('preflop');
    h.raises = 1; // the big blind counts as the bet

    // Deal two cards each, starting left of the button.
    for (let round = 0; round < 2; round++) {
      let seat = button;
      for (let n = 0; n < players.size; n++) {
        seat = this._nextSeat(seat, inHand);
        players.get(seat).holeCards.push(h.deck.pop());
      }
    }

    for (const [i, p] of players) if (!p.allIn) h.pending.add(i);
    // Preflop action starts left of the big blind (in heads-up that's the button/SB).
    h.toAct = this._nextPending(bb);
    this._afterAction();
    return h;
  }

  _post(seat, amount, label) {
    const s = this.seats[seat];
    const p = this.hand.players.get(seat);
    const paid = Math.min(amount, s.stack);
    s.stack -= paid;
    p.streetBet += paid;
    p.total += paid;
    if (s.stack === 0) p.allIn = true;
    this.hand.log.push({ seat, street: 'preflop', action: label + (p.allIn ? ' (all-in)' : ''), amount: paid });
    return paid;
  }

  _nextPending(from) {
    return this._nextSeat(from, (i) => this.hand.pending.has(i));
  }

  // ---------- actions ----------
  // How far the bet must have moved since a player last acted for them to raise again.
  // No-limit and pot-limit: a full raise, counting several short all-ins together (TDA 49-A).
  // Fixed-limit: half a bet (TDA 49-B; Robert's Rules, Betting and Raising 7).
  _reopenThreshold() {
    const h = this.hand;
    return this.structure === 'fl' ? Math.ceil(this.betSizeFor(h.street) / 2) : h.minRaise;
  }

  potTotal() {
    if (!this.hand) return 0;
    let t = 0;
    for (const p of this.hand.players.values()) t += p.total;
    return t;
  }

  // Pot size for pot-limit sizing: the real pot after the flop, and preflop as if the
  // blinds were posted in full (TDA 56-B, 56-C).
  potForLimit() {
    const h = this.hand;
    return this.potTotal() + (h.street === 'preflop' ? h.blindShortfall : 0);
  }

  legalActions(seat) {
    const h = this.hand;
    if (!h || h.street === 'done' || h.toAct !== seat) return null;
    const s = this.seats[seat];
    const p = h.players.get(seat);
    const owed = h.currentBet - p.streetBet;
    const toCall = Math.min(owed, s.stack);
    const allInTo = p.streetBet + s.stack;
    // A player may raise if the action is open to them (they haven't acted, or the bet has
    // moved by enough since they did), they have chips beyond the call, the limit cap
    // isn't reached and someone could still answer the raise.
    const reopened = p.actedLevel === null || h.currentBet - p.actedLevel >= this._reopenThreshold();
    const canRaise = reopened && !h.capped && allInTo > h.currentBet && this._othersCanRespond(seat);
    let minTo = null;
    let maxTo = null;
    if (canRaise) {
      if (this.structure === 'fl') {
        // Fixed size: one bet above the last full bet or raise ("completing" a short all-in).
        minTo = maxTo = Math.min(h.fullLevel + this.betSizeFor(h.street), allInTo);
      } else {
        minTo = Math.min(h.currentBet + h.minRaise, allInTo);
        maxTo = allInTo;
        if (this.structure === 'pl') {
          // Pot-limit: call first, then raise by the size of the pot.
          const potLimitTo = h.currentBet + this.potForLimit() + owed;
          maxTo = Math.max(minTo, Math.min(allInTo, potLimitTo));
        }
      }
    }
    return {
      canFold: toCall > 0,
      canCheck: toCall === 0,
      toCall,
      canRaise,
      minRaiseTo: minTo,
      maxRaiseTo: maxTo,
      allInTo,
      isBet: h.currentBet === 0,
      structure: this.structure,
      raisesLeft: this.structure === 'fl' && !this._headsUpRaising() ? Math.max(0, this.raiseCap - h.raises) : null,
    };
  }

  // Raising is pointless if every other live player is already all-in.
  _othersCanRespond(seat) {
    for (const [i, p] of this.hand.players) if (i !== seat && !p.folded && !p.allIn) return true;
    return false;
  }

  // Robert's Rules, Betting and Raising 5: no raise cap once the action is heads-up
  // (two players who aren't all-in), as long as it got there before the cap was reached.
  _headsUpRaising() {
    let n = 0;
    for (const p of this.hand.players.values()) if (!p.folded && !p.allIn) n++;
    return n <= 2;
  }

  act(playerId, action) {
    const seat = this.findSeat(playerId);
    const h = this.hand;
    if (seat === -1 || !h || h.street === 'done') throw new Error('no hand in progress');
    if (h.toAct !== seat) throw new Error('not your turn');
    const legal = this.legalActions(seat);
    const s = this.seats[seat];
    const p = h.players.get(seat);
    const type = action && action.type;

    if (type === 'fold') {
      // Folding when you could check is allowed and binding.
      this._fold(seat, 'fold'); // _fold moves the action on
      return h;
    }
    if (type === 'check') {
      if (!legal.canCheck) throw new Error('cannot check, there is a bet');
      h.log.push({ seat, street: h.street, action: 'check' });
      p.actedLevel = h.currentBet;
      h.pending.delete(seat);
      return this._advance(seat);
    }
    if (type === 'call') {
      if (legal.toCall === 0) throw new Error('nothing to call');
      this._putIn(seat, legal.toCall);
      h.log.push({ seat, street: h.street, action: s.stack === 0 ? 'call (all-in)' : 'call', amount: legal.toCall });
      p.actedLevel = h.currentBet;
      h.pending.delete(seat);
      return this._advance(seat);
    }
    if (type === 'raise' || type === 'bet' || type === 'allin') {
      if (!legal.canRaise) {
        // "All-in" when raising isn't open just means call for whatever is left.
        if (type === 'allin' && legal.toCall > 0) return this.act(playerId, { type: 'call' });
        throw new Error(h.capped ? 'betting is capped this round' : 'raising is not allowed here');
      }
      let to;
      if (type === 'allin' || this.structure === 'fl') to = legal.maxRaiseTo;
      else to = Math.floor(Number(action.amount));
      if (!Number.isFinite(to)) throw new Error('raise amount required');
      if (to > legal.maxRaiseTo) to = legal.maxRaiseTo;
      const isAllIn = to === legal.allInTo;
      if (to < legal.minRaiseTo && !isAllIn) throw new Error(`minimum raise is to ${legal.minRaiseTo}`);
      if (to <= h.currentBet) return this.act(playerId, { type: 'call' }); // all-in for less is a call
      const wasBet = h.currentBet === 0;
      const increment = to - h.currentBet;
      this._putIn(seat, to - p.streetBet);
      h.pending.delete(seat);

      // Is it a full bet or raise? TDA 45-A for the size, 49 for counting short all-ins together.
      let full;
      if (this.structure === 'fl') {
        full = (to - h.fullLevel) * 2 >= this.betSizeFor(h.street);
      } else {
        full = to - h.fullLevel >= h.minRaise;
        if (increment >= h.minRaise) h.minRaise = increment;
      }
      if (full) {
        h.fullLevel = to;
        h.raises += 1;
        if (this.structure === 'fl' && h.raises >= this.raiseCap && !this._headsUpRaising()) h.capped = true;
      }
      h.currentBet = to;
      h.lastAggressor = seat;
      p.actedLevel = h.currentBet;
      // Everyone still able to act who hasn't matched the new bet must respond. Whether they
      // may raise again is decided by how far the bet moved since they last acted.
      for (const [i, q] of h.players) if (i !== seat && !q.folded && !q.allIn && q.streetBet < h.currentBet) h.pending.add(i);
      const label = (wasBet ? 'bet' : 'raise to') + (isAllIn ? ' (all-in)' : '') + (h.capped ? ' (capped)' : '');
      h.log.push({ seat, street: h.street, action: label, amount: to });
      return this._advance(seat);
    }
    throw new Error('unknown action');
  }

  _putIn(seat, amount) {
    const s = this.seats[seat];
    const p = this.hand.players.get(seat);
    const paid = Math.min(amount, s.stack);
    s.stack -= paid;
    p.streetBet += paid;
    p.total += paid;
    if (s.stack === 0) p.allIn = true;
  }

  _fold(seat, label) {
    const h = this.hand;
    h.players.get(seat).folded = true;
    h.pending.delete(seat);
    h.log.push({ seat, street: h.street, action: label });
    if (h.toAct === seat) this._advance(seat);
    else this._afterAction();
  }

  _live() {
    return [...this.hand.players].filter(([, p]) => !p.folded);
  }

  _advance(fromSeat) {
    const h = this.hand;
    if (h.street === 'done') return h;
    if (this._live().length === 1) return this._finish();
    if (h.pending.size > 0) {
      h.toAct = this._nextPending(fromSeat);
      return h;
    }
    return this._endStreet();
  }

  // Called after blinds or out-of-turn folds to settle the state.
  _afterAction() {
    const h = this.hand;
    if (h.street === 'done') return;
    if (this._live().length === 1) return this._finish();
    if (h.pending.size === 0) return this._endStreet();
    if (!h.pending.has(h.toAct)) h.toAct = this._nextPending(h.toAct);
  }

  _endStreet() {
    const h = this.hand;
    const canAct = this._live().filter(([, p]) => !p.allIn);
    const lastBettingRound = h.street === 'river' || canAct.length <= 1;
    if (lastBettingRound) h.finalAggressor = h.street === 'river' ? h.lastAggressor : -1;
    for (const p of h.players.values()) {
      p.streetBet = 0;
      p.actedLevel = null;
    }
    h.currentBet = 0;
    h.fullLevel = 0;
    h.raises = 0;
    h.capped = false;
    h.lastAggressor = -1;
    // With at most one player able to bet, deal the rest of the board without betting.
    if (lastBettingRound) {
      while (h.board.length < 5) this._dealStreetCards();
      return this._finish();
    }
    this._dealStreetCards();
    h.minRaise = this.betSizeFor(h.street);
    for (const [i] of canAct) h.pending.add(i);
    // After the flop, the first live player left of the button acts first.
    h.toAct = this._nextPending(this.button);
    return h;
  }

  _dealStreetCards() {
    const h = this.hand;
    h.deck.pop(); // burn
    if (h.board.length === 0) h.board.push(h.deck.pop(), h.deck.pop(), h.deck.pop());
    else h.board.push(h.deck.pop());
    h.street = STREETS[Math.min(STREETS.indexOf(h.street) + 1, 3)];
  }

  // ---------- payout ----------
  // Main pot and side pots. Each pot lists the live players who can win it.
  pots() {
    const h = this.hand;
    const all = [...h.players];
    const live = all.filter(([, p]) => !p.folded);
    const caps = [...new Set(live.map(([, p]) => p.total))].sort((a, b) => a - b);
    const maxTotal = Math.max(...all.map(([, p]) => p.total));
    if (caps[caps.length - 1] < maxTotal) caps.push(maxTotal);
    const pots = [];
    let prev = 0;
    for (const cap of caps) {
      let amount = 0;
      for (const [, p] of all) amount += Math.max(0, Math.min(p.total, cap) - prev);
      let eligible = live.filter(([, p]) => p.total >= cap).map(([i]) => i);
      if (eligible.length === 0) {
        // Folded chips above every live player's total; they go to the biggest live stake.
        const top = Math.max(...live.map(([, p]) => p.total));
        eligible = live.filter(([, p]) => p.total === top).map(([i]) => i);
      }
      if (amount > 0) {
        const last = pots[pots.length - 1];
        if (last && last.eligible.join() === eligible.join()) last.amount += amount;
        else pots.push({ amount, eligible });
      }
      prev = cap;
    }
    return pots;
  }

  // The part of the biggest bet that nobody matched goes straight back to its owner.
  _returnUncalled() {
    const h = this.hand;
    const totals = [...h.players].map(([i, p]) => [i, p.total]).sort((a, b) => b[1] - a[1]);
    if (totals.length < 2) return;
    const [[top, topTotal], [, second]] = totals;
    const extra = topTotal - second;
    if (extra <= 0) return;
    h.players.get(top).total -= extra;
    this.seats[top].stack += extra;
    h.log.push({ seat: top, action: 'uncalled bet returned', amount: extra });
  }

  // Seats in clockwise order starting with `first`.
  _clockwiseFrom(first, seats) {
    const set = new Set(seats);
    const out = [];
    for (let k = 0; k < this.maxSeats; k++) {
      const i = (((first + k) % this.maxSeats) + this.maxSeats) % this.maxSeats;
      if (set.has(i)) out.push(i);
    }
    return out;
  }

  _finish() {
    const h = this.hand;
    this._returnUncalled();
    const live = this._live();
    const awards = new Map();
    const add = (seat, amt) => awards.set(seat, (awards.get(seat) || 0) + amt);
    const showdown = live.length > 1;
    const scores = {};
    if (showdown) {
      for (const [i, p] of live) scores[i] = evaluate([...p.holeCards, ...h.board]);
    }
    const pots = this.pots();
    const potResults = [];
    for (const pot of pots) {
      let winners;
      if (!showdown || pot.eligible.length === 1) {
        winners = showdown ? pot.eligible : [live[0][0]];
      } else {
        const best = Math.max(...pot.eligible.map((i) => scores[i].score));
        winners = pot.eligible.filter((i) => scores[i].score === best);
      }
      const share = Math.floor(pot.amount / winners.length);
      let odd = pot.amount - share * winners.length;
      // TDA 21: odd chips go to the first winner left of the button.
      const ordered = winners.slice().sort((a, b) => ((a - this.button - 1 + this.maxSeats) % this.maxSeats) - ((b - this.button - 1 + this.maxSeats) % this.maxSeats));
      for (const w of ordered) {
        add(w, share + (odd > 0 ? 1 : 0));
        if (odd > 0) odd--;
      }
      potResults.push({ amount: pot.amount, eligible: pot.eligible, winners });
    }
    for (const [seat, amt] of awards) this.seats[seat].stack += amt;

    // Who shows and who mucks.
    const showOrder = [];
    const mucked = [];
    if (showdown) {
      const liveSeats = live.map(([i]) => i);
      const anyAllIn = live.some(([, p]) => p.allIn);
      if (anyAllIn) {
        // TDA 17: with a player all-in and the betting over, every hand is tabled.
        for (const i of this._clockwiseFrom(this.button + 1, liveSeats)) {
          showOrder.push(i);
          h.shown.add(i);
        }
      } else {
        // TDA 18-A: the last aggressor on the river shows first, otherwise the first player
        // left of the button. Others show in turn only if they can beat or tie a shown hand
        // for a pot they're in, and muck otherwise (as online rooms do automatically).
        const first = liveSeats.includes(h.finalAggressor) ? h.finalAggressor : this._nextSeat(this.button, (i) => liveSeats.includes(i));
        const bestShown = pots.map(() => -1);
        for (const i of this._clockwiseFrom(first, liveSeats)) {
          let show = false;
          pots.forEach((pot, k) => {
            if (!pot.eligible.includes(i)) return;
            if (scores[i].score >= bestShown[k]) {
              show = true;
              bestShown[k] = scores[i].score;
            }
          });
          if (show) {
            showOrder.push(i);
            h.shown.add(i);
          } else mucked.push(i);
        }
      }
    }
    h.street = 'done';
    h.toAct = -1;
    h.pending.clear();
    h.result = {
      showdown,
      pots: potResults,
      awards: Object.fromEntries(awards),
      showOrder,
      mucked,
      hands: Object.fromEntries(showOrder.map((i) => [i, { name: scores[i].name, best: scores[i].best }])),
    };
    h.log.push({ action: 'hand over' });
    return h;
  }

  // After a hand, anyone who was dealt in may show their cards.
  showCards(playerId) {
    const seat = this.findSeat(playerId);
    const h = this.hand;
    if (seat === -1 || !h || h.street !== 'done' || !h.players.has(seat)) throw new Error('nothing to show');
    if (h.shown.has(seat)) return;
    h.shown.add(seat);
    h.log.push({ seat, action: 'shows ' + h.players.get(seat).holeCards.join(' ') });
  }

  // ---------- views ----------
  ownHand(seat) {
    const h = this.hand;
    const hp = seat >= 0 && h ? h.players.get(seat) : null;
    if (!hp || hp.holeCards.length < 2) return null;
    return describeHand(hp.holeCards, h.board);
  }

  // State as seen by one player: only their own hole cards, plus hands that were shown.
  view(viewerId) {
    const h = this.hand;
    const viewerSeat = this.findSeat(viewerId);
    const seats = this.seats.map((s, i) => {
      if (!s) return null;
      const hp = h && h.players.get(i);
      let cards = null;
      if (hp) {
        const reveal = i === viewerSeat || (h.street === 'done' && h.shown.has(i));
        cards = reveal ? hp.holeCards : hp.holeCards.map(() => '??');
      }
      return {
        seat: i,
        id: s.id,
        name: s.name,
        stack: s.stack,
        isBot: s.isBot,
        botType: s.botType,
        sittingOut: s.sittingOut,
        waitBB: !!s.waitBB,
        postBB: !!s.postBB,
        inHand: !!hp,
        folded: hp ? hp.folded : false,
        allIn: hp ? hp.allIn : false,
        streetBet: hp ? hp.streetBet : 0,
        cards,
      };
    });
    return {
      smallBlind: this.smallBlind,
      bigBlind: this.bigBlind,
      structure: this.structure,
      structureName: STRUCTURE_NAMES[this.structure],
      raiseCap: this.structure === 'fl' ? this.raiseCap : null,
      button: this.button,
      seats,
      mySeat: viewerSeat,
      hand: h
        ? {
            id: h.id,
            street: h.street,
            board: h.board,
            pot: this.potTotal(),
            currentBet: h.currentBet,
            toAct: h.toAct,
            sbSeat: h.sbSeat,
            bbSeat: h.bbSeat,
            betSize: this.betSizeFor(h.street === 'done' ? 'river' : h.street),
            raises: h.raises,
            capped: h.capped,
            log: h.log.slice(-14),
            result: h.result,
          }
        : null,
      legal: viewerSeat >= 0 ? this.legalActions(viewerSeat) : null,
      // The viewer's own best hand, for the hand-strength guide. Never anyone else's.
      myHand: this.ownHand(viewerSeat),
    };
  }
}

module.exports = { Table, STRUCTURES, STRUCTURE_NAMES, DEFAULT_RAISE_CAP };
