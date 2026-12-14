'use strict';
// LLM seat: asks an OpenAI-compatible chat API (default: gpt-oss-20b on Groq) for an action.
// Any error, timeout, rate limit or illegal answer falls back to the equity bot, and the
// fallback is counted so you can see how often the LLM actually played.
const equityBot = require('./equity');

// Settings come from configure(env) on Cloudflare (vars and secrets), or process.env in Node.
let source = null;
function configure(env) {
  source = env || null;
}
const read = (key) => {
  const v = source && source[key] != null ? source[key] : typeof process !== 'undefined' && process.env ? process.env[key] : undefined;
  return v == null ? '' : String(v);
};
const config = () => ({
  apiKey: read('LLM_API_KEY'),
  baseUrl: (read('LLM_BASE_URL') || 'https://api.groq.com/openai/v1').replace(/\/$/, ''),
  model: read('LLM_MODEL') || 'openai/gpt-oss-20b',
  timeoutMs: Number(read('LLM_TIMEOUT_MS') || 12000),
});

const stats = { llmDecisions: 0, fallbacks: 0, lastError: null };
let backoffUntil = 0;

function available() {
  return !!config().apiKey;
}

function describe(spot) {
  const lines = [
    `Game: ${{ pl: 'Pot-limit', fl: 'Fixed-limit' }[spot.structure] || 'No-limit'} Texas Hold'em, play money. Blinds ${spot.bigBlind / 2}/${spot.bigBlind}.`,
    `Street: ${spot.street}. Your hole cards: ${spot.hole.join(' ')}. Board: ${spot.board.join(' ') || '(none)'}.`,
    `Pot: ${spot.pot}. To call: ${spot.toCall}. Your stack: ${spot.stack}. Opponents still in the hand: ${spot.opponents}.`,
    `Position: ${spot.position}.`,
    `Action so far this hand: ${spot.history || '(none)'}.`,
    'Legal actions: ' +
      [
        spot.legal.canCheck ? 'check' : null,
        spot.legal.toCall > 0 ? `call ${spot.legal.toCall}` : null,
        spot.legal.toCall > 0 ? 'fold' : null,
        spot.legal.canRaise
          ? spot.legal.minRaiseTo === spot.legal.maxRaiseTo
            ? `raise to exactly ${spot.legal.minRaiseTo} (total for this street)`
            : `raise to an amount between ${spot.legal.minRaiseTo} and ${spot.legal.maxRaiseTo} (total for this street)`
          : null,
      ]
        .filter(Boolean)
        .join('; ') + '.',
    'Cards use rank then suit, e.g. "Ah" is the ace of hearts, "T" is ten.',
    'Reply with only a JSON object: {"action":"fold|check|call|raise","amount":<raise-to total, only for raise>}',
  ];
  return lines.join('\n');
}

function parse(text, legal) {
  const m = text && text.match(/\{[^{}]*\}/);
  if (!m) return null;
  let obj;
  try { obj = JSON.parse(m[0]); } catch { return null; }
  const a = String(obj.action || '').toLowerCase();
  if (a === 'fold' && legal.toCall > 0) return { type: 'fold' };
  if (a === 'check' && legal.canCheck) return { type: 'check' };
  if (a === 'call' && legal.toCall > 0) return { type: 'call' };
  if ((a === 'raise' || a === 'bet') && legal.canRaise) {
    const amt = Math.round(Number(obj.amount));
    if (!Number.isFinite(amt)) return null;
    return { type: 'raise', amount: Math.min(legal.maxRaiseTo, Math.max(legal.minRaiseTo, amt)) };
  }
  if (a === 'check' && legal.toCall > 0) return null;
  return null;
}

async function decide(spot) {
  const cfg = config();
  const fallback = (reason) => {
    stats.fallbacks++;
    stats.lastError = reason;
    return { ...equityBot.decide(spot), fallback: reason };
  };
  if (!cfg.apiKey) return fallback('no LLM_API_KEY set');
  if (Date.now() < backoffUntil) return fallback('rate limited');

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), cfg.timeoutMs);
  try {
    const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: 'POST',
      signal: ctrl.signal,
      headers: { 'content-type': 'application/json', authorization: `Bearer ${cfg.apiKey}` },
      body: JSON.stringify({
        model: cfg.model,
        messages: [
          { role: 'system', content: 'You are a strong poker player. Decide one action. Answer with JSON only.' },
          { role: 'user', content: describe(spot) },
        ],
        temperature: 0.7,
        max_tokens: 1024,
      }),
    });
    if (res.status === 429) {
      const wait = Number(res.headers.get('retry-after')) || 60;
      backoffUntil = Date.now() + wait * 1000;
      return fallback('rate limited');
    }
    if (!res.ok) return fallback(`API error ${res.status}`);
    const data = await res.json();
    const text = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    const action = parse(text, spot.legal);
    if (!action) return fallback('unusable answer');
    stats.llmDecisions++;
    return action;
  } catch (e) {
    return fallback(e.name === 'AbortError' ? 'timeout' : 'network error');
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { decide, available, configure, stats, describe, parse };
