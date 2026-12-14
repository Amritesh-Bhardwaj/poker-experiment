'use strict';
// A room = one table plus the people watching it. Handles timers, bots, rebuys and
// persistence. Sockets live in index.js; this file only calls `onChange` when state moves.
const crypto = require('crypto');
const { Table } = require('./table');
const equityBot = require('./bots/equity');
const llmBot = require('./bots/llm');
const db = require('./db');

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 6 }, () => CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)]).join('');
const newId = (prefix) => prefix + '_' + crypto.randomBytes(6).toString('hex');
const newToken = () => crypto.randomBytes(24).toString('base64url');

const DEFAULT_SETTINGS = { startingStack: 1000, smallBlind: 5, bigBlind: 10, actionSeconds: 30, maxSeats: 9 };
const BOT_NAMES = { equity: ['Odds Oracle', 'Calculator Cat', 'Monte', 'Equity Ed'], llm: ['gpt-oss', 'LLM Larry'] };

function cleanSettings(input = {}) {
  const n = (v, lo, hi, d) => (Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Math.floor(Number(v)))) : d);
  const bigBlind = n(input.bigBlind, 2, 1000, DEFAULT_SETTINGS.bigBlind);
  return {
    startingStack: n(input.startingStack, bigBlind * 10, 1_000_000, Math.max(DEFAULT_SETTINGS.startingStack, bigBlind * 10)),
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
  constructor(code, settings, { onChange = () => {}, botDelayMs = [700, 1500], nextHandDelayMs = 4000 } = {}) {
    this.code = code;
    this.settings = cleanSettings(settings);
    this.table = new Table({ smallBlind: this.settings.smallBlind, bigBlind: this.settings.bigBlind, maxSeats: this.settings.maxSeats });
    this.members = new Map(); // playerId -> member
    this.hostId = null;
    this.running = false;
    this.onChange = onChange;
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
      for (const m of this.members.values()) if (m.token === token) { m.name = cleanName(name || m.name); return m; }
    }
    const m = { id: newId('p'), name: cleanName(name), token: newToken(), connected: 0, bank: null, isBot: false, missed: 0 };
    this.members.set(m.id, m);
    if (!this.hostId) this.hostId = m.id;
    db.savePlayer(this.code, m.id, m.token, m.name, this.settings.startingStack);
    return m;
  }

  // Restores a member from the database after a restart (chips kept, seat not).
  restore(row, token) {
    const m = { id: row.player_id, name: row.name, token, connected: 0, bank: row.chips, isBot: false, missed: 0 };
    this.members.set(m.id, m);
    if (!this.hostId) this.hostId = m.id;
    return m;
  }

  setConnected(playerId, delta) {
    const m = this.members.get(playerId);
    if (m) m.connected = Math.max(0, m.connected + delta);
    this.changed();
  }

  isHost(playerId) { return playerId === this.hostId; }

  sit(playerId, seat) {
    this.touch();
    const m = this.members.get(playerId);
    if (!m) throw new Error('not in room');
    if (this.table.findSeat(playerId) !== -1) throw new Error('already seated');
    const idx = Number.isInteger(seat) ? seat : this.table.firstEmptySeat();
    if (idx < 0) throw new Error('table is full');
    const stack = m.bank != null && m.bank > 0 ? m.bank : this.settings.startingStack;
    this.table.sit(idx, { id: m.id, name: m.name, stack, isBot: m.isBot, botType: m.botType });
    m.bank = null;
    m.missed = 0;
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
    this.changed();
  }

  rebuy(playerId) {
    const seat = this.table.findSeat(playerId);
    if (seat === -1) throw new Error('not seated');
    const s = this.table.seats[seat];
    const inHand = this.table.hand && !this.table.isHandOver() && this.table.hand.players.has(seat);
    if (inHand || s.stack > 0) throw new Error('you can rebuy once you are out of chips');
    s.stack = this.settings.startingStack;
    this.changed();
    this.schedule();
  }

  start(byId) {
    if (!this.isHost(byId)) throw new Error('only the host can start');
    this.running = true;
    this.changed();
    this.schedule();
  }

  pause(byId) {
    if (!this.isHost(byId)) throw new Error('only the host can pause');
    this.running = false; // the current hand finishes, no new hand is dealt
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
    const summary = {
      result: h.result,
      players: [...h.players].map(([seat, p]) => ({ seat, name: this.table.seats[seat] && this.table.seats[seat].name, total: p.total, folded: p.folded })),
      log: h.log,
    };
    db.saveHand(this.code, h.id, h.board, summary);
    for (const s of this.table.seats) if (s && !s.isBot) db.updateChips(this.code, s.id, s.stack);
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
    if (this.running && t.canStartHand()) {
      const delay = t.hand ? this.nextHandDelayMs : 500;
      this.timer = setTimeout(() => {
        if (key !== this.turnKey || !this.running || !t.canStartHand()) return;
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
      if (m.missed >= 2) s.sittingOut = true;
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
      persistence: db.enabled(),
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

module.exports = { Room, newCode, newToken, cleanSettings, cleanName, DEFAULT_SETTINGS };
