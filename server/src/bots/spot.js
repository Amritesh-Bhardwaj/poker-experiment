'use strict';
// Builds what an AI seat sees when it is its turn: its cards, the board, the bet it faces,
// the legal moves, and who did what earlier in the hand. The room and the bot-vs-bot
// benchmark both use this, so the benchmark measures exactly what the live game plays.
// stats (optional): a TableStats with what has been seen of each player in earlier hands.
function spotFor(table, seat, stats = null) {
  const t = table;
  const h = t.hand;
  const p = h.players.get(seat);
  const legal = t.legalActions(seat);
  const liveSeats = [...h.players].filter(([, q]) => !q.folded).map(([i]) => i);
  const name = (i) => (t.seats[i] ? t.seats[i].name : 'seat ' + i);
  const opponents = liveSeats
    .filter((i) => i !== seat)
    .map((i) => ({
      seat: i,
      stack: t.seats[i] ? t.seats[i].stack : 0,
      streetBet: h.players.get(i).streetBet,
      allIn: h.players.get(i).allIn,
      stats: stats && t.seats[i] ? stats.get(t.seats[i].id) : null,
    }));
  return {
    seat,
    hole: p.holeCards,
    board: h.board,
    opponents: liveSeats.length - 1,
    opponentSeats: opponents,
    dealt: [...h.players.keys()],
    pot: t.potTotal(),
    toCall: legal.toCall,
    currentBet: h.currentBet,
    streetBet: p.streetBet,
    stack: t.seats[seat].stack,
    legal,
    bigBlind: t.bigBlind,
    structure: t.structure,
    street: h.street,
    button: t.button,
    sbSeat: h.sbSeat,
    bbSeat: h.bbSeat,
    maxSeats: t.maxSeats,
    position: seat === t.button ? 'button' : seat === h.sbSeat ? 'small blind' : seat === h.bbSeat ? 'big blind' : 'not in the blinds',
    actions: h.log.filter((e) => e.seat !== undefined && e.street).map((e) => ({ seat: e.seat, street: e.street, action: e.action, amount: e.amount || 0 })),
    history: h.log.filter((e) => e.seat !== undefined).map((e) => `${name(e.seat)} ${e.action}${e.amount ? ' ' + e.amount : ''}`).join(', '),
  };
}

module.exports = { spotFor };
