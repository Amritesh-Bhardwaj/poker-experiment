'use strict';
// Hand evaluator: best 5 of up to 7 cards.
// Returns { score, category, name, best } where a higher score always wins and equal
// scores are true ties (split). Kickers are fully counted.
const { rankValue } = require('./cards');

const CATEGORY_NAMES = [
  'High Card', 'Pair', 'Two Pair', 'Three of a Kind', 'Straight',
  'Flush', 'Full House', 'Four of a Kind', 'Straight Flush',
];

// Encode category plus up to five tie-break ranks (each 2..14) into one integer.
function encode(category, tiebreaks) {
  let score = category;
  for (let i = 0; i < 5; i++) score = score * 16 + (tiebreaks[i] || 0);
  return score;
}

// Highest card of a straight in a set of distinct rank values, or 0. Handles the wheel (A-5).
function straightHigh(ranksDesc) {
  const set = new Set(ranksDesc);
  if (set.has(14)) set.add(1);
  for (let high = 14; high >= 5; high--) {
    let ok = true;
    for (let k = 0; k < 5; k++) if (!set.has(high - k)) { ok = false; break; }
    if (ok) return high;
  }
  return 0;
}

function evaluate5(cards) {
  const ranks = cards.map(rankValue).sort((a, b) => b - a);
  const flush = cards.every((c) => c[1] === cards[0][1]);
  const distinct = [...new Set(ranks)];
  const sHigh = distinct.length === 5 ? straightHigh(distinct) : 0;

  // Group ranks by count, ordered by count desc then rank desc.
  const counts = new Map();
  for (const r of ranks) counts.set(r, (counts.get(r) || 0) + 1);
  const groups = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  const ordered = groups.map((g) => g[0]);
  const shape = groups.map((g) => g[1]).join('');

  if (flush && sHigh) return encode(8, [sHigh]);
  if (shape === '41') return encode(7, ordered);
  if (shape === '32') return encode(6, ordered);
  if (flush) return encode(5, ranks);
  if (sHigh) return encode(4, [sHigh]);
  if (shape === '311') return encode(3, ordered);
  if (shape === '221') return encode(2, ordered);
  if (shape === '2111') return encode(1, ordered);
  return encode(0, ranks);
}

function categoryOf(score) {
  return Math.floor(score / 16 ** 5);
}

// All 5-card combinations of the input (5..7 cards).
function combos5(cards) {
  const out = [];
  const n = cards.length;
  for (let a = 0; a < n; a++)
    for (let b = a + 1; b < n; b++)
      for (let c = b + 1; c < n; c++)
        for (let d = c + 1; d < n; d++)
          for (let e = d + 1; e < n; e++) out.push([cards[a], cards[b], cards[c], cards[d], cards[e]]);
  return out;
}

function evaluate(cards) {
  if (cards.length < 5 || cards.length > 7) throw new Error('evaluate needs 5 to 7 cards');
  const seen = new Set(cards);
  if (seen.size !== cards.length) throw new Error('duplicate cards: ' + cards.join(' '));
  let bestScore = -1;
  let best = null;
  for (const combo of combos5(cards)) {
    const s = evaluate5(combo);
    if (s > bestScore) { bestScore = s; best = combo; }
  }
  const category = categoryOf(bestScore);
  return { score: bestScore, category, name: CATEGORY_NAMES[category], best };
}

// Fast score only, for Monte Carlo loops.
function score(cards) {
  let bestScore = -1;
  for (const combo of combos5(cards)) {
    const s = evaluate5(combo);
    if (s > bestScore) bestScore = s;
  }
  return bestScore;
}

module.exports = { evaluate, evaluate5, score, categoryOf, CATEGORY_NAMES };
