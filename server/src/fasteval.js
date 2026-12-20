'use strict';
// Fast 5-to-7-card hand scorer for Monte Carlo loops.
//
// It returns exactly the same number as evaluator.score() (same category and tie-break
// encoding), but works on small integers and rank bitmasks instead of trying all 21
// five-card combinations, so it is roughly 20-40x faster. That speed is what lets the AI
// player think inside the Cloudflare Workers free plan's CPU budget.
//
// Card ids: id = rankIndex * 4 + suitIndex, rankIndex 0..12 for 2..A, suit 0..3 for s h d c.
const RANKS = '23456789TJQKA';
const SUITS = 'shdc';

const CARD_ID = Object.create(null);
for (let r = 0; r < 13; r++) for (let s = 0; s < 4; s++) CARD_ID[RANKS[r] + SUITS[s]] = r * 4 + s;

function cardId(card) {
  const id = CARD_ID[card];
  if (id === undefined) throw new Error('bad card: ' + card);
  return id;
}

const toIds = (cards) => cards.map(cardId);

const B = 16; // tie-break digit base, matching evaluator.encode
const CAT = B ** 5;

// Top `n` rank values (2..14) from a rank bitmask (bit r set for rank value r), packed as
// tie-break digits starting at digit position `pos` (4 = most significant).
function packTop(mask, n, pos) {
  let out = 0;
  for (let r = 14; r >= 2 && n > 0; r--) {
    if (mask & (1 << r)) {
      out += r * B ** pos;
      pos--;
      n--;
    }
  }
  return out;
}

function straightHigh(mask) {
  if (mask & (1 << 14)) mask |= 1 << 1; // the ace also plays low (wheel)
  for (let high = 14; high >= 5; high--) {
    if (((mask >> (high - 4)) & 31) === 31) return high;
  }
  return 0;
}

// Scratch buffers reused between calls (the scorer is synchronous, so this is safe).
const cnt = new Int8Array(15);
const suitMask = new Int32Array(4);
const suitCnt = new Int8Array(4);

// ids: array of card ids; n: how many of them to use (5..7).
function scoreIds(ids, n = ids.length) {
  cnt.fill(0);
  suitMask.fill(0);
  suitCnt.fill(0);
  let all = 0;
  for (let i = 0; i < n; i++) {
    const id = ids[i];
    const r = (id >> 2) + 2;
    const s = id & 3;
    cnt[r]++;
    suitMask[s] |= 1 << r;
    suitCnt[s]++;
    all |= 1 << r;
  }

  let flushSuit = -1;
  for (let s = 0; s < 4; s++) if (suitCnt[s] >= 5) flushSuit = s;
  if (flushSuit >= 0) {
    const sh = straightHigh(suitMask[flushSuit]);
    if (sh) return 8 * CAT + sh * B ** 4;
  }

  let quad = 0;
  let trip1 = 0;
  let trip2 = 0;
  let pair1 = 0;
  let pair2 = 0;
  for (let r = 14; r >= 2; r--) {
    const c = cnt[r];
    if (c === 4) quad = r;
    else if (c === 3) {
      if (!trip1) trip1 = r;
      else if (!trip2) trip2 = r;
    } else if (c === 2) {
      if (!pair1) pair1 = r;
      else if (!pair2) pair2 = r;
    }
  }

  if (quad) return 7 * CAT + quad * B ** 4 + packTop(all & ~(1 << quad), 1, 3);
  if (trip1 && (trip2 || pair1)) return 6 * CAT + trip1 * B ** 4 + Math.max(trip2, pair1) * B ** 3;
  if (flushSuit >= 0) return 5 * CAT + packTop(suitMask[flushSuit], 5, 4);
  const sh = straightHigh(all);
  if (sh) return 4 * CAT + sh * B ** 4;
  if (trip1) return 3 * CAT + trip1 * B ** 4 + packTop(all & ~(1 << trip1), 2, 3);
  if (pair2) return 2 * CAT + pair1 * B ** 4 + pair2 * B ** 3 + packTop(all & ~(1 << pair1) & ~(1 << pair2), 1, 2);
  if (pair1) return 1 * CAT + pair1 * B ** 4 + packTop(all & ~(1 << pair1), 3, 3);
  return packTop(all, 5, 4);
}

// Same interface as evaluator.score(): an array of card strings.
function score(cards) {
  return scoreIds(toIds(cards));
}

module.exports = { score, scoreIds, cardId, toIds, CARD_ID };
