'use strict';
// A room = one table plus the people watching it. Handles timers, bots and rebuys.
// Sockets live in host.js; this file calls `onChange` when state moves and `onSave`
// when something worth keeping across a restart changed (members, seats, chips).
const crypto = require('crypto');
const { Table, STRUCTURES } = require('./table');
const equityBot = require('./bots/equity');
const llmBot = require('./bots/llm');

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 6 }, () => CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)]).join('');
const newId = (prefix) => prefix + '_' + crypto.randomBytes(6).toString('hex');
const newToken = () => crypto.randomBytes(24).toString('base64url');
// Only a hash of each player's rejoin token is kept in storage.
const hashToken = (token) => crypto.createHash('sha256').update(String(token)).digest('hex');

// Buy-ins are measured in big blinds. Robert's Rules (The Buy-In 1) asks for at least ten
// maximum bets in limit games, which is 20 big blinds; no-limit tables here allow 10.
const DEFAULT_SETTINGS = { structure: 'nl', startingStack: 1000, minBuyIn: 400, maxBuyIn: 1000, smallBlind: 5, bigBlind: 10, actionSeconds: 30, maxSeats: 9 };
const BUY_IN_FLOOR_BB = { nl: 10, pl: 10, fl: 20 };
const DEFAULT_MIN_BUY_IN_BB = { nl: 40, pl: 40, fl: 20 };
const MAX_CHIPS = 1_000_000;
const BOT_NAMES = { equity: ['Odds Oracle', 'Calculator Cat', 'Monte', 'Equity Ed'], llm: ['gpt-oss', 'LLM Larry'] };

function cleanSettings(input = {}) {
  const num = (v) => v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v));
  const n = (v, lo, hi, d) => (num(v) ? Math.min(hi, Math.max(lo, Math.floor(Number(v)))) : d);
  const structure = STRUCTURES.includes(input.structure) ? input.structure : DEFAULT_SETTINGS.structure;
  const bigBlind = n(input.bigBlind, 2, 1000, DEFAULT_SETTINGS.bigBlind);
  const floor = BUY_IN_FLOOR_BB[structure] * bigBlind;
  // Older tables only had a starting stack: it becomes the maximum buy-in if it's bigger.
  const defaultMax = Math.max(100 * bigBlind, num(input.startingStack) ? Number(input.startingStack) : 0);
  const maxBuyIn = n(input.maxBuyIn, floor, MAX_CHIPS, Math.min(MAX_CHIPS, defaultMax));
  const minBuyIn = n(input.minBuyIn, floor, maxBuyIn, Math.min(maxBuyIn, DEFAULT_MIN_BUY_IN_BB[structure] * bigBlind));
  return {
    structure,
    startingStack: n(input.startingStack, minBuyIn, maxBuyIn, maxBuyIn),
    minBuyIn,
    maxBuyIn,
    bigBlind,
    smallBlind: Math.max(1, Math.floor(bigBlind / 2)),
    actionSeconds: n(input.actionSeconds, 10, 120, DEFAULT_SETTINGS.actionSeconds),
    maxSeats: n(input.maxSeats, 2, 9, DEFAULT_SETTINGS.maxSeats),
  };
}

function cleanName(name) {
  const s = String(name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 20);
  return s || 'Player';
}

class Room {
  constructor(code, settings, { onChange = () => {}, onSave = () => {}, botDelayMs = [700, 1500], nextHandDelayMs = 4000 } = {}) {
    this.code = code;
    this.settings = cleanSettings(settings);
    this.table = new Table({
      smallBlind: this.settings.smallBlind,
      bigBlind: this.settings.bigBlind,
      maxSeats: this.settings.maxSeats,
      structure: this.settings.structure,
    });
    this.members = new Map(); // playerId -> member
    this.hostId = null;
    this.running = false;
    this.onChange = onChange;
    this.onSave = onSave;
    this.botDelayMs = botDelayMs;
    this.nextHandDelayMs = nextHandDelayMs;
    this.timer = null;
    this.turnKey = 0;
    this.deadline = null;
    this.chat = [];
    this.lastActivity = Date.now();
    this.lastEquity = {}; // seat -> equity the bot saw, shown after the hand for curiosity
  }

  touch() { this.lastActivity = Date.now(); }

  // ---------- membership ----------
  join(name, token) {
    this.touch();
    if (token) {
      const m = this.findByToken(token);
      if (m) {
        if (name) m.name = cleanName(name);
        return { member: m, token };
      }
    }
    const fresh = newToken();
    const m = { id: newId('p'), name: cleanName(name), tokenHash: hashToken(fresh), connected: 0, bank: null, isBot: false, missed: 0 };
    this.members.set(m.id, m);
    if (!this.hostId) this.hostId = m.id;
    this.onSave(this);
    return { member: m, token: fresh };
  }

  findByToken(token) {
    if (!token) return null;
    const h = hashToken(token);
    for (const m of this.members.values()) if (!m.isBot && m.tokenHash === h) return m;
    return null;
  }

  humansConnected() {
    for (const m of this.members.values()) if (!m.isBot && m.connected > 0) return true;
    return false;
  }

  setConnected(playerId, delta) {
    const m = this.members.get(playerId);
    if (m) m.connected = Math.max(0, m.connected + delta);
    this.changed();
    // Someone came back to an idle table: deal again if the host left it running.
    if (delta > 0 && this.table.isHandOver() && !this.timer) this.schedule();
  }

  // ---------- saving and restoring ----------
  // What survives a restart: settings, people, chips. A hand in progress is not kept;
  // seats come back with the stacks they had after the last finished hand.
  snapshot() {
    const between = this.table.isHandOver();
    if (between || !this.savedSeats) {
      this.savedSeats = this.table.seats.map((s) =>
        s && !s.leaving
          ? { id: s.id, name: s.name, stack: s.stack, isBot: !!s.isBot, botType: s.botType || null, sittingOut: !!s.sittingOut, waitBB: !!s.waitBB }
          : null,
      );
    }
    return {
      v: 1,
      code: this.code,
      settings: this.settings,
      hostId: this.hostId,
      running: this.running,
      chat: this.chat.slice(-20),
      button: this.table.button,
      sbPos: this.table.sbPos,
      bbPos: this.table.bbPos,
      handCount: this.table.handCount,
      members: [...this.members.values()].map((m) => ({ id: m.id, name: m.name, tokenHash: m.tokenHash || null, isBot: m.isBot, botType: m.botType || null, bank: m.bank })),
      seats: this.savedSeats,
    };
  }

  static fromSnapshot(snap, options) {
    const r = new Room(snap.code, snap.settings, options);
    r.hostId = snap.hostId;
    r.running = !!snap.running;
    r.chat = Array.isArray(snap.chat) ? snap.chat : [];
    for (const m of snap.members || []) {
      r.members.set(m.id, { id: m.id, name: m.name, tokenHash: m.tokenHash, isBot: !!m.isBot, botType: m.botType || undefined, bank: m.bank, connected: m.isBot ? 1 : 0, missed: 0 });
    }
    (snap.seats || []).forEach((s, i) => {
      if (s && r.members.has(s.id) && i < r.table.seats.length) {
        r.table.sit(i, { id: s.id, name: s.name, stack: s.stack, isBot: s.isBot, botType: s.botType || undefined, waitBB: !!s.waitBB });
        r.table.seats[i].sittingOut = !!s.sittingOut;
      }
    });
    if (Number.isInteger(snap.button)) r.table.button = snap.button;
    if (Number.isInteger(snap.sbPos)) r.table.sbPos = snap.sbPos;
    if (Number.isInteger(snap.bbPos)) r.table.bbPos = snap.bbPos;
    if (Number.isInteger(snap.handCount)) r.table.handCount = snap.handCount;
    r.savedSeats = snap.seats || null;
    return r;
  }

  isHost(playerId) { return playerId === this.hostId; }

  // A buy-in between the table's minimum and maximum (play money, so it's free).
  clampBuyIn(amount) {
    const { minBuyIn, maxBuyIn, startingStack } = this.settings;
    const n = Number.isFinite(Number(amount)) && amount !== null && amount !== '' ? Math.floor(Number(amount)) : startingStack;
    return Math.min(maxBuyIn, Math.max(minBuyIn, n));
  }

  sit(playerId, seat, buyIn) {
    this.touch();
    const m = this.members.get(playerId);
    if (!m) throw new Error('not in room');
    if (this.table.findSeat(playerId) !== -1) throw new Error('already seated');
    const idx = Number.isInteger(seat) ? seat : this.table.firstEmptySeat();
    if (idx < 0) throw new Error('table is full');
    // Coming back to the same table, you bring back the chips you left with, so nobody can
    // win big, leave and return with a small stack. Below the minimum you buy in again.
    const stack = m.bank != null && m.bank >= this.settings.minBuyIn ? m.bank : m.isBot ? this.settings.startingStack : this.clampBuyIn(buyIn);
    this.table.sit(idx, { id: m.id, name: m.name, stack, isBot: m.isBot, botType: m.botType });
    m.bank = null;
    m.missed = 0;
    this.onSave(this);
    this.changed();
    this.schedule();
  }

  standUp(playerId) {
    this.touch();
    const seat = this.table.findSeat(playerId);
    if (seat === -1) return;
    const m = this.members.get(playerId);
    const inHand = this.table.hand && !this.table.isHandOver() && this.table.hand.players.has(seat);
    if (!inHand && m) m.bank = this.table.seats[seat].stack;
    this.table.leave(playerId);
    this.onSave(this);
    this.changed();
    this.schedule();
  }

  addBot(byId, type = 'equity') {
    if (!this.isHost(byId)) throw new Error('only the host can add AI players');
    if (type !== 'equity' && type !== 'llm') throw new Error('unknown AI type');
    const names = BOT_NAMES[type];
    const taken = new Set([...this.members.values()].map((m) => m.name));
    const name = names.find((n) => !taken.has(n)) || `${names[0]} ${this.members.size}`;
    const m = { id: newId('bot'), name, token: null, connected: 1, bank: null, isBot: true, botType: type, missed: 0 };
    this.members.set(m.id, m);
    try { this.sit(m.id); } catch (e) { this.members.delete(m.id); throw e; }
  }

  removeBot(byId, seat) {
    if (!this.isHost(byId)) throw new Error('only the host can remove AI players');
    const s = this.table.seats[seat];
    if (!s || !s.isBot) throw new Error('no AI in that seat');
    this.standUp(s.id);
    this.members.delete(s.id);
    this.onSave(this);
    this.changed();
  }

  // Table stakes: chips can only be added between hands (Robert's Rules, The Buy-In 2),
  // up to the table's maximum buy-in. A busted player buys in again at least the minimum.
  addChips(playerId, amount) {
    const seat = this.table.findSeat(playerId);
    if (seat === -1) throw new Error('not seated');
    const s = this.table.seats[seat];
    const inHand = this.table.hand && !this.table.isHandOver() && this.table.hand.players.has(seat);
    if (inHand) throw new Error('you can add chips between hands');
    const { maxBuyIn } = this.settings;
    if (s.stack >= maxBuyIn) throw new Error(`you already have the maximum buy-in (${maxBuyIn})`);
    if (s.stack === 0) {
      s.stack = this.clampBuyIn(amount);
    } else {
      const want = Number.isFinite(Number(amount)) && amount !== null && amount !== '' ? Math.floor(Number(amount)) : maxBuyIn - s.stack;
      if (want <= 0) throw new Error('add a positive number of chips');
      s.stack = Math.min(maxBuyIn, s.stack + want);
    }
    this.onSave(this);
    this.changed();
    this.schedule();
  }

  rebuy(playerId, amount) {
    const seat = this.table.findSeat(playerId);
    if (seat === -1) throw new Error('not seated');
    if (this.table.seats[seat].stack > 0) throw new Error('you can rebuy once you are out of chips');
    this.addChips(playerId, amount);
  }

  sitOutSelf(playerId) {
    this.table.sitOut(playerId);
    this.onSave(this);
    this.changed();
  }

  sitBack(playerId) {
    this.table.sitIn(playerId);
    const m = this.members.get(playerId);
    if (m) m.missed = 0;
    this.onSave(this);
    this.changed();
    this.schedule();
  }

  setPostBB(playerId, on) {
    this.table.setPostBB(playerId, on);
    this.changed();
    this.schedule();
  }

  showCards(playerId) {
    this.table.showCards(playerId);
    this.changed();
  }

  start(byId) {
    if (!this.isHost(byId)) throw new Error('only the host can start');
    this.running = true;
    this.onSave(this);
    this.changed();
    this.schedule();
  }

  pause(byId) {
    if (!this.isHost(byId)) throw new Error('only the host can pause');
    this.running = false; // the current hand finishes, no new hand is dealt
    this.onSave(this);
    this.changed();
  }

  say(playerId, text) {
    const m = this.members.get(playerId);
    const t = String(text || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 200);
    if (!m || !t) return;
    this.chat.push({ name: m.name, text: t, at: Date.now() });
    if (this.chat.length > 40) this.chat.shift();
    this.changed();
  }

  // ---------- play ----------
  act(playerId, action) {
    this.touch();
    const m = this.members.get(playerId);
    if (m) m.missed = 0;
    this.table.act(playerId, action);
    this.afterAction();
  }

  afterAction() {
    if (this.table.isHandOver() && this.table.hand && !this.table.hand.persisted) this.handDone();
    this.changed();
    this.schedule();
  }

  handDone() {
    const h = this.table.hand;
    h.persisted = true;
    // Players who left mid-hand take their remaining chips back to the rail.
    this.table.seats.forEach((s, i) => {
      if (s && s.leaving) {
        const m = this.members.get(s.id);
        if (m) m.bank = s.stack;
        this.table.seats[i] = null;
      }
    });
    // Bots rebuy automatically so the game can keep going.
    for (const s of this.table.seats) if (s && s.isBot && s.stack === 0) s.stack = this.settings.startingStack;
    this.onSave(this);
  }

  clearTimer() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.deadline = null;
  }

  // Decide what happens next: a bot move, a human's clock, or the next deal.
  schedule() {
    this.clearTimer();
    const key = ++this.turnKey;
    const t = this.table;
    if (!t.isHandOver()) {
      const seat = t.hand.toAct;
      const s = t.seats[seat];
      if (!s) return;
      if (s.isBot) {
        const [lo, hi] = this.botDelayMs;
        this.timer = setTimeout(() => this.botMove(key, seat), lo + Math.random() * (hi - lo));
      } else {
        const m = this.members.get(s.id);
        const seconds = m && m.connected === 0 ? Math.min(10, this.settings.actionSeconds) : this.settings.actionSeconds;
        this.deadline = Date.now() + seconds * 1000;
        this.timer = setTimeout(() => this.timeout(key, seat), seconds * 1000);
      }
      return;
    }
    // Nobody human is watching: stop dealing so an empty table costs nothing.
    if (this.running && t.canStartHand() && this.humansConnected()) {
      const delay = t.hand ? this.nextHandDelayMs : 500;
      this.timer = setTimeout(() => {
        if (key !== this.turnKey || !this.running || !t.canStartHand() || !this.humansConnected()) return;
        this.lastEquity = {};
        t.startHand();
        this.afterAction();
      }, delay);
    }
  }

  timeout(key, seat) {
    if (key !== this.turnKey) return;
    const t = this.table;
    const s = t.seats[seat];
    if (!s || t.isHandOver() || t.hand.toAct !== seat) return;
    const legal = t.legalActions(seat);
    t.act(s.id, legal.canCheck ? { type: 'check' } : { type: 'fold' });
    const m = this.members.get(s.id);
    if (m) {
      m.missed += 1;
      // Two timeouts in a row: sit them out so the table doesn't crawl.
      if (m.missed >= 2) t.sitOut(s.id);
    }
    this.afterAction();
  }

  spotFor(seat) {
    const t = this.table;
    const h = t.hand;
    const p = h.players.get(seat);
    const legal = t.legalActions(seat);
    const live = [...h.players.values()].filter((q) => !q.folded).length;
    const name = (i) => (t.seats[i] ? t.seats[i].name : 'seat ' + i);
    return {
      hole: p.holeCards,
      board: h.board,
      opponents: live - 1,
      pot: t.potTotal(),
      toCall: legal.toCall,
      currentBet: h.currentBet,
      stack: t.seats[seat].stack,
      legal,
      bigBlind: t.bigBlind,
      structure: t.structure,
      street: h.street,
      position: seat === t.button ? 'button' : seat === h.sbSeat ? 'small blind' : seat === h.bbSeat ? 'big blind' : 'not in the blinds',
      history: h.log.filter((e) => e.seat !== undefined).map((e) => `${name(e.seat)} ${e.action}${e.amount ? ' ' + e.amount : ''}`).join(', '),
    };
  }

  async botMove(key, seat) {
    if (key !== this.turnKey) return;
    const t = this.table;
    const s = t.seats[seat];
    if (!s || t.isHandOver() || t.hand.toAct !== seat) return;
    const handId = t.hand.id;
    const spot = this.spotFor(seat);
    let decision;
    try {
      decision = s.botType === 'llm' ? await llmBot.decide(spot) : equityBot.decide(spot);
    } catch (e) {
      decision = equityBot.decide(spot);
    }
    // The world may have moved while an LLM was thinking.
    if (key !== this.turnKey || t.isHandOver() || t.hand.id !== handId || t.hand.toAct !== seat) return;
    if (decision.equity !== undefined) this.lastEquity[seat] = Math.round(decision.equity * 100);
    try {
      t.act(s.id, decision);
    } catch {
      const legal = t.legalActions(seat);
      t.act(s.id, legal.canCheck ? { type: 'check' } : { type: 'fold' });
    }
    this.afterAction();
  }

  // ---------- output ----------
  meta() {
    return {
      code: this.code,
      hostId: this.hostId,
      running: this.running,
      settings: this.settings,
      deadline: this.deadline,
      llmAvailable: llmBot.available(),
      llmStats: { decisions: llmBot.stats.llmDecisions, fallbacks: llmBot.stats.fallbacks, lastFallback: llmBot.stats.lastError },
      persistence: true,
      members: [...this.members.values()].map((m) => ({ id: m.id, name: m.name, connected: m.connected > 0, isBot: m.isBot, seat: this.table.findSeat(m.id), bank: m.bank })),
      chat: this.chat.slice(-20),
    };
  }

  viewFor(playerId) {
    const m = this.members.get(playerId);
    return { ...this.table.view(playerId), room: this.meta(), you: m ? { id: m.id, name: m.name, isHost: this.isHost(m.id) } : null };
  }

  changed() { this.onChange(this); }

  destroy() {
    this.clearTimer();
    this.turnKey++;
  }
}

module.exports = { Room, newCode, newToken, hashToken, cleanSettings, cleanName, DEFAULT_SETTINGS };
