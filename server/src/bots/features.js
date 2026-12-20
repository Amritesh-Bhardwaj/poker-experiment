'use strict';
// Small, fast facts about a hand that the AI players use: its preflop class ("AKs", "76o",
// "QQ"), what it has made with the board, and whether it has a flush or straight draw.
const { scoreIds, toIds } = require('../fasteval');
const { PREFLOP_PCT } = require('./preflop-table');

const RANKS = '23456789TJQKA';
const rv = (c) => RANKS.indexOf(c[0]) + 2;
const CAT = 16 ** 5;

function handClass(hole) {
  let [a, b] = hole;
  if (rv(b) > rv(a)) [a, b] = [b, a];
  if (a[0] === b[0]) return a[0] + b[0];
  return a[0] + b[0] + (a[1] === b[1] ? 's' : 'o');
}

// Share of all starting hands at least this strong: 0.0045 for AA, 1 for 72o.
function preflopPct(hole) {
  return PREFLOP_PCT[handClass(hole)];
}

// Category of the board on its own (0 high card, 1 pair, 2 two pair, 3 trips, 7 quads...).
// Only counts pairs and sets, which is all a 3- or 4-card board can make.
function boardCategory(board) {
  if (board.length >= 5) return Math.floor(scoreIds(toIds(board), 5) / CAT);
  const counts = {};
  for (const c of board) counts[c[0]] = (counts[c[0]] || 0) + 1;
  const v = Object.values(counts).sort((x, y) => y - x);
  if (v[0] === 4) return 7;
  if (v[0] === 3) return 3;
  if (v[0] === 2 && v[1] === 2) return 2;
  if (v[0] === 2) return 1;
  return 0;
}

// What the hole cards add to the board. Returns
//   cat:       best category with hole + board (0..8)
//   improves:  true if the hole cards play (the hand beats the board alone)
//   topPair:   a pair at least as high as the board's top card, or better, using the hole cards
//   overpair:  a pocket pair above every board card
//   flushDraw: four to a flush using at least one hole card (not yet made)
//   straightDraw: 'open' (8 outs) or 'gut' (4 outs) or null (not yet made)
function analyze(hole, board) {
  const cards = hole.concat(board);
  const total = cards.length >= 5 ? scoreIds(toIds(cards), cards.length) : 0;
  const cat = cards.length >= 5 ? Math.floor(total / CAT) : hole[0][0] === hole[1][0] ? 1 : 0;
  const bCat = board.length ? boardCategory(board) : 0;
  const boardTop = board.length ? Math.max(...board.map(rv)) : 0;
  const h1 = rv(hole[0]);
  const h2 = rv(hole[1]);
  const pocket = h1 === h2;
  const boardRanks = new Set(board.map(rv));
  const pairsBoard = boardRanks.has(h1) || boardRanks.has(h2);
  const improves = cat > bCat || (cat === bCat && cat <= 1 && (pocket || pairsBoard));
  let topPair = false;
  if (improves) {
    if (cat >= 3 && cat > bCat) topPair = true;
    else if (cat === 2 && bCat === 0) topPair = true;
    else if (cat >= 1) topPair = (pocket && h1 >= boardTop) || h1 === boardTop || h2 === boardTop;
  }
  const overpair = pocket && h1 > boardTop;

  let flushDraw = false;
  if (board.length >= 3 && board.length < 5 && cat < 5) {
    for (const s of 'shdc') {
      const n = cards.filter((c) => c[1] === s).length;
      if (n === 4 && (hole[0][1] === s || hole[1][1] === s)) flushDraw = true;
    }
  }
  let straightDraw = null;
  if (board.length >= 3 && board.length < 5 && cat < 4) {
    let mask = 0;
    for (const c of cards) mask |= 1 << rv(c);
    if (mask & (1 << 14)) mask |= 2;
    const holeMask = (1 << h1) | (1 << h2) | (h1 === 14 || h2 === 14 ? 2 : 0);
    let outs = 0;
    for (let r = 1; r <= 14; r++) {
      if (mask & (1 << r)) continue;
      const m = mask | (1 << r);
      for (let hi = 14; hi >= 5; hi--) {
        const win = 31 << (hi - 4);
        // A straight that the new card completes and that uses a hole card.
        if ((m & win) === win && (holeMask & win)) { outs++; break; }
      }
    }
    if (outs >= 2) straightDraw = 'open';
    else if (outs === 1) straightDraw = 'gut';
  }
  return { cat, improves, topPair, overpair, flushDraw, straightDraw, boardCat: bCat };
}

// ---------- fast "how well does this hand hit the board" ----------

function boardInfo(boardIds, len) {
  const cnt = new Int8Array(15);
  const suit = new Int8Array(4);
  let mask = 0;
  let top = 0;
  for (let i = 0; i < len; i++) {
    const r = (boardIds[i] >> 2) + 2;
    cnt[r]++;
    suit[boardIds[i] & 3]++;
    mask |= 1 << r;
    if (r > top) top = r;
  }
  return { cnt, suit, mask, top, len };
}

function makesStraight(mask, holeMask) {
  if (mask & (1 << 14)) mask |= 2;
  if (holeMask & (1 << 14)) holeMask |= 2;
  for (let hi = 14; hi >= 5; hi--) {
    const w = 31 << (hi - 4);
    if ((mask & w) === w && holeMask & w) return true;
  }
  return false;
}

// 3 strong (top pair or better, made straight or flush), 2 medium (any pair using a hole
// card, flush draw, open-ended draw), 1 weak (gutshot or two overcards), 0 nothing.
function connect(a, b, bi) {
  const r1 = (a >> 2) + 2;
  const r2 = (b >> 2) + 2;
  const s1 = a & 3;
  const s2 = b & 3;
  const { cnt, suit, top, len } = bi;
  if (r1 === r2 && cnt[r1] >= 1) return 3; // set
  if (cnt[r1] >= 2 || cnt[r2] >= 2) return 3; // trips
  if (r1 !== r2 && cnt[r1] >= 1 && cnt[r2] >= 1) return 3; // two pair with both cards
  const fs1 = suit[s1] + 1 + (s2 === s1 ? 1 : 0);
  const fs2 = suit[s2] + 1 + (s2 === s1 ? 1 : 0);
  if (fs1 >= 5 || fs2 >= 5) return 3; // flush
  const holeMask = (1 << r1) | (1 << r2);
  const all = bi.mask | holeMask;
  if (makesStraight(all, holeMask)) return 3;
  if (r1 === r2 && r1 > top) return 3; // overpair
  if ((r1 === top || r2 === top) && cnt[top] === 1) return 3; // top pair
  let level = 0;
  if (cnt[r1] >= 1 || cnt[r2] >= 1 || r1 === r2) level = 2;
  if (len < 5) {
    if (fs1 === 4 || fs2 === 4) level = 2;
    let outs = 0;
    for (let r = 2; r <= 14 && outs < 2; r++) {
      if (all & (1 << r)) continue;
      if (makesStraight(all | (1 << r), holeMask)) outs++;
    }
    if (outs >= 2) level = 2;
    else if (outs === 1 && level < 1) level = 1;
  }
  if (level === 0 && Math.min(r1, r2) > top) level = 1;
  return level;
}

module.exports = { handClass, preflopPct, analyze, boardCategory, rv, connect, boardInfo };
