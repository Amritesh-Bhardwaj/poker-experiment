'use strict';
// The hand-strength guide: a player's own best hand right now, from their hole cards and the
// board. Only ever computed for the player who is looking (see Table.view), so nobody learns
// anything about another player's cards from it.
const { rankValue } = require('./cards');
const { evaluate, CATEGORY_NAMES } = require('./evaluator');

const RANK_WORD = { 14: 'Ace', 13: 'King', 12: 'Queen', 11: 'Jack', 10: 'Ten', 9: 'Nine', 8: 'Eight', 7: 'Seven', 6: 'Six', 5: 'Five', 4: 'Four', 3: 'Three', 2: 'Two' };
const plural = (v) => (v === 6 ? 'Sixes' : RANK_WORD[v] + 's');

function groupsOf(cards) {
  const counts = new Map();
  for (const c of cards) {
    const v = rankValue(c);
    counts.set(v, (counts.get(v) || []).concat(c));
  }
  return [...counts.entries()].sort((a, b) => b[1].length - a[1].length || b[0] - a[0]);
}

function straightHigh(best) {
  const vals = best.map(rankValue).sort((a, b) => b - a);
  return vals[0] === 14 && vals[1] === 5 ? 5 : vals[0];
}

// { category, name, detail, best, made }
//   category: 0 (High Card) .. 8 (Straight Flush), name: the category's name,
//   detail: a plain description ("Pair of Aces"), best: the five cards (or fewer before the flop),
//   made: the cards that make the hand, for highlighting.
function describeHand(hole, board) {
  if (!hole || hole.length < 2 || hole.some((c) => c === '??')) return null;
  const all = [...hole, ...board];
  if (all.length < 5) {
    const g = groupsOf(all);
    if (g[0][1].length === 2) return { category: 1, name: 'Pair', detail: `Pair of ${plural(g[0][0])}`, best: all, made: g[0][1] };
    return { category: 0, name: 'High Card', detail: `${RANK_WORD[g[0][0]]} high`, best: all, made: [g[0][1][0]] };
  }
  const r = evaluate(all);
  const g = groupsOf(r.best);
  const top = g[0][0];
  let detail;
  let made = r.best;
  switch (r.category) {
    case 0: detail = `${RANK_WORD[top]} high`; made = [g[0][1][0]]; break;
    case 1: detail = `Pair of ${plural(top)}`; made = g[0][1]; break;
    case 2: detail = `Two Pair, ${plural(top)} and ${plural(g[1][0])}`; made = [...g[0][1], ...g[1][1]]; break;
    case 3: detail = `Three ${plural(top)}`; made = g[0][1]; break;
    case 4: detail = `Straight, ${RANK_WORD[straightHigh(r.best)]} high`; break;
    case 5: detail = `Flush, ${RANK_WORD[Math.max(...r.best.map(rankValue))]} high`; break;
    case 6: detail = `Full House, ${plural(top)} full of ${plural(g[1][0])}`; break;
    case 7: detail = `Four ${plural(top)}`; made = g[0][1]; break;
    case 8: detail = straightHigh(r.best) === 14 ? 'Royal Flush' : `Straight Flush, ${RANK_WORD[straightHigh(r.best)]} high`; break;
  }
  return { category: r.category, name: CATEGORY_NAMES[r.category], detail, best: r.best, made };
}

module.exports = { describeHand };
