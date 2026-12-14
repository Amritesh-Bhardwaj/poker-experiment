'use strict';
// Optional Postgres persistence (e.g. Neon free tier). With no DATABASE_URL everything
// lives in memory, which is fine for a play-money game night. With it, chip counts and
// hand history survive server restarts and free-tier sleeps.
const crypto = require('crypto');

let pool = null;
const enabled = () => !!pool;
const hashToken = (t) => crypto.createHash('sha256').update(t).digest('hex');

async function init() {
  if (!process.env.DATABASE_URL) return false;
  const { Pool } = require('pg');
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 3,
    ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false },
  });
  await pool.query(`
    CREATE TABLE IF NOT EXISTS rooms (
      code TEXT PRIMARY KEY,
      settings JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS players (
      room_code TEXT NOT NULL REFERENCES rooms(code) ON DELETE CASCADE,
      player_id TEXT NOT NULL,
      token_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      chips INTEGER NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (room_code, player_id)
    );
    CREATE TABLE IF NOT EXISTS hands (
      id BIGSERIAL PRIMARY KEY,
      room_code TEXT NOT NULL REFERENCES rooms(code) ON DELETE CASCADE,
      hand_no INTEGER NOT NULL,
      board TEXT[] NOT NULL,
      summary JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);
  return true;
}

// Every DB call is best-effort: a DB hiccup must never break a live hand.
async function safe(fn) {
  if (!pool) return null;
  try { return await fn(pool); } catch (e) { console.error('[db]', e.message); return null; }
}

const saveRoom = (code, settings) =>
  safe((p) => p.query('INSERT INTO rooms (code, settings) VALUES ($1, $2) ON CONFLICT (code) DO NOTHING', [code, settings]));

const loadRoom = (code) =>
  safe(async (p) => (await p.query('SELECT settings FROM rooms WHERE code = $1', [code])).rows[0] || null);

const savePlayer = (code, playerId, token, name, chips) =>
  safe((p) =>
    p.query(
      `INSERT INTO players (room_code, player_id, token_hash, name, chips) VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (room_code, player_id) DO UPDATE SET name = EXCLUDED.name, chips = EXCLUDED.chips, updated_at = now()`,
      [code, playerId, hashToken(token), name, chips],
    ),
  );

const updateChips = (code, playerId, chips) =>
  safe((p) => p.query('UPDATE players SET chips = $3, updated_at = now() WHERE room_code = $1 AND player_id = $2', [code, playerId, chips]));

const findPlayerByToken = (code, token) =>
  safe(async (p) =>
    (await p.query('SELECT player_id, name, chips FROM players WHERE room_code = $1 AND token_hash = $2', [code, hashToken(token)])).rows[0] || null,
  );

const saveHand = (code, handNo, board, summary) =>
  safe((p) => p.query('INSERT INTO hands (room_code, hand_no, board, summary) VALUES ($1,$2,$3,$4)', [code, handNo, board, summary]));

const recentHands = (code, limit = 20) =>
  safe(async (p) => (await p.query('SELECT hand_no, board, summary, created_at FROM hands WHERE room_code = $1 ORDER BY id DESC LIMIT $2', [code, limit])).rows);

module.exports = { init, enabled, saveRoom, loadRoom, savePlayer, updateChips, findPlayerByToken, saveHand, recentHands };
