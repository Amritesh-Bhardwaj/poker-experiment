'use strict';
// No-limit Texas Hold'em table engine. Pure game logic: no timers, no sockets.
// The room layer drives it (timers, bots, broadcasting).
const { fullDeck, shuffle, cryptoRandom } = require('./cards');
const { evaluate } = require('./evaluator');

const STREETS = ['preflop', 'flop', 'turn', 'river'];

class Table {
  constructor({ smallBlind = 5, bigBlind = 10, maxSeats = 9, rng = cryptoRandom, deckFactory = null } = {}) {
    if (bigBlind < smallBlind) throw new Error('big blind must be >= small blind');
    this.smallBlind = smallBlind;
    this.bigBlind = bigBlind;
    this.maxSeats = maxSeats;
    this.rng = rng;
    this.deckFactory = deckFactory; // tests only: returns a deck whose last element is dealt first
    this.seats = new Array(maxSeats).fill(null);
    this.button = -1;
    this.hand = null;
    this.handCount = 0;
  }

  // ---------- seating ----------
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
    };
    return seatIndex;
  }

  firstEmptySeat() {
    return this.seats.findIndex((s) => s === null);
  }

  findSeat(playerId) {
    return this.seats.findIndex((s) => s && s.id === playerId);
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
      const i = (from + k) % this.maxSeats;
      if (pred(i)) return i;
    }
    return -1;
  }

  startHand() {
    if (!this.canStartHand()) throw new Error('cannot start hand');
    // Free seats of players who left during the last hand.
    this.seats = this.seats.map((s) => (s && s.leaving ? null : s));
    const eligible = new Set(this.eligibleSeats());
    this.button = this._nextSeat(this.button < 0 ? this.maxSeats - 1 : this.button, (i) => eligible.has(i));
    this.handCount += 1;

    const players = new Map();
    for (const i of eligible) {
      players.set(i, { holeCards: [], streetBet: 0, total: 0, folded: false, allIn: false });
    }
    const deck = this.deckFactory ? this.deckFactory() : shuffle(fullDeck(), this.rng);
    this.hand = {
      id: this.handCount,
      deck,
      board: [],
      players,
      street: 'preflop',
      currentBet: 0,
      minRaise: this.bigBlind,
      pending: new Set(),
      raiseLocked: new Set(),
      toAct: -1,
      log: [],
      result: null,
    };
    const h = this.hand;
    const inHand = (i) => players.has(i);

    let sb, bb;
    if (players.size === 2) {
      sb = this.button;
      bb = this._nextSeat(sb, inHand);
    } else {
      sb = this._nextSeat(this.button, inHand);
      bb = this._nextSeat(sb, inHand);
    }
    h.sbSeat = sb;
    h.bbSeat = bb;
    this._post(sb, this.smallBlind, 'small blind');
    this._post(bb, this.bigBlind, 'big blind');
    h.currentBet = this.bigBlind;
    h.minRaise = this.bigBlind;

    // Deal two cards each, starting left of the button.
    for (let round = 0; round < 2; round++) {
      let seat = this.button;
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
    this.hand.log.push({ seat, action: label, amount: paid });
  }

  _nextPending(from) {
    return this._nextSeat(from, (i) => this.hand.pending.has(i));
  }

  // ---------- actions ----------
  legalActions(seat) {
    const h = this.hand;
    if (!h || h.street === 'done' || h.toAct !== seat) return null;
    const s = this.seats[seat];
    const p = h.players.get(seat);
    const toCall = Math.min(h.currentBet - p.streetBet, s.stack);
    const maxTo = p.streetBet + s.stack;
    const minTo = Math.min(h.currentBet + h.minRaise, maxTo);
    // A player may raise only if they have chips beyond the call and the action is open to them.
    const canRaise = !h.raiseLocked.has(seat) && maxTo > h.currentBet && this._othersCanRespond(seat);
    return {
      canFold: toCall > 0,
      canCheck: toCall === 0,
      toCall,
      canRaise,
      minRaiseTo: canRaise ? minTo : null,
      maxRaiseTo: canRaise ? maxTo : null,
      isBet: h.currentBet === 0,
    };
  }

  // Raising is pointless if every other live player is already all-in.
  _othersCanRespond(seat) {
    for (const [i, p] of this.hand.players) if (i !== seat && !p.folded && !p.allIn) return true;
    return false;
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
      // Folding when you could check is allowed but silly; treat it as a fold anyway.
      this._fold(seat, 'fold'); // _fold moves the action on
      return h;
    }
    if (type === 'check') {
      if (!legal.canCheck) throw new Error('cannot check, there is a bet');
      h.log.push({ seat, action: 'check' });
      h.pending.delete(seat);
      return this._advance(seat);
    }
    if (type === 'call') {
      if (legal.toCall === 0) throw new Error('nothing to call');
      this._putIn(seat, legal.toCall);
      h.log.push({ seat, action: s.stack === 0 ? 'call (all-in)' : 'call', amount: legal.toCall });
      h.pending.delete(seat);
      return this._advance(seat);
    }
    if (type === 'raise' || type === 'bet' || type === 'allin') {
      if (!legal.canRaise) {
        // "all-in" when raising isn't open just means call for whatever is left.
        if (type === 'allin' && legal.toCall > 0) return this.act(playerId, { type: 'call' });
        throw new Error('raising is not allowed here');
      }
      let to = type === 'allin' ? legal.maxRaiseTo : Math.floor(Number(action.amount));
      if (!Number.isFinite(to)) throw new Error('raise amount required');
      if (to > legal.maxRaiseTo) to = legal.maxRaiseTo;
      const isAllIn = to === legal.maxRaiseTo;
      if (to < legal.minRaiseTo && !isAllIn) throw new Error(`minimum raise is to ${legal.minRaiseTo}`);
      if (to <= h.currentBet) {
        // All-in for less than the current bet is a call.
        return this.act(playerId, { type: 'call' });
      }
      const increment = to - h.currentBet;
      const wasBet = h.currentBet === 0;
      this._putIn(seat, to - p.streetBet);
      h.pending.delete(seat);
      if (increment >= h.minRaise) {
        // Full raise: reopens action for everyone.
        h.minRaise = increment;
        h.currentBet = to;
        h.raiseLocked.clear();
        for (const [i, q] of h.players) if (i !== seat && !q.folded && !q.allIn) h.pending.add(i);
      } else {
        // Incomplete all-in raise: others must respond, but those who already acted can't re-raise.
        h.currentBet = to;
        for (const [i, q] of h.players) {
          if (i === seat || q.folded || q.allIn || q.streetBet >= h.currentBet) continue;
          if (!h.pending.has(i)) h.raiseLocked.add(i);
          h.pending.add(i);
        }
      }
      h.log.push({ seat, action: (wasBet ? 'bet' : 'raise to') + (isAllIn ? ' (all-in)' : ''), amount: to });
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
    h.raiseLocked.delete(seat);
    h.log.push({ seat, action: label });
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
    for (const p of h.players.values()) p.streetBet = 0;
    h.currentBet = 0;
    h.minRaise = this.bigBlind;
    h.raiseLocked.clear();
    const canAct = this._live().filter(([, p]) => !p.allIn);
    // With at most one player able to bet, deal the rest of the board without betting.
    if (canAct.length <= 1 || h.street === 'river') {
      while (h.board.length < 5) this._dealStreetCards();
      return this._finish();
    }
    this._dealStreetCards();
    for (const [i] of canAct) h.pending.add(i);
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
        // Only possible for chips above every live player's total; return them to the top live stack.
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

  potTotal() {
    if (!this.hand) return 0;
    let t = 0;
    for (const p of this.hand.players.values()) t += p.total;
    return t;
  }

  _finish() {
    const h = this.hand;
    const live = this._live();
    const awards = new Map();
    const add = (seat, amt) => awards.set(seat, (awards.get(seat) || 0) + amt);
    const showdown = live.length > 1;
    const hands = {};
    if (showdown) {
      for (const [i, p] of live) hands[i] = evaluate([...p.holeCards, ...h.board]);
    }
    const potResults = [];
    for (const pot of this.pots()) {
      let winners;
      if (!showdown || pot.eligible.length === 1) {
        winners = showdown ? pot.eligible : [live[0][0]];
      } else {
        const best = Math.max(...pot.eligible.map((i) => hands[i].score));
        winners = pot.eligible.filter((i) => hands[i].score === best);
      }
      const share = Math.floor(pot.amount / winners.length);
      let odd = pot.amount - share * winners.length;
      // Odd chips go to winners closest to the left of the button.
      const ordered = winners.slice().sort((a, b) => ((a - this.button - 1 + this.maxSeats) % this.maxSeats) - ((b - this.button - 1 + this.maxSeats) % this.maxSeats));
      for (const w of ordered) {
        add(w, share + (odd > 0 ? 1 : 0));
        if (odd > 0) odd--;
      }
      potResults.push({ amount: pot.amount, eligible: pot.eligible, winners });
    }
    for (const [seat, amt] of awards) this.seats[seat].stack += amt;
    h.street = 'done';
    h.toAct = -1;
    h.pending.clear();
    h.result = {
      showdown,
      pots: potResults,
      awards: Object.fromEntries(awards),
      hands: Object.fromEntries(Object.entries(hands).map(([i, r]) => [i, { name: r.name, best: r.best }])),
    };
    h.log.push({ action: 'hand over' });
    return h;
  }

  // ---------- views ----------
  // State as seen by one player: only their own hole cards, plus live hands at showdown.
  view(viewerId) {
    const h = this.hand;
    const viewerSeat = this.findSeat(viewerId);
    const seats = this.seats.map((s, i) => {
      if (!s) return null;
      const hp = h && h.players.get(i);
      let cards = null;
      if (hp) {
        const reveal = i === viewerSeat || (h.street === 'done' && h.result && h.result.showdown && !hp.folded);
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
            log: h.log.slice(-12),
            result: h.result,
          }
        : null,
      legal: viewerSeat >= 0 ? this.legalActions(viewerSeat) : null,
    };
  }
}

module.exports = { Table };
