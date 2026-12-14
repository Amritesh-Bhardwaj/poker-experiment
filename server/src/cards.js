'use strict';
// Cards are strings like "As", "Td", "9h". Rank chars: 23456789TJQKA, suits: shdc.
const RANKS = '23456789TJQKA';
const SUITS = 'shdc';

function rankValue(card) {
  return RANKS.indexOf(card[0]) + 2; // 2..14
}

function fullDeck() {
  const deck = [];
  for (const r of RANKS) for (const s of SUITS) deck.push(r + s);
  return deck;
}

// Fisher-Yates using crypto randomness so seeds can't be guessed from Math.random.
function shuffle(deck, rng = cryptoRandom) {
  const d = deck.slice();
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}

const crypto = require('crypto');
function cryptoRandom() {
  return crypto.randomInt(0, 2 ** 32) / 2 ** 32;
}

module.exports = { RANKS, SUITS, rankValue, fullDeck, shuffle, cryptoRandom };
