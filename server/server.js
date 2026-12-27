const http = require('http');
const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const { Server } = require('socket.io');
const { Pool } = require('pg');
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const { attachBattleship } = require('./battleship-socket');
const bezdnaRules = require('./bezdna-rules');

const PORT = process.env.PORT || 3000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || '*';
const DATABASE_URL = process.env.DATABASE_URL;
const JWT_SECRET = process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' ? null : 'bezdna-dev-jwt-secret');
const FRONTEND_BASE_URL = (process.env.FRONTEND_BASE_URL || 'https://bezdnachess.com').replace(/\/$/, '');
const SMTP_URL = process.env.SMTP_URL || '';
const MAIL_FROM = process.env.MAIL_FROM || '';
const VISIT_COOLDOWN_MS = 15 * 60 * 1000;
const VISIT_TOTAL_SEED = 662;
/** Секретный ключ платёжной страницы Prodamus/Payform. Без него webhook оплату не подтвердит. */
const PRODAMUS_SECRET_KEY = (process.env.PRODAMUS_SECRET_KEY || '').trim();
/** Платёжная страница канала (не paymentLinkId — он часто отбрасывает order_id / customer_extra). */
const PRODAMUS_FORM_BASE = (process.env.PRODAMUS_FORM_BASE || 'https://bezdnachess.payform.ru').replace(/\/$/, '');
const SUB_PAYMENT_LINK_ID = (process.env.SUB_PAYMENT_LINK_ID || '').trim();
const SUB_EXPECTED_SUM = Number(process.env.SUB_EXPECTED_SUM || 10000);
const SUB_PRODUCT_NAME = (process.env.SUB_PRODUCT_NAME || 'Подписка Бездна на год').trim();
const SUB_YEAR_MS = 365 * 24 * 60 * 60 * 1000;
const SUB_ADMIN_KEY = (process.env.SUB_ADMIN_KEY || '').trim();
const prodamusUpload = multer();

function currentMonthKey() {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
}

if (!DATABASE_URL) {
  console.error('DATABASE_URL is required');
  process.exit(1);
}
if (!JWT_SECRET) {
  console.error('JWT_SECRET is required in production');
  process.exit(1);
}

let mailTransport = null;
if (SMTP_URL) {
  try {
    mailTransport = nodemailer.createTransport(SMTP_URL);
  } catch (e) {
    console.warn('SMTP_URL invalid, mail disabled:', e.message);
  }
}

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cors({ origin: CLIENT_ORIGIN === '*' ? true : CLIENT_ORIGIN, credentials: true }));

const rateBuckets = new Map();
function rateLimit(name, max, windowMs) {
  return (req, res, next) => {
    const ip = String(req.ip || 'unknown');
    const key = `${name}:${ip}`;
    const now = Date.now();
    let bucket = rateBuckets.get(key);
    if (!bucket || now > bucket.reset) {
      bucket = { count: 0, reset: now + windowMs };
      rateBuckets.set(key, bucket);
    }
    bucket.count += 1;
    if (bucket.count > max) return res.status(429).json({ error: 'too_many' });
    next();
  };
}

const GUEST_ID_RE = /^p_[A-Za-z0-9_-]{6,62}$/;

function isAccountPlayer(row) {
  return !!((row && row.email && String(row.email).trim()) || (row && row.password_hash));
}

function newGuestSecret() {
  return crypto.randomBytes(24).toString('hex');
}

async function battleshipSecretOk(playerId, secret) {
  const r = await pool.query(
    `SELECT profile_secret_hash FROM battleship_profiles WHERE player_id = $1 LIMIT 1`,
    [playerId]
  );
  const hash = r.rows[0] && r.rows[0].profile_secret_hash;
  if (!hash) return { ok: true, needsSecret: false, exists: !!r.rows[0] };
  if (!secret) return { ok: false, needsSecret: true, exists: true };
  const match = await bcrypt.compare(String(secret), hash);
  return { ok: match, needsSecret: true, exists: true };
}

const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS players (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      rating INTEGER NOT NULL DEFAULT 1200,
      peak_rating INTEGER NOT NULL DEFAULT 1200,
      games_played INTEGER NOT NULL DEFAULT 0,
      calibration_games_remaining INTEGER NOT NULL DEFAULT 3,
      wins INTEGER NOT NULL DEFAULT 0,
      losses INTEGER NOT NULL DEFAULT 0,
      draws INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  await pool.query(`ALTER TABLE players ADD COLUMN IF NOT EXISTS calibration_games_remaining INTEGER NOT NULL DEFAULT 3;`);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS rated_games (
      id TEXT PRIMARY KEY,
      room_id TEXT NOT NULL,
      white_player_id TEXT NOT NULL,
      black_player_id TEXT NOT NULL,
      result TEXT NOT NULL CHECK (result IN ('white','black','draw')),
      white_rating_before INTEGER NOT NULL,
      white_rating_after INTEGER NOT NULL,
      black_rating_before INTEGER NOT NULL,
      black_rating_after INTEGER NOT NULL,
      moves_count INTEGER NOT NULL DEFAULT 0,
      played_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  await pool.query(`ALTER TABLE rated_games ADD COLUMN IF NOT EXISTS moves_count INTEGER NOT NULL DEFAULT 0;`);
  await pool.query(`ALTER TABLE rated_games ADD COLUMN IF NOT EXISTS moves_json TEXT;`);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS archive_games (
      id TEXT PRIMARY KEY,
      source TEXT NOT NULL,
      mode TEXT NOT NULL,
      result TEXT NOT NULL CHECK (result IN ('white','black','draw')),
      rated BOOLEAN NOT NULL DEFAULT false,
      reason TEXT,
      white_player_id TEXT,
      black_player_id TEXT,
      ai_level INTEGER,
      moves_count INTEGER NOT NULL DEFAULT 0,
      moves_json TEXT NOT NULL,
      played_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  await pool.query(`CREATE INDEX IF NOT EXISTS archive_games_played_at_idx ON archive_games (played_at);`);
  await pool.query(`
    INSERT INTO archive_games (
      id, source, mode, result, rated, white_player_id, black_player_id, moves_count, moves_json, played_at
    )
    SELECT
      'rated:' || id, 'online', 'ranked', result, true, white_player_id, black_player_id,
      COALESCE(moves_count, 0), COALESCE(moves_json, '[]'), played_at
    FROM rated_games
    WHERE moves_json IS NOT NULL AND moves_json <> '' AND moves_json <> '[]'
    ON CONFLICT (id) DO NOTHING;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS player_vs_daily (
      day_key TEXT NOT NULL,
      player_a TEXT NOT NULL,
      player_b TEXT NOT NULL,
      games_count INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (day_key, player_a, player_b)
    );
  `);

  await pool.query(`ALTER TABLE players ADD COLUMN IF NOT EXISTS email TEXT;`);
  await pool.query(`ALTER TABLE players ADD COLUMN IF NOT EXISTS password_hash TEXT;`);
  await pool.query(`ALTER TABLE players ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT false;`);
  await pool.query(`ALTER TABLE players ADD COLUMN IF NOT EXISTS verification_token TEXT;`);
  await pool.query(`ALTER TABLE players ADD COLUMN IF NOT EXISTS verification_expires_at TIMESTAMPTZ;`);
  await pool.query(`ALTER TABLE players ADD COLUMN IF NOT EXISTS guest_secret_hash TEXT;`);
  await pool.query(`ALTER TABLE players ADD COLUMN IF NOT EXISTS reset_token TEXT;`);
  await pool.query(`ALTER TABLE players ADD COLUMN IF NOT EXISTS reset_expires_at TIMESTAMPTZ;`);

  try {
    await pool.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS players_email_lower_idx ON players (LOWER(TRIM(email))) WHERE email IS NOT NULL AND TRIM(email) <> '';`
    );
  } catch (e) {
    console.warn('players_email_lower_idx:', e.message);
  }
  try {
    await pool.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS players_username_lower_idx ON players (LOWER(TRIM(username)));`
    );
  } catch (e) {
    console.warn('players_username_lower_idx:', e.message);
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS battleship_profiles (
      player_id TEXT PRIMARY KEY,
      data JSONB NOT NULL DEFAULT '{}'::jsonb,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  await pool.query(`ALTER TABLE battleship_profiles ADD COLUMN IF NOT EXISTS profile_secret_hash TEXT;`);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS site_stats (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      total BIGINT NOT NULL,
      month_key TEXT NOT NULL,
      month_count BIGINT NOT NULL
    );
  `);
  await pool.query(
    `INSERT INTO site_stats (id, total, month_key, month_count)
     VALUES (1, $1, $2, 0)
     ON CONFLICT (id) DO NOTHING`,
    [VISIT_TOTAL_SEED, currentMonthKey()]
  );
  await pool.query(`
    CREATE TABLE IF NOT EXISTS site_visit_devices (
      device_id TEXT PRIMARY KEY,
      last_at TIMESTAMPTZ NOT NULL
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS sub_claims (
      claim_id TEXT PRIMARY KEY,
      kind TEXT NOT NULL CHECK (kind IN ('self', 'gift')),
      gift_for TEXT,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid')),
      order_id TEXT,
      sum_paid TEXT,
      paid_at TIMESTAMPTZ,
      until_ms BIGINT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  await pool.query(
    `CREATE UNIQUE INDEX IF NOT EXISTS sub_claims_order_id_uidx ON sub_claims (order_id) WHERE order_id IS NOT NULL;`
  );
  await pool.query(`ALTER TABLE sub_claims ADD COLUMN IF NOT EXISTS player_id TEXT;`);
  await pool.query(
    `CREATE INDEX IF NOT EXISTS sub_claims_player_id_idx ON sub_claims (player_id) WHERE player_id IS NOT NULL;`
  );

  await pool.query(`
    CREATE TABLE IF NOT EXISTS tournament_entries (
      tournament_id TEXT NOT NULL,
      player_id TEXT NOT NULL,
      username TEXT NOT NULL,
      claim_id TEXT NOT NULL,
      points NUMERIC NOT NULL DEFAULT 0,
      games INTEGER NOT NULL DEFAULT 0,
      joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (tournament_id, player_id)
    );
  `);
  await pool.query(
    `CREATE UNIQUE INDEX IF NOT EXISTS tournament_entries_claim_uidx ON tournament_entries (tournament_id, claim_id);`
  );

  console.log('DB ready');
}

/** Prodamus/Payform HMAC (help.prodamus.ru). */
function prodamusDeepStringify(value) {
  if (Array.isArray(value)) return value.map(prodamusDeepStringify);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = prodamusDeepStringify(v);
    return out;
  }
  if (value === null || value === undefined) return '';
  return String(value);
}

function prodamusDeepSort(value) {
  if (Array.isArray(value)) return value.map(prodamusDeepSort);
  if (value && typeof value === 'object') {
    const out = {};
    for (const k of Object.keys(value).sort()) out[k] = prodamusDeepSort(value[k]);
    return out;
  }
  return value;
}

function prodamusCreateSign(data, secretKey) {
  const clone = JSON.parse(JSON.stringify(data || {}));
  if (clone && typeof clone === 'object' && !Array.isArray(clone)) delete clone.signature;
  const prepared = prodamusDeepSort(prodamusDeepStringify(clone));
  const json = JSON.stringify(prepared).replace(/\//g, '\\/');
  return crypto.createHmac('sha256', secretKey).update(json).digest('hex');
}

function prodamusVerifySign(data, secretKey, sign) {
  if (!secretKey || !sign) return false;
  const calculated = prodamusCreateSign(data, secretKey);
  const a = Buffer.from(String(calculated).toLowerCase());
  const b = Buffer.from(String(sign).toLowerCase());
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function pickHeader(req, name) {
  const want = String(name).toLowerCase();
  for (const [k, v] of Object.entries(req.headers || {})) {
    if (String(k).toLowerCase() === want) return Array.isArray(v) ? v[0] : v;
  }
  return '';
}

/** Достаёт все UUID из полей webhook. Сначала customer_extra — туда мы кладём claimId.
 *  order_id у Payform часто свой UUID заказа, не наша заявка (иначе unknown_claim). */
function extractClaimIdsFromWebhook(body) {
  const preferred = [
    body.customer_extra,
    body.Customer_extra,
    body.claim,
    body.claim_id,
    body.order_num,
    body.order_id,
    body.Order_id
  ];
  const found = [];
  const seen = new Set();
  for (const raw of preferred) {
    const s = String(raw || '').trim();
    if (!s) continue;
    const hits = [];
    if (/^[a-f0-9-]{36}$/i.test(s)) hits.push(s.toLowerCase());
    else {
      const re = /[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}/gi;
      let m;
      while ((m = re.exec(s))) hits.push(m[0].toLowerCase());
    }
    for (const id of hits) {
      if (seen.has(id)) continue;
      seen.add(id);
      found.push(id);
    }
  }
  return found;
}

function parseMoney(sum) {
  const n = Number(String(sum || '').replace(',', '.').replace(/[^\d.]/g, ''));
  return Number.isFinite(n) ? n : NaN;
}

async function markClaimPaid(claimId, orderId, sumPaid) {
  const now = Date.now();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const cur = await client.query('SELECT claim_id, status, until_ms FROM sub_claims WHERE claim_id = $1 FOR UPDATE', [claimId]);
    if (!cur.rows[0]) {
      await client.query('ROLLBACK');
      return { ok: false, error: 'unknown_claim' };
    }
    let until = Number(cur.rows[0].until_ms) || 0;
    if (cur.rows[0].status === 'paid' && until > now) {
      await client.query(
        `UPDATE sub_claims SET order_id = COALESCE($2, order_id), sum_paid = COALESCE($3, sum_paid), updated_at = NOW() WHERE claim_id = $1`,
        [claimId, orderId || null, sumPaid || null]
      );
      await client.query('COMMIT');
      return { ok: true, until, already: true };
    }
    const base = Math.max(now, until);
    until = base + SUB_YEAR_MS;
    await client.query(
      `UPDATE sub_claims
       SET status = 'paid', order_id = COALESCE($2, order_id), sum_paid = $3,
           paid_at = NOW(), until_ms = $4, updated_at = NOW()
       WHERE claim_id = $1`,
      [claimId, orderId || null, sumPaid || null, until]
    );
    await client.query('COMMIT');
    return { ok: true, until, already: false };
  } catch (e) {
    try { await client.query('ROLLBACK'); } catch (_) {}
    throw e;
  } finally {
    client.release();
  }
}

const BB_PLAYER_ID_RE = /^bb_[a-z0-9]{8,40}$/i;

function sanitizeBattleshipProfile(raw, fallbackName) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    name: String(src.name || fallbackName).slice(0, 24),
    rp: Math.max(0, Math.min(99999, Number(src.rp) || 0)),
    wins: Math.max(0, Math.min(99999, Number(src.wins) || 0)),
    losses: Math.max(0, Math.min(99999, Number(src.losses) || 0)),
    bestRank: Math.max(0, Math.min(20, Number(src.bestRank) || 0))
  };
}

function sanitizeBattleshipProfiles(body) {
  const src = body?.profiles && typeof body.profiles === 'object' ? body.profiles : body;
  return {
    ai: sanitizeBattleshipProfile(src.ai, 'Командир'),
    local1: sanitizeBattleshipProfile(src.local1, 'Игрок 1'),
    local2: sanitizeBattleshipProfile(src.local2, 'Игрок 2')
  };
}

function mergeBattleshipProfiles(localProfiles, remoteProfiles) {
  const keys = ['ai', 'local1', 'local2'];
  const merged = {};
  keys.forEach((key) => {
    const a = localProfiles[key] || sanitizeBattleshipProfile(null, key);
    const b = remoteProfiles[key] || sanitizeBattleshipProfile(null, key);
    merged[key] = {
      name: a.name || b.name,
      rp: Math.max(a.rp, b.rp),
      wins: Math.max(a.wins, b.wins),
      losses: Math.max(a.losses, b.losses),
      bestRank: Math.max(a.bestRank, b.bestRank)
    };
  });
  return merged;
}

function expectedScore(rA, rB) {
  return 1 / (1 + Math.pow(10, (rB - rA) / 400));
}

function kFactor(rating, gamesPlayed, calibrationGamesRemaining) {
  if ((calibrationGamesRemaining || 0) > 0) return 60;
  if (gamesPlayed < 30) return 40;
  if (rating >= 2000) return 10;
  return 20;
}

const SKIN_NAMES = {
  0: 'пластмасса',
  1: 'лакированное дерево',
  2: 'янтарь',
  3: 'фарфор и золотое кольцо',
  4: 'мрамор и бронза',
  5: 'зелёный кристалл',
  6: 'серебро и камни',
  7: 'малахит и золото',
  8: 'платина и оникс',
  9: 'опал'
};

const wornSkinByPlayer = new Map();

function skinCapForPeak(peak) {
  const n = Number(peak) || 0;
  if (n >= 2400) return 9;
  if (n >= 2200) return 8;
  if (n >= 2000) return 7;
  if (n >= 1800) return 6;
  if (n >= 1600) return 5;
  if (n >= 1400) return 4;
  if (n >= 1200) return 3;
  if (n >= 1000) return 2;
  return 1;
}

async function rememberPlayerSkin(playerId, requested) {
  let peak = 1200;
  try {
    const r = await pool.query(
      `SELECT rating, peak_rating FROM players WHERE id = $1`,
      [playerId]
    );
    const row = r.rows[0] || {};
    peak = Math.max(Number(row.peak_rating) || 0, Number(row.rating) || 0);
    if (!peak) peak = 1200;
  } catch (e) {
    peak = 1200;
  }
  const cap = skinCapForPeak(peak);
  let want = parseInt(requested, 10);
  if (!Number.isFinite(want) || want < 0) want = wornSkinByPlayer.has(playerId) ? wornSkinByPlayer.get(playerId) : cap;
  const skin = want === 0 ? 0 : Math.min(cap, Math.max(1, want));
  wornSkinByPlayer.set(playerId, skin);
  return skin;
}

function rankTitle(rating) {
  if (rating >= 2400) return 'Бездна';
  if (rating >= 2200) return 'Властелин';
  if (rating >= 2000) return 'Архитектор';
  if (rating >= 1800) return 'Хранитель';
  if (rating >= 1600) return 'Мастер';
  if (rating >= 1400) return 'Странник';
  if (rating >= 1200) return 'Свет';
  if (rating >= 1000) return 'Полумрак';
  if (rating >= 800) return 'Сумерки';
  return 'Тьма';
}

function normalizeEmail(email) {
  return String(email || '')
    .trim()
    .toLowerCase()
    .slice(0, 254);
}

function normalizeUsername(username) {
  return String(username || '')
    .trim()
    .slice(0, 30);
}

function isValidEmail(email) {
  const e = normalizeEmail(email);
  if (e.length < 5 || e.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
}

function signAccessToken(playerId) {
  return jwt.sign({ sub: playerId, typ: 'access' }, JWT_SECRET, { expiresIn: '30d' });
}

function bearerToken(req) {
  const h = req.headers.authorization || '';
  const m = /^Bearer\s+(.+)$/i.exec(h);
  return m ? m[1].trim() : '';
}

const FIRST_TOURNAMENT_ID = 'first';

async function playerFromAccessToken(req) {
  const token = bearerToken(req);
  if (!token) return null;
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    if (!payload || payload.typ !== 'access' || !payload.sub) return null;
    const r = await pool.query(
      `SELECT id, username, email, email_verified FROM players WHERE id = $1`,
      [payload.sub]
    );
    return r.rows[0] || null;
  } catch (e) {
    return null;
  }
}

async function readTournamentTable(playerId) {
  const r = await pool.query(
    `SELECT e.player_id, e.username, e.points, e.games, p.peak_rating, p.rating
     FROM tournament_entries e
     LEFT JOIN players p ON p.id = e.player_id
     WHERE e.tournament_id = $1
     ORDER BY e.points DESC, e.games ASC, e.joined_at ASC`,
    [FIRST_TOURNAMENT_ID]
  );
  const entries = r.rows.map((row, index) => {
    const peak = Math.max(Number(row.peak_rating) || 0, Number(row.rating) || 0) || 1200;
    const skinId = skinCapForPeak(peak);
    return {
      place: index + 1,
      username: row.username,
      points: Number(row.points) || 0,
      games: Number(row.games) || 0,
      skinId,
      skinName: SKIN_NAMES[skinId] || '',
      you: !!(playerId && row.player_id === playerId)
    };
  });
  return {
    ok: true,
    tournamentId: FIRST_TOURNAMENT_ID,
    registrationOpen: true,
    entries
  };
}

async function sendPasswordResetEmail(toEmail, token) {
  const resetUrl = `${FRONTEND_BASE_URL}/?reset_password=${encodeURIComponent(token)}`;
  const subject = 'Бездна — новый пароль';
  const text = `Здравствуйте!\n\nЧтобы задать новый пароль, откройте ссылку (действует 2 часа):\n${resetUrl}\n\nЕсли это не вы, проигнорируйте письмо.\n`;
  const html = `<p>Задайте новый пароль для аккаунта <strong>Бездна</strong>:</p><p><a href="${resetUrl}">${resetUrl}</a></p>`;
  if (!mailTransport || !MAIL_FROM) {
    console.warn('[bezdna-api] Письмо сброса пароля не отправлено (нет SMTP_URL или MAIL_FROM).');
    return { sent: false };
  }
  try {
    await mailTransport.sendMail({ from: MAIL_FROM, to: toEmail, subject, text, html });
    return { sent: true };
  } catch (e) {
    console.error('[bezdna-api] reset mail failed:', e.message);
    return { sent: false };
  }
}

async function sendExistingAccountEmail(toEmail) {
  const subject = 'Бездна — этот email уже есть';
  const text = `Здравствуйте!\n\nКто-то пытался зарегистрировать аккаунт Бездна на этот адрес. Аккаунт уже есть.\n\nЕсли это вы, просто войдите на ${FRONTEND_BASE_URL}/. Если забыли пароль, нажмите на сайте «Забыли пароль».\n\nЕсли это не вы, ничего делать не нужно.\n`;
  const html = `<p>Кто-то пытался зарегистрировать аккаунт <strong>Бездна</strong> на этот адрес. Аккаунт уже есть.</p><p>Если это вы, войдите на <a href="${FRONTEND_BASE_URL}/">${FRONTEND_BASE_URL}/</a>. Если забыли пароль, нажмите на сайте «Забыли пароль».</p><p>Если это не вы, ничего делать не нужно.</p>`;
  if (!mailTransport || !MAIL_FROM) {
    console.warn('[bezdna-api] Письмо о существующем аккаунте не отправлено (нет SMTP_URL или MAIL_FROM).');
    return { sent: false };
  }
  try {
    await mailTransport.sendMail({ from: MAIL_FROM, to: toEmail, subject, text, html });
    return { sent: true };
  } catch (e) {
    console.error('[bezdna-api] existing-account mail failed:', e.message);
    return { sent: false };
  }
}

async function sendVerificationEmail(toEmail, token) {
  const verifyUrl = `${FRONTEND_BASE_URL}/?verify_email=${encodeURIComponent(token)}`;
  const subject = 'Бездна — подтвердите email';
  const text = `Здравствуйте!\n\nПодтвердите адрес, перейдя по ссылке (действует 48 ч.):\n${verifyUrl}\n\nЕсли это не вы, проигнорируйте письмо.\n`;
  const html = `<p>Подтвердите email для аккаунта <strong>Бездна</strong>:</p><p><a href="${verifyUrl}">${verifyUrl}</a></p>`;
  if (!mailTransport || !MAIL_FROM) {
    console.warn('[bezdna-api] Письмо не отправлено (нет SMTP_URL или MAIL_FROM).');
    return { sent: false };
  }
  try {
    await mailTransport.sendMail({
      from: MAIL_FROM,
      to: toEmail,
      subject,
      text,
      html
    });
    return { sent: true };
  } catch (e) {
    console.error('[bezdna-api] sendMail failed:', e.message);
    return { sent: false };
  }
}

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: CLIENT_ORIGIN === '*' ? true : CLIENT_ORIGIN, methods: ['GET', 'POST'] }
});

const queue = [];
const activeGames = new Map(); // roomId -> state
const socketToPlayer = new Map(); // socket.id -> playerId
const playerToSocket = new Map(); // playerId -> socket.id
const usernameToPlayer = new Map(); // usernameLower -> playerId
const playerIdToUsername = new Map(); // playerId -> username
const pendingInvites = new Map(); // inviteId -> {fromPlayerId,toPlayerId,createdAt}
const MAX_RATED_GAMES_PER_DAY_PER_PLAYER = 40;
const SUSPICIOUS_PAIR_WINDOW_DAYS = 7;
const SUSPICIOUS_PAIR_MIN_GAMES = 12;
const SUSPICIOUS_PAIR_WINRATE = 0.9;

function clearQueueForPlayer(playerId) {
  const idx = queue.findIndex((x) => x.playerId === playerId);
  if (idx >= 0) queue.splice(idx, 1);
}

function findMatchmakingPair() {
  if (queue.length < 2) return null;
  queue.sort((a, b) => a.joinedAt - b.joinedAt);
  for (let i = 0; i < queue.length; i++) {
    for (let j = i + 1; j < queue.length; j++) {
      if (Math.abs((queue[i].rating || 1200) - (queue[j].rating || 1200)) <= 200) {
        const a = queue.splice(j, 1)[0];
        const b = queue.splice(i, 1)[0];
        return [a, b];
      }
    }
  }
  return null;
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function pairKey(p1, p2) {
  return p1 < p2 ? [p1, p2] : [p2, p1];
}

async function canPlayRated(p1, p2) {
  const [a, b] = pairKey(p1, p2);
  const day = todayKey();
  const res = await pool.query(
    `SELECT games_count FROM player_vs_daily WHERE day_key = $1 AND player_a = $2 AND player_b = $3`,
    [day, a, b]
  );
  return (res.rows[0]?.games_count || 0) < 3;
}

async function increasePairDailyCount(p1, p2) {
  const [a, b] = pairKey(p1, p2);
  const day = todayKey();
  await pool.query(
    `
      INSERT INTO player_vs_daily(day_key, player_a, player_b, games_count)
      VALUES ($1, $2, $3, 1)
      ON CONFLICT(day_key, player_a, player_b)
      DO UPDATE SET games_count = player_vs_daily.games_count + 1
    `,
    [day, a, b]
  );
}

async function getDailyRatedCount(playerId) {
  const dayStart = new Date();
  dayStart.setHours(0, 0, 0, 0);
  const res = await pool.query(
    `
      SELECT COUNT(*)::int AS cnt
      FROM rated_games
      WHERE played_at >= $1
        AND (white_player_id = $2 OR black_player_id = $2)
    `,
    [dayStart.toISOString(), playerId]
  );
  return res.rows[0]?.cnt || 0;
}

async function isSuspiciousPair(p1, p2) {
  const windowStart = new Date(Date.now() - SUSPICIOUS_PAIR_WINDOW_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const pairRes = await pool.query(
    `
      SELECT
        COUNT(*)::int AS total_games,
        SUM(CASE WHEN result = 'white' AND white_player_id = $1 THEN 1
                 WHEN result = 'black' AND black_player_id = $1 THEN 1
                 ELSE 0 END)::int AS p1_wins,
        SUM(CASE WHEN result = 'white' AND white_player_id = $2 THEN 1
                 WHEN result = 'black' AND black_player_id = $2 THEN 1
                 ELSE 0 END)::int AS p2_wins
      FROM rated_games
      WHERE played_at >= $3
        AND (
          (white_player_id = $1 AND black_player_id = $2)
          OR
          (white_player_id = $2 AND black_player_id = $1)
        )
    `,
    [p1, p2, windowStart]
  );
  const row = pairRes.rows[0] || { total_games: 0, p1_wins: 0, p2_wins: 0 };
  const total = row.total_games || 0;
  if (total < SUSPICIOUS_PAIR_MIN_GAMES) return false;
  const p1Rate = (row.p1_wins || 0) / total;
  const p2Rate = (row.p2_wins || 0) / total;
  return p1Rate >= SUSPICIOUS_PAIR_WINRATE || p2Rate >= SUSPICIOUS_PAIR_WINRATE;
}

async function createRoomAndNotifyPlayers({
  whitePlayerId,
  blackPlayerId,
  whiteSocketId,
  blackSocketId,
  mode = 'ranked'
}) {
  const whiteSkin = await rememberPlayerSkin(whitePlayerId, wornSkinByPlayer.get(whitePlayerId));
  const blackSkin = await rememberPlayerSkin(blackPlayerId, wornSkinByPlayer.get(blackPlayerId));
  const roomId = `room_${uuidv4()}`;
  const game = {
    roomId,
    mode,
    whitePlayerId,
    blackPlayerId,
    whiteSocketId,
    blackSocketId,
    whiteSkin,
    blackSkin,
    turn: 'white',
    movesCount: 0,
    finished: false,
    createdAt: Date.now(),
    board: bezdnaRules.createStartBoard(),
    positionCounts: {},
    moves: [],
    chat: [],
    chatAt: { white: 0, black: 0 },
    drawOfferBy: null,
    drawWaitWhite: false,
    drawWaitBlack: false,
    whiteAway: false,
    blackAway: false,
    whiteAwayTimer: null,
    blackAwayTimer: null
  };
  noteGamePosition(game);
  activeGames.set(roomId, game);
  io.sockets.sockets.get(whiteSocketId)?.join(roomId);
  io.sockets.sockets.get(blackSocketId)?.join(roomId);

  const matchPayload = {
    roomId,
    mode,
    white: { playerId: whitePlayerId, skinId: whiteSkin },
    black: { playerId: blackPlayerId, skinId: blackSkin }
  };
  io.to(whiteSocketId).emit('match_found', { ...matchPayload, yourColor: 'white' });
  io.to(blackSocketId).emit('match_found', { ...matchPayload, yourColor: 'black' });
}

const RECONNECT_WAIT_MS = 3 * 60 * 1000;

function findActiveGameByPlayer(playerId) {
  for (const game of activeGames.values()) {
    if (game.finished) continue;
    if (game.whitePlayerId === playerId || game.blackPlayerId === playerId) return game;
  }
  return null;
}

function gameSide(game, playerId) {
  if (game.whitePlayerId === playerId) return 'white';
  if (game.blackPlayerId === playerId) return 'black';
  return null;
}

function clearAwayTimer(game, side) {
  const key = side === 'white' ? 'whiteAwayTimer' : 'blackAwayTimer';
  if (game[key]) {
    clearTimeout(game[key]);
    game[key] = null;
  }
}

function emitMatchResume(socket, game, playerId) {
  const side = gameSide(game, playerId);
  if (!side) return;
  socket.join(game.roomId);
  if (side === 'white') game.whiteSocketId = socket.id;
  else game.blackSocketId = socket.id;
  const opponentAway = side === 'white' ? game.blackAway : game.whiteAway;
  socket.emit('match_resume', {
    roomId: game.roomId,
    mode: game.mode,
    white: { playerId: game.whitePlayerId, skinId: game.whiteSkin == null ? 1 : game.whiteSkin },
    black: { playerId: game.blackPlayerId, skinId: game.blackSkin == null ? 1 : game.blackSkin },
    turn: game.turn,
    moves: game.moves || [],
    chat: Array.isArray(game.chat) ? game.chat : [],
    yourColor: side,
    drawOfferBy: game.drawOfferBy || null,
    drawWait: side === 'white' ? !!game.drawWaitWhite : !!game.drawWaitBlack,
    opponentAway: !!opponentAway,
    waitSeconds: Math.round(RECONNECT_WAIT_MS / 1000)
  });
}

function markPlayerAway(playerId) {
  const game = findActiveGameByPlayer(playerId);
  if (!game) return;
  const side = gameSide(game, playerId);
  if (!side) return;
  if (side === 'white') game.whiteAway = true;
  else game.blackAway = true;
  clearAwayTimer(game, side);
  const opponentId = side === 'white' ? game.blackPlayerId : game.whitePlayerId;
  const opponentSocketId = playerToSocket.get(opponentId);
  if (opponentSocketId) {
    io.to(opponentSocketId).emit('opponent_away', {
      roomId: game.roomId,
      waitSeconds: Math.round(RECONNECT_WAIT_MS / 1000)
    });
  }
  const timer = setTimeout(() => {
    const live = activeGames.get(game.roomId);
    if (!live || live.finished) return;
    const stillAway = side === 'white' ? live.whiteAway : live.blackAway;
    if (!stillAway) return;
    live.finished = true;
    clearAwayTimer(live, 'white');
    clearAwayTimer(live, 'black');
    const timeoutPayload = {
      roomId: live.roomId,
      result: 'draw',
      rated: false,
      reason: 'disconnect_timeout'
    };
    const whiteSock = playerToSocket.get(live.whitePlayerId);
    const blackSock = playerToSocket.get(live.blackPlayerId);
    if (whiteSock) io.to(whiteSock).emit('game_finished', timeoutPayload);
    if (blackSock) io.to(blackSock).emit('game_finished', timeoutPayload);
    activeGames.delete(live.roomId);
  }, RECONNECT_WAIT_MS);
  if (side === 'white') game.whiteAwayTimer = timer;
  else game.blackAwayTimer = timer;
}

function markPlayerBack(socket, playerId) {
  const game = findActiveGameByPlayer(playerId);
  if (!game) return false;
  const side = gameSide(game, playerId);
  if (!side) return false;
  const wasAway = side === 'white' ? game.whiteAway : game.blackAway;
  if (side === 'white') game.whiteAway = false;
  else game.blackAway = false;
  clearAwayTimer(game, side);
  emitMatchResume(socket, game, playerId);
  const opponentId = side === 'white' ? game.blackPlayerId : game.whitePlayerId;
  const opponentSocketId = playerToSocket.get(opponentId);
  if (wasAway && opponentSocketId) {
    io.to(opponentSocketId).emit('opponent_back', { roomId: game.roomId });
  }
  return true;
}

function buildOnlinePlayersList() {
  const names = [];
  for (const playerId of playerToSocket.keys()) {
    const username = playerIdToUsername.get(playerId);
    if (username) names.push(username);
  }
  names.sort((a, b) => a.localeCompare(b, 'ru'));
  return names;
}

function emitOnlinePlayersToAll() {
  io.emit('online_players', { players: buildOnlinePlayersList() });
}

function rankedSearchCount() {
  let n = 0;
  for (const item of queue) {
    if (item.mode === 'ranked') n += 1;
  }
  return n;
}

function emitSearchQueueToAll() {
  io.emit('search_queue', { count: rankedSearchCount() });
}

function archiveSquare(value) {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= 8 ? n : null;
}

function parseArchiveMoves(raw) {
  if (!Array.isArray(raw) || raw.length < 4 || raw.length > 400) return null;
  const moves = [];
  for (const item of raw) {
    const fromZ = archiveSquare(item && item.from && item.from.z);
    const fromY = archiveSquare(item && item.from && item.from.y);
    const fromX = archiveSquare(item && item.from && item.from.x);
    const toZ = archiveSquare(item && item.to && item.to.z);
    const toY = archiveSquare(item && item.to && item.to.y);
    const toX = archiveSquare(item && item.to && item.to.x);
    if (!fromZ || !fromY || !fromX || !toZ || !toY || !toX) return null;
    const promotedTo = item && ['queen', 'rook', 'bishop', 'knight'].includes(item.promotedTo) ? item.promotedTo : null;
    moves.push({
      from: { z: fromZ, y: fromY, x: fromX },
      to: { z: toZ, y: toY, x: toX },
      promotedTo
    });
  }
  return moves;
}

function noteGamePosition(game) {
  if (!game.positionCounts) game.positionCounts = {};
  const key = bezdnaRules.positionKey(game.board);
  game.positionCounts[key] = (game.positionCounts[key] || 0) + 1;
  return game.positionCounts[key];
}

function replayArchiveMoves(moves) {
  const board = bezdnaRules.createStartBoard();
  const counts = {};
  const startKey = bezdnaRules.positionKey(board);
  counts[startKey] = 1;
  for (const move of moves) {
    const applied = bezdnaRules.applyClientMove(board, move);
    if (!applied.ok) return { ok: false, error: applied.error };
    const key = bezdnaRules.positionKey(board);
    counts[key] = (counts[key] || 0) + 1;
    if (counts[key] >= 3) return { ok: true, result: 'draw' };
  }
  return { ok: true, result: bezdnaRules.positionResult(board) };
}

async function archiveOnlineGame(game, result, extra) {
  try {
    if (!game || !['white', 'black', 'draw'].includes(result)) return;
    const moves = Array.isArray(game.moves) ? game.moves : [];
    if (!moves.length) return;
    await pool.query(
      `INSERT INTO archive_games (
        id, source, mode, result, rated, reason, white_player_id, black_player_id, moves_count, moves_json
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
      ON CONFLICT (id) DO NOTHING`,
      [
        game.roomId,
        'online',
        game.mode || 'casual',
        result,
        !!(extra && extra.rated),
        extra && extra.reason ? String(extra.reason).slice(0, 64) : null,
        game.whitePlayerId || null,
        game.blackPlayerId || null,
        moves.length,
        JSON.stringify(moves)
      ]
    );
  } catch (e) {
    console.error('archiveOnlineGame', e);
  }
}

app.get('/queue/searching', (_req, res) => {
  res.json({ ok: true, count: rankedSearchCount() });
});

app.get('/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({
      ok: true,
      service: 'bezdna-api',
      prodamusWebhookReady: Boolean(PRODAMUS_SECRET_KEY)
    });
  } catch (e) {
    res.status(500).json({ ok: false, error: 'db_unavailable' });
  }
});

app.get('/archive/stats', async (_req, res) => {
  try {
    const total = await pool.query(`SELECT COUNT(*)::int AS cnt FROM archive_games`);
    const day = await pool.query(`SELECT COUNT(*)::int AS cnt FROM archive_games WHERE played_at >= NOW() - INTERVAL '1 day'`);
    const bySource = await pool.query(`SELECT source, COUNT(*)::int AS cnt FROM archive_games GROUP BY source`);
    res.json({
      ok: true,
      total: total.rows[0]?.cnt || 0,
      lastDay: day.rows[0]?.cnt || 0,
      bySource: bySource.rows
    });
  } catch (e) {
    res.status(500).json({ ok: false, error: 'archive_unavailable' });
  }
});

app.post('/archive/local', rateLimit('archive-local', 40, 60 * 60 * 1000), async (req, res) => {
  try {
    const mode = req.body?.mode === 'pvp' ? 'pvp' : 'ai';
    const result = String(req.body?.result || '');
    if (!['white', 'black', 'draw'].includes(result)) {
      return res.status(400).json({ ok: false, error: 'bad_result' });
    }
    const moves = parseArchiveMoves(req.body?.moves);
    if (!moves) return res.status(400).json({ ok: false, error: 'bad_moves' });
    const replay = replayArchiveMoves(moves);
    if (!replay.ok) return res.status(400).json({ ok: false, error: 'illegal_moves' });
    if (replay.result !== result) return res.status(400).json({ ok: false, error: 'result_mismatch' });
    const aiLevel = mode === 'ai' ? Math.max(1, Math.min(10, Number(req.body?.aiLevel) || 0)) : null;
    const id = uuidv4();
    await pool.query(
      `INSERT INTO archive_games (
        id, source, mode, result, rated, ai_level, moves_count, moves_json
      ) VALUES ($1,'local',$2,$3,false,$4,$5,$6)`,
      [id, mode, result, aiLevel, moves.length, JSON.stringify(moves)]
    );
    res.json({ ok: true, id });
  } catch (e) {
    console.error('archive local', e);
    res.status(500).json({ ok: false, error: 'archive_unavailable' });
  }
});

app.post('/archive/export', async (req, res) => {
  try {
    if (!SUB_ADMIN_KEY || String(req.body?.secret || '') !== SUB_ADMIN_KEY) {
      return res.status(403).json({ ok: false, error: 'forbidden' });
    }
    const limit = Math.min(2000, Math.max(1, Number(req.body?.limit) || 500));
    const offset = Math.max(0, Number(req.body?.offset) || 0);
    const rows = await pool.query(
      `SELECT id, source, mode, result, rated, reason, ai_level, moves_count, moves_json, played_at
       FROM archive_games
       ORDER BY played_at ASC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    res.json({
      ok: true,
      offset,
      count: rows.rows.length,
      games: rows.rows.map((row) => ({
        id: row.id,
        source: row.source,
        mode: row.mode,
        result: row.result,
        rated: row.rated,
        reason: row.reason,
        aiLevel: row.ai_level,
        movesCount: row.moves_count,
        playedAt: row.played_at,
        moves: JSON.parse(row.moves_json || '[]')
      }))
    });
  } catch (e) {
    console.error('archive export', e);
    res.status(500).json({ ok: false, error: 'archive_unavailable' });
  }
});

/** Создать заявку на оплату подписки. claimId уходит в Payform как order_id / customer_extra. */
app.post('/sub/intent', async (req, res) => {
  try {
    const kind = req.body?.kind === 'gift' ? 'gift' : 'self';
    const giftFor = kind === 'gift' ? String(req.body?.giftFor || '').trim().slice(0, 64) : null;
    if (kind === 'gift' && (!giftFor || giftFor.length < 2)) {
      return res.status(400).json({ ok: false, error: 'gift_for_required' });
    }
    const claimId = uuidv4();
    await pool.query(
      `INSERT INTO sub_claims (claim_id, kind, gift_for, status) VALUES ($1, $2, $3, 'pending')`,
      [claimId, kind, giftFor]
    );
    const success = new URL(`${FRONTEND_BASE_URL}/`);
    success.searchParams.set('paid', 'sub');
    success.searchParams.set('claim', claimId);
    if (kind === 'gift' && giftFor) {
      success.searchParams.set('gift', '1');
      success.searchParams.set('for', giftFor);
    }
    // Официальный путь Prodamus: поддомен .payform.ru + do=pay + products + order_id
    // (help.prodamus.ru). Готовая paymentLinkId-ссылка в webhook теряла заявку.
    // Старый режим только если USE_PAYMENT_LINK=1 (на Render сейчас лучше не включать).
    const usePaymentLink = (process.env.USE_PAYMENT_LINK || '').trim() === '1' && SUB_PAYMENT_LINK_ID;
    let payUrl;
    if (usePaymentLink) {
      const pay = new URL('https://link.payform.ru/');
      pay.searchParams.set('paymentLinkId', SUB_PAYMENT_LINK_ID);
      pay.searchParams.set('order_id', claimId);
      pay.searchParams.set('customer_extra', claimId);
      pay.searchParams.set('urlSuccess', success.toString());
      pay.searchParams.set('urlReturn', `${FRONTEND_BASE_URL}/`);
      payUrl = pay.toString();
    } else {
      const pay = new URL(`${PRODAMUS_FORM_BASE}/`);
      pay.searchParams.set('do', 'pay');
      pay.searchParams.set('order_id', claimId);
      pay.searchParams.set('customer_extra', claimId);
      pay.searchParams.set('products[0][name]', SUB_PRODUCT_NAME);
      pay.searchParams.set('products[0][price]', String(SUB_EXPECTED_SUM));
      pay.searchParams.set('products[0][quantity]', '1');
      pay.searchParams.set('urlSuccess', success.toString());
      pay.searchParams.set('urlReturn', `${FRONTEND_BASE_URL}/`);
      payUrl = pay.toString();
    }
    res.json({
      ok: true,
      claimId,
      kind,
      giftFor,
      payUrl,
      expectedSum: SUB_EXPECTED_SUM
    });
  } catch (e) {
    console.error('sub/intent', e);
    res.status(500).json({ ok: false, error: 'server' });
  }
});

/** Статус заявки: pending | paid. Премиум на клиенте только при paid + until в будущем. */
app.get('/sub/status/:claimId', async (req, res) => {
  try {
    const claimId = String(req.params.claimId || '').trim().toLowerCase();
    if (!/^[a-f0-9-]{36}$/.test(claimId)) {
      return res.status(400).json({ ok: false, error: 'bad_claim' });
    }
    const r = await pool.query(
      `SELECT claim_id, kind, gift_for, status, until_ms, order_id FROM sub_claims WHERE claim_id = $1`,
      [claimId]
    );
    if (!r.rows[0]) return res.status(404).json({ ok: false, error: 'not_found' });
    const row = r.rows[0];
    const until = Number(row.until_ms) || 0;
    const paid = row.status === 'paid' && until > Date.now();
    res.json({
      ok: true,
      claimId: row.claim_id,
      kind: row.kind,
      giftFor: row.gift_for,
      status: paid ? 'paid' : row.status === 'paid' ? 'expired' : 'pending',
      until: paid ? until : 0,
      orderId: row.order_id || null
    });
  } catch (e) {
    console.error('sub/status', e);
    res.status(500).json({ ok: false, error: 'server' });
  }
});

function paidClaimPayload(row) {
  const until = Number(row.until_ms) || 0;
  const paid = row.status === 'paid' && until > Date.now();
  return {
    ok: true,
    claimId: row.claim_id,
    kind: row.kind,
    giftFor: row.gift_for,
    status: paid ? 'paid' : row.status === 'paid' ? 'expired' : 'pending',
    until: paid ? until : 0,
    orderId: row.order_id || null
  };
}

async function findPaidClaimForPlayer(playerId) {
  const own = await pool.query(
    `SELECT claim_id, kind, gift_for, status, until_ms, order_id, player_id
     FROM sub_claims
     WHERE player_id = $1 AND status = 'paid' AND until_ms > $2
     ORDER BY until_ms DESC
     LIMIT 1`,
    [playerId, Date.now()]
  );
  if (own.rows[0]) return own.rows[0];
  const linked = await pool.query(
    `SELECT c.claim_id, c.kind, c.gift_for, c.status, c.until_ms, c.order_id, c.player_id
     FROM tournament_entries e
     JOIN sub_claims c ON c.claim_id = e.claim_id
     WHERE e.player_id = $1 AND c.status = 'paid' AND c.until_ms > $2
     ORDER BY c.until_ms DESC
     LIMIT 1`,
    [playerId, Date.now()]
  );
  return linked.rows[0] || null;
}

async function bindClaimToPlayer(playerId, claimId) {
  const cur = await pool.query(
    `SELECT claim_id, player_id, status, until_ms FROM sub_claims WHERE claim_id = $1`,
    [claimId]
  );
  const row = cur.rows[0];
  if (!row) return { ok: false, error: 'not_found' };
  const until = Number(row.until_ms) || 0;
  if (row.status !== 'paid' || !(until > Date.now())) return { ok: false, error: 'subscription_required' };
  if (row.player_id && row.player_id !== playerId) return { ok: false, error: 'claim_used' };
  if (!row.player_id) {
    await pool.query(
      `UPDATE sub_claims SET player_id = $2, updated_at = NOW() WHERE claim_id = $1 AND player_id IS NULL`,
      [claimId, playerId]
    );
  }
  return { ok: true, until };
}

/** Оплаченный год этого аккаунта: своя привязка или заявка, с которой он записан в турнир. */
app.get('/sub/mine', async (req, res) => {
  try {
    const player = await playerFromAccessToken(req);
    if (!player) return res.status(401).json({ ok: false, error: 'login_required' });
    const row = await findPaidClaimForPlayer(player.id);
    if (!row) return res.json({ ok: true, status: 'none', until: 0, claimId: null });
    if (!row.player_id) {
      try { await bindClaimToPlayer(player.id, row.claim_id); } catch (e) {}
    }
    res.json(paidClaimPayload(row));
  } catch (e) {
    console.error('sub/mine', e);
    res.status(500).json({ ok: false, error: 'server' });
  }
});

/** Привязать уже оплаченную заявку к вошедшему аккаунту, чтобы год не терялся вместе с памятью браузера. */
app.post('/sub/attach', async (req, res) => {
  try {
    const player = await playerFromAccessToken(req);
    if (!player) return res.status(401).json({ ok: false, error: 'login_required' });
    const claimId = String(req.body?.claimId || '').trim().toLowerCase();
    if (!/^[a-f0-9-]{36}$/.test(claimId)) {
      return res.status(400).json({ ok: false, error: 'bad_claim' });
    }
    const bound = await bindClaimToPlayer(player.id, claimId);
    if (!bound.ok) {
      const code = bound.error === 'not_found' ? 404 : bound.error === 'claim_used' ? 409 : 403;
      return res.status(code).json({ ok: false, error: bound.error });
    }
    res.json({ ok: true, claimId, until: bound.until });
  } catch (e) {
    console.error('sub/attach', e);
    res.status(500).json({ ok: false, error: 'server' });
  }
});

/**
 * Webhook Prodamus/Payform.
 * Подтверждение оплаты — только urlNotification с валидной подписью Sign,
 * не редирект urlSuccess (help.prodamus.ru).
 */
app.post('/pay/prodamus', prodamusUpload.none(), async (req, res) => {
  try {
    if (!PRODAMUS_SECRET_KEY) {
      console.error('PRODAMUS_SECRET_KEY missing — webhook rejected');
      return res.status(503).send('secret_not_configured');
    }
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    if (!Object.keys(body).length) {
      return res.status(400).send('empty_body');
    }
    const sign = pickHeader(req, 'Sign') || pickHeader(req, 'sign');
    if (!prodamusVerifySign(body, PRODAMUS_SECRET_KEY, sign)) {
      console.warn('prodamus sign invalid');
      return res.status(400).send('signature_incorrect');
    }
    const status = String(body.payment_status || body.Payment_status || '').toLowerCase();
    if (status && status !== 'success') {
      return res.status(200).send('ignored_status');
    }
    const sum = parseMoney(body.sum || body.Sum);
    if (Number.isFinite(SUB_EXPECTED_SUM) && SUB_EXPECTED_SUM > 0 && Number.isFinite(sum)) {
      if (Math.abs(sum - SUB_EXPECTED_SUM) > 0.01) {
        console.warn('prodamus sum mismatch', sum, SUB_EXPECTED_SUM);
        return res.status(400).send('sum_mismatch');
      }
    }
    const orderId = String(body.order_id || body.Order_id || '').trim() || null;
    const orderNum = String(body.order_num || body.Order_num || '').trim() || null;
    const sumPaid = String(body.sum || body.Sum || '');
    const claimIds = extractClaimIdsFromWebhook(body);
    const linkOrder = orderId || orderNum || null;

    let result = { ok: false, error: 'unknown_claim' };

    // Уже привязали этот заказ Payform раньше (повтор webhook).
    if (linkOrder) {
      const prev = await pool.query(
        `SELECT claim_id FROM sub_claims WHERE order_id = $1 LIMIT 1`,
        [linkOrder]
      );
      if (prev.rows[0]) {
        result = await markClaimPaid(prev.rows[0].claim_id, linkOrder, sumPaid);
      }
    }

    // Заявка с сайта: customer_extra / order_id из нашей ссылки.
    if (!result.ok) {
      for (const claimId of claimIds) {
        result = await markClaimPaid(claimId, linkOrder, sumPaid);
        if (result.ok) break;
      }
    }

    // Оплата по «голой» платёжной ссылке Payform без заявки — создаём год по факту оплаты.
    if (!result.ok) {
      const newClaim = uuidv4();
      await pool.query(
        `INSERT INTO sub_claims (claim_id, kind, gift_for, status) VALUES ($1, 'self', null, 'pending')`,
        [newClaim]
      );
      result = await markClaimPaid(newClaim, linkOrder, sumPaid);
      if (!result.ok) {
        console.warn('prodamus: create claim failed', result.error, linkOrder);
        return res.status(400).send(result.error || 'claim_error');
      }
      console.log('prodamus: created claim from payment link', newClaim, linkOrder);
    }
    return res.status(200).send('success');
  } catch (e) {
    console.error('pay/prodamus', e);
    return res.status(500).send('server_error');
  }
});

/** Найти заявку по order_id Payform (если платили без кнопки на сайте). */
app.get('/sub/by-order/:orderId', async (req, res) => {
  try {
    const orderId = String(req.params.orderId || '').trim();
    if (!orderId || orderId.length < 8 || orderId.length > 80) {
      return res.status(400).json({ ok: false, error: 'bad_order' });
    }
    const r = await pool.query(
      `SELECT claim_id, kind, gift_for, status, until_ms, order_id FROM sub_claims WHERE order_id = $1 LIMIT 1`,
      [orderId]
    );
    if (!r.rows[0]) return res.status(404).json({ ok: false, error: 'not_found' });
    const row = r.rows[0];
    const until = Number(row.until_ms) || 0;
    const paid = row.status === 'paid' && until > Date.now();
    res.json({
      ok: true,
      claimId: row.claim_id,
      kind: row.kind,
      giftFor: row.gift_for,
      status: paid ? 'paid' : row.status === 'paid' ? 'expired' : 'pending',
      until: paid ? until : 0,
      orderId: row.order_id || null
    });
  } catch (e) {
    console.error('sub/by-order', e);
    res.status(500).json({ ok: false, error: 'server' });
  }
});

/** Ручная выдача года (только с SUB_ADMIN_KEY). */
app.post('/sub/admin-grant', async (req, res) => {
  try {
    if (!SUB_ADMIN_KEY || String(req.body?.secret || '') !== SUB_ADMIN_KEY) {
      return res.status(403).json({ ok: false, error: 'forbidden' });
    }
    let claimId = String(req.body?.claimId || '').trim().toLowerCase();
    const kind = req.body?.kind === 'gift' ? 'gift' : 'self';
    const giftFor = kind === 'gift' ? String(req.body?.giftFor || '').trim().slice(0, 64) : null;
    if (!claimId) {
      claimId = uuidv4();
      await pool.query(
        `INSERT INTO sub_claims (claim_id, kind, gift_for, status) VALUES ($1, $2, $3, 'pending')`,
        [claimId, kind, giftFor]
      );
    }
    const result = await markClaimPaid(claimId, `admin-${Date.now()}`, String(SUB_EXPECTED_SUM));
    if (!result.ok) return res.status(400).json({ ok: false, error: result.error });
    res.json({ ok: true, claimId, until: result.until });
  } catch (e) {
    console.error('sub/admin-grant', e);
    res.status(500).json({ ok: false, error: 'server' });
  }
});

function onlineNowCount() {
  try {
    return buildOnlinePlayersList().length;
  } catch (e) {
    return 0;
  }
}

async function readVisitStats(client) {
  const db = client || pool;
  const monthKey = currentMonthKey();
  const r = await db.query('SELECT total, month_key, month_count FROM site_stats WHERE id = 1');
  if (!r.rows[0]) {
    return { total: VISIT_TOTAL_SEED, month: 0, online: onlineNowCount() };
  }
  let monthCount = Number(r.rows[0].month_count) || 0;
  if (r.rows[0].month_key !== monthKey) {
    await db.query('UPDATE site_stats SET month_key = $1, month_count = 0 WHERE id = 1', [monthKey]);
    monthCount = 0;
  }
  return {
    total: Number(r.rows[0].total) || 0,
    month: monthCount,
    online: onlineNowCount()
  };
}

app.get('/tournament', async (req, res) => {
  try {
    const player = await playerFromAccessToken(req);
    res.json(await readTournamentTable(player && player.id));
  } catch (e) {
    console.error('tournament', e);
    res.status(500).json({ ok: false, error: 'server' });
  }
});

app.post('/tournament/join', rateLimit('tournament-join', 12, 60 * 60 * 1000), async (req, res) => {
  try {
    const player = await playerFromAccessToken(req);
    if (!player) return res.status(401).json({ ok: false, error: 'login_required' });
    if (!(player.email && String(player.email).trim() && player.email_verified)) {
      return res.status(403).json({ ok: false, error: 'email_required' });
    }
    const claimId = String(req.body?.claimId || '').trim().toLowerCase();
    if (!/^[a-f0-9-]{36}$/.test(claimId)) {
      return res.status(400).json({ ok: false, error: 'subscription_required' });
    }
    const claim = await pool.query(
      `SELECT status, until_ms FROM sub_claims WHERE claim_id = $1`,
      [claimId]
    );
    const row = claim.rows[0];
    const until = row ? Number(row.until_ms) || 0 : 0;
    if (!row || row.status !== 'paid' || !(until > Date.now())) {
      return res.status(403).json({ ok: false, error: 'subscription_required' });
    }
    const existing = await pool.query(
      `SELECT player_id FROM tournament_entries WHERE tournament_id = $1 AND player_id = $2`,
      [FIRST_TOURNAMENT_ID, player.id]
    );
    if (!existing.rows[0]) {
      const claimUsed = await pool.query(
        `SELECT player_id FROM tournament_entries WHERE tournament_id = $1 AND claim_id = $2`,
        [FIRST_TOURNAMENT_ID, claimId]
      );
      if (claimUsed.rows[0] && claimUsed.rows[0].player_id !== player.id) {
        return res.status(409).json({ ok: false, error: 'claim_used' });
      }
      await pool.query(
        `INSERT INTO tournament_entries (tournament_id, player_id, username, claim_id)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (tournament_id, player_id) DO NOTHING`,
        [FIRST_TOURNAMENT_ID, player.id, player.username, claimId]
      );
      try { await bindClaimToPlayer(player.id, claimId); } catch (e) {}
    }
    const table = await readTournamentTable(player.id);
    res.json({ ...table, joined: true });
  } catch (e) {
    console.error('tournament/join', e);
    res.status(500).json({ ok: false, error: 'server' });
  }
});

app.get('/stats/visit', async (_req, res) => {
  try {
    res.json(await readVisitStats());
  } catch (e) {
    res.status(500).json({ error: 'server' });
  }
});

app.post('/stats/visit', async (req, res) => {
  const deviceId = String(req.body?.deviceId || '').trim().slice(0, 80);
  if (!/^[a-zA-Z0-9_-]{8,80}$/.test(deviceId)) {
    return res.status(400).json({ error: 'bad_device' });
  }
  const client = await pool.connect();
  try {
    const monthKey = currentMonthKey();
    const now = new Date();
    await client.query('BEGIN');
    const dev = await client.query(
      'SELECT last_at FROM site_visit_devices WHERE device_id = $1 FOR UPDATE',
      [deviceId]
    );
    let counted = true;
    if (dev.rows[0]) {
      const last = new Date(dev.rows[0].last_at).getTime();
      if (Number.isFinite(last) && now.getTime() - last < VISIT_COOLDOWN_MS) counted = false;
    }
    if (counted) {
      await client.query(
        `INSERT INTO site_visit_devices (device_id, last_at) VALUES ($1, $2)
         ON CONFLICT (device_id) DO UPDATE SET last_at = EXCLUDED.last_at`,
        [deviceId, now.toISOString()]
      );
      await client.query(
        `UPDATE site_stats
         SET total = total + 1,
             month_count = CASE WHEN month_key = $1 THEN month_count + 1 ELSE 1 END,
             month_key = $1
         WHERE id = 1`,
        [monthKey]
      );
    } else {
      await client.query(
        `UPDATE site_stats SET month_key = $1, month_count = 0 WHERE id = 1 AND month_key <> $1`,
        [monthKey]
      );
    }
    const stats = await readVisitStats(client);
    await client.query('COMMIT');
    res.json({ ...stats, counted });
  } catch (e) {
    try { await client.query('ROLLBACK'); } catch (_) {}
    console.error('visit stats:', e.message);
    res.status(500).json({ error: 'server' });
  } finally {
    client.release();
  }
});

app.get('/battleship/profile/:playerId', async (req, res) => {
  try {
    const playerId = String(req.params.playerId || '').trim();
    if (!BB_PLAYER_ID_RE.test(playerId)) {
      return res.status(400).json({ error: 'invalid_player_id' });
    }
    const secret = String(req.headers['x-bezdna-profile-secret'] || '');
    const access = await battleshipSecretOk(playerId, secret);
    if (!access.ok) return res.status(401).json({ error: 'profile_secret_required' });
    const r = await pool.query(
      `SELECT data, updated_at FROM battleship_profiles WHERE player_id = $1 LIMIT 1`,
      [playerId]
    );
    if (!r.rows.length) {
      return res.json({ profiles: null, updatedAt: null });
    }
    const data = r.rows[0].data || {};
    res.json({
      profiles: sanitizeBattleshipProfiles(data),
      updatedAt: r.rows[0].updated_at
    });
  } catch (e) {
    res.status(500).json({ error: 'server' });
  }
});

app.put('/battleship/profile/:playerId', async (req, res) => {
  try {
    const playerId = String(req.params.playerId || '').trim();
    if (!BB_PLAYER_ID_RE.test(playerId)) {
      return res.status(400).json({ error: 'invalid_player_id' });
    }
    const incoming = sanitizeBattleshipProfiles(req.body);
    const secret = String(req.headers['x-bezdna-profile-secret'] || '');
    const access = await battleshipSecretOk(playerId, secret);
    if (!access.ok) return res.status(401).json({ error: 'profile_secret_required' });
    const existing = await pool.query(
      `SELECT data, profile_secret_hash FROM battleship_profiles WHERE player_id = $1 LIMIT 1`,
      [playerId]
    );
    const merged = existing.rows.length
      ? mergeBattleshipProfiles(incoming, sanitizeBattleshipProfiles(existing.rows[0].data))
      : incoming;
    let issuedSecret = null;
    let secretHash = existing.rows[0] && existing.rows[0].profile_secret_hash;
    if (!secretHash) {
      issuedSecret = newGuestSecret();
      secretHash = await bcrypt.hash(issuedSecret, 10);
    }
    await pool.query(
      `INSERT INTO battleship_profiles (player_id, data, profile_secret_hash, updated_at)
       VALUES ($1, $2::jsonb, $3, NOW())
       ON CONFLICT (player_id)
       DO UPDATE SET data = EXCLUDED.data, profile_secret_hash = COALESCE(battleship_profiles.profile_secret_hash, EXCLUDED.profile_secret_hash), updated_at = NOW()`,
      [playerId, JSON.stringify(merged), secretHash]
    );
    res.json({ ok: true, profiles: merged, ...(issuedSecret ? { profileSecret: issuedSecret } : {}) });
  } catch (e) {
    res.status(500).json({ error: 'server' });
  }
});

app.get('/auth/username-available', async (req, res) => {
  try {
    const raw = normalizeUsername(req.query.u || '');
    if (raw.length < 2) return res.json({ available: false, reason: 'short' });
    const r = await pool.query(
      `SELECT 1 FROM players WHERE LOWER(TRIM(username)) = LOWER(TRIM($1)) LIMIT 1`,
      [raw]
    );
    res.json({ available: r.rows.length === 0 });
  } catch (e) {
    res.status(500).json({ error: 'server' });
  }
});

app.post('/auth/register', rateLimit('register', 8, 60 * 60 * 1000), async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const password = String(req.body?.password || '');
    const username = normalizeUsername(req.body?.username);
    if (!isValidEmail(email)) return res.status(400).json({ error: 'invalid_email' });
    if (password.length < 8) return res.status(400).json({ error: 'password_short' });
    if (username.length < 2) return res.status(400).json({ error: 'username_short' });

    const emailUsed = await pool.query(
      `SELECT 1 FROM players WHERE LOWER(TRIM(email)) = $1 LIMIT 1`,
      [email]
    );
    if (emailUsed.rows.length) {
      await bcrypt.hash(password, 10);
      const mail = await sendExistingAccountEmail(email);
      return res.json({ ok: true, emailSent: mail.sent });
    }

    const taken = await pool.query(
      `SELECT 1 FROM players WHERE LOWER(TRIM(username)) = LOWER(TRIM($1)) LIMIT 1`,
      [username]
    );
    if (taken.rows.length) return res.status(409).json({ error: 'username_taken' });

    const playerId = uuidv4();
    const password_hash = await bcrypt.hash(password, 10);
    const verification_token = crypto.randomBytes(32).toString('hex');
    const verification_expires_at = new Date(Date.now() + 48 * 60 * 60 * 1000);

    try {
      await pool.query(
        `INSERT INTO players(
          id, username, email, password_hash, email_verified,
          verification_token, verification_expires_at
        ) VALUES ($1,$2,$3,$4,false,$5,$6)`,
        [playerId, username, email, password_hash, verification_token, verification_expires_at]
      );
    } catch (e) {
      if (e.code === '23505') {
        const emailAgain = await pool.query(
          `SELECT 1 FROM players WHERE LOWER(TRIM(email)) = $1 LIMIT 1`,
          [email]
        );
        if (emailAgain.rows.length) {
          const mail = await sendExistingAccountEmail(email);
          return res.json({ ok: true, emailSent: mail.sent });
        }
        return res.status(409).json({ error: 'username_taken' });
      }
      throw e;
    }

    const mail = await sendVerificationEmail(email, verification_token);
    res.json({
      ok: true,
      emailSent: mail.sent
    });
  } catch (e) {
    console.error('register', e);
    res.status(500).json({ error: 'server' });
  }
});

app.post('/auth/login', rateLimit('login', 12, 15 * 60 * 1000), async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const password = String(req.body?.password || '');
    if (!email || !password) return res.status(400).json({ error: 'bad_request' });
    const p = await pool.query(
      `SELECT * FROM players WHERE LOWER(TRIM(email)) = $1 LIMIT 1`,
      [email]
    );
    const row = p.rows[0];
    if (!row || !row.password_hash) return res.status(401).json({ error: 'invalid_credentials' });
    const ok = await bcrypt.compare(password, row.password_hash);
    if (!ok) return res.status(401).json({ error: 'invalid_credentials' });
    const token = signAccessToken(row.id);
    res.json({
      ok: true,
      token,
      playerId: row.id,
      username: row.username,
      emailVerified: !!row.email_verified,
      rating: row.rating,
      peakRating: row.peak_rating,
      calibrationRemaining: row.calibration_games_remaining
    });
  } catch (e) {
    console.error('login', e);
    res.status(500).json({ error: 'server' });
  }
});

app.post('/auth/verify-email', async (req, res) => {
  try {
    const token = String(req.body?.token || '').trim();
    if (!token || token.length < 10) return res.status(400).json({ error: 'bad_token' });
    const r = await pool.query(
      `UPDATE players
       SET email_verified = true, verification_token = NULL, verification_expires_at = NULL, updated_at = NOW()
       WHERE verification_token = $1 AND verification_expires_at > NOW()
       RETURNING id, username, rating, peak_rating, calibration_games_remaining, email_verified`,
      [token]
    );
    if (!r.rows.length) return res.status(400).json({ error: 'invalid_or_expired' });
    const row = r.rows[0];
    const tokenJwt = signAccessToken(row.id);
    res.json({
      ok: true,
      token: tokenJwt,
      playerId: row.id,
      username: row.username,
      emailVerified: true,
      rating: row.rating,
      peakRating: row.peak_rating,
      calibrationRemaining: row.calibration_games_remaining
    });
  } catch (e) {
    console.error('verify-email', e);
    res.status(500).json({ error: 'server' });
  }
});

app.post('/auth/forgot-password', rateLimit('forgot', 5, 60 * 60 * 1000), async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    if (!isValidEmail(email)) return res.status(400).json({ error: 'invalid_email' });
    const p = await pool.query(
      `SELECT id FROM players WHERE LOWER(TRIM(email)) = $1 AND password_hash IS NOT NULL LIMIT 1`,
      [email]
    );
    const row = p.rows[0];
    if (row) {
      const reset_token = crypto.randomBytes(32).toString('hex');
      const reset_expires_at = new Date(Date.now() + 2 * 60 * 60 * 1000);
      await pool.query(
        `UPDATE players SET reset_token = $2, reset_expires_at = $3, updated_at = NOW() WHERE id = $1`,
        [row.id, reset_token, reset_expires_at]
      );
      await sendPasswordResetEmail(email, reset_token);
    }
    res.json({ ok: true });
  } catch (e) {
    console.error('forgot-password', e);
    res.status(500).json({ error: 'server' });
  }
});

app.post('/auth/reset-password', rateLimit('reset', 8, 60 * 60 * 1000), async (req, res) => {
  try {
    const token = String(req.body?.token || '').trim();
    const password = String(req.body?.password || '');
    if (!token || token.length < 10) return res.status(400).json({ error: 'bad_token' });
    if (password.length < 8) return res.status(400).json({ error: 'password_short' });
    const password_hash = await bcrypt.hash(password, 10);
    const r = await pool.query(
      `UPDATE players
       SET password_hash = $2, reset_token = NULL, reset_expires_at = NULL, updated_at = NOW()
       WHERE reset_token = $1 AND reset_expires_at > NOW()
       RETURNING id, username, email, rating, peak_rating, calibration_games_remaining, email_verified`,
      [token, password_hash]
    );
    if (!r.rows.length) return res.status(400).json({ error: 'invalid_or_expired' });
    const row = r.rows[0];
    res.json({
      ok: true,
      token: signAccessToken(row.id),
      playerId: row.id,
      username: row.username,
      email: row.email,
      emailVerified: !!row.email_verified,
      rating: row.rating,
      peakRating: row.peak_rating,
      calibrationRemaining: row.calibration_games_remaining
    });
  } catch (e) {
    console.error('reset-password', e);
    res.status(500).json({ error: 'server' });
  }
});

app.post('/auth/resend-verification', rateLimit('resend', 5, 60 * 60 * 1000), async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    if (!isValidEmail(email)) return res.status(400).json({ error: 'invalid_email' });
    const p = await pool.query(
      `SELECT id, email_verified FROM players WHERE LOWER(TRIM(email)) = $1 LIMIT 1`,
      [email]
    );
    const row = p.rows[0];
    if (!row) return res.json({ ok: true });
    if (row.email_verified) return res.json({ ok: true });
    const verification_token = crypto.randomBytes(32).toString('hex');
    const verification_expires_at = new Date(Date.now() + 48 * 60 * 60 * 1000);
    await pool.query(
      `UPDATE players SET verification_token = $2, verification_expires_at = $3, updated_at = NOW() WHERE id = $1`,
      [row.id, verification_token, verification_expires_at]
    );
    await sendVerificationEmail(email, verification_token);
    res.json({ ok: true });
  } catch (e) {
    console.error('resend', e);
    res.status(500).json({ error: 'server' });
  }
});

io.on('connection', (socket) => {
  socket.on('register', async (payload) => {
    try {
      let playerId;
      let normalized;
      let issuedGuestSecret = null;

      if (payload && payload.authToken) {
        let decoded;
        try {
          decoded = jwt.verify(payload.authToken, JWT_SECRET);
        } catch (_) {
          socket.emit('error_message', { message: 'Нужен вход: токен устарел или недействителен' });
          return;
        }
        playerId = decoded.sub;
        const p = await pool.query(`SELECT * FROM players WHERE id = $1`, [playerId]);
        if (!p.rows.length) {
          socket.emit('error_message', { message: 'Аккаунт не найден' });
          return;
        }
        normalized = String(p.rows[0].username || '').trim().slice(0, 30);
        if (!normalized) {
          socket.emit('error_message', { message: 'Пустой ник в профиле' });
          return;
        }
      } else {
        playerId = String(payload?.playerId || '').trim();
        const username = payload?.username;
        if (!playerId || !username) {
          socket.emit('error_message', { message: 'playerId и username обязательны' });
          return;
        }
        if (!GUEST_ID_RE.test(playerId)) {
          socket.emit('error_message', { message: 'Этот игрок входит через аккаунт. Войдите с почтой и паролем.' });
          return;
        }
        normalized = String(username).trim().slice(0, 30);
        if (!normalized) {
          socket.emit('error_message', { message: 'Никнейм пустой' });
          return;
        }
        const guestSecret = String(payload?.guestSecret || '');
        try {
          const existing = await pool.query(
            `SELECT id, email, password_hash, guest_secret_hash FROM players WHERE id = $1`,
            [playerId]
          );
          const row = existing.rows[0];
          if (row && isAccountPlayer(row)) {
            socket.emit('error_message', { message: 'Этот игрок входит через аккаунт. Войдите с почтой и паролем.' });
            return;
          }
          if (row && row.guest_secret_hash) {
            const secretOk = guestSecret && await bcrypt.compare(guestSecret, row.guest_secret_hash);
            if (!secretOk) {
              socket.emit('error_message', { message: 'Гостевой вход не подтверждён. Обновите страницу.' });
              return;
            }
            await pool.query(
              `UPDATE players SET username = $2, updated_at = NOW()
               WHERE id = $1 AND password_hash IS NULL AND (email IS NULL OR TRIM(email) = '')`,
              [playerId, normalized]
            );
          } else {
            issuedGuestSecret = newGuestSecret();
            const guestHash = await bcrypt.hash(issuedGuestSecret, 10);
            if (row) {
              const claimed = await pool.query(
                `UPDATE players
                 SET username = $2, guest_secret_hash = $3, updated_at = NOW()
                 WHERE id = $1 AND guest_secret_hash IS NULL AND password_hash IS NULL
                   AND (email IS NULL OR TRIM(email) = '')
                 RETURNING id`,
                [playerId, normalized, guestHash]
              );
              if (!claimed.rows.length) {
                socket.emit('error_message', { message: 'Гостевой вход не подтверждён. Обновите страницу.' });
                return;
              }
            } else {
              await pool.query(
                `INSERT INTO players(id, username, guest_secret_hash) VALUES ($1, $2, $3)`,
                [playerId, normalized, guestHash]
              );
            }
          }
        } catch (err) {
          if (err.code === '23505') {
            socket.emit('error_message', {
              message: 'Этот ник уже занят. Выберите другой или войдите в аккаунт.'
            });
            return;
          }
          throw err;
        }
      }

      socketToPlayer.set(socket.id, playerId);
      playerToSocket.set(playerId, socket.id);
      usernameToPlayer.set(normalized.toLowerCase(), playerId);
      playerIdToUsername.set(playerId, normalized);

      const p = await pool.query(`SELECT * FROM players WHERE id = $1`, [playerId]);
      const row = p.rows[0];
      socket.emit('registered', {
        playerId: row.id,
        username: row.username,
        rating: row.rating,
        calibrationRemaining: row.calibration_games_remaining,
        title: rankTitle(row.rating),
        emailVerified: !!(row.email && String(row.email).trim() && row.email_verified),
        ...(issuedGuestSecret ? { guestSecret: issuedGuestSecret } : {})
      });
      emitOnlinePlayersToAll();
      markPlayerBack(socket, playerId);
    } catch (e) {
      socket.emit('error_message', { message: 'Ошибка регистрации' });
    }
  });

  socket.on('request_online_players', () => {
    socket.emit('online_players', { players: buildOnlinePlayersList() });
  });

  socket.on('request_search_queue', () => {
    socket.emit('search_queue', { count: rankedSearchCount() });
  });

  socket.on('queue_join', async ({ mode = 'ranked', skinId } = {}) => {
    try {
      const playerId = socketToPlayer.get(socket.id);
      if (!playerId) return socket.emit('error_message', { message: 'Сначала register' });

      clearQueueForPlayer(playerId);
      const pRes = await pool.query(
        `SELECT id, rating, email, email_verified FROM players WHERE id = $1`,
        [playerId]
      );
      if (!pRes.rows.length) return socket.emit('error_message', { message: 'Игрок не найден' });
      const prow = pRes.rows[0];
      if (mode === 'ranked') {
        const hasAccount = !!(prow.email && String(prow.email).trim());
        if (!hasAccount) {
          return socket.emit('error_message', {
            message: 'Рейтинг только с аккаунтом. Войдите или зарегистрируйтесь. С другом можно играть по нику.'
          });
        }
        if (!prow.email_verified) {
          return socket.emit('error_message', {
            message: 'Рейтинговый подбор только после подтверждения email. Проверьте почту или нажмите «Выслать ссылку снова».'
          });
        }
      }

      await rememberPlayerSkin(playerId, skinId);

      queue.push({
        socketId: socket.id,
        playerId,
        mode,
        joinedAt: Date.now(),
        rating: pRes.rows[0].rating
      });
      socket.emit('queue_status', { inQueue: true, size: queue.length });
      emitSearchQueueToAll();

      const pair = findMatchmakingPair();
      if (!pair) return;

      const [a, b] = pair;
      if (a.mode === 'ranked' && b.mode === 'ranked') {
        const allowed = await canPlayRated(a.playerId, b.playerId);
        if (!allowed) {
          io.to(a.socketId).emit('error_message', { message: 'Лимит рейтинговых игр с этим соперником на сегодня достигнут' });
          io.to(b.socketId).emit('error_message', { message: 'Лимит рейтинговых игр с этим соперником на сегодня достигнут' });
          emitSearchQueueToAll();
          return;
        }
      }

      const white = Math.random() < 0.5 ? a : b;
      const black = white === a ? b : a;
      await createRoomAndNotifyPlayers({
        whitePlayerId: white.playerId,
        blackPlayerId: black.playerId,
        whiteSocketId: white.socketId,
        blackSocketId: black.socketId,
        mode: a.mode === 'ranked' && b.mode === 'ranked' ? 'ranked' : 'casual'
      });
      emitSearchQueueToAll();
    } catch (e) {
      socket.emit('error_message', { message: 'Ошибка queue_join' });
    }
  });

  socket.on('queue_leave', () => {
    const playerId = socketToPlayer.get(socket.id);
    if (!playerId) return;
    clearQueueForPlayer(playerId);
    socket.emit('queue_status', { inQueue: false, size: queue.length });
    emitSearchQueueToAll();
  });

  socket.on('invite_by_nick', async ({ targetNickname, skinId }) => {
    try {
      const fromPlayerId = socketToPlayer.get(socket.id);
      if (!fromPlayerId) return socket.emit('invite_result', { status: 'error', message: 'Сначала register' });
      await rememberPlayerSkin(fromPlayerId, skinId);

      const target = String(targetNickname || '').trim().toLowerCase();
      if (!target) return socket.emit('invite_result', { status: 'error', message: 'Укажите ник' });

      const toPlayerId = usernameToPlayer.get(target);
      if (!toPlayerId) return socket.emit('invite_result', { status: 'not_found' });
      if (toPlayerId === fromPlayerId) return socket.emit('invite_result', { status: 'error', message: 'Нельзя пригласить себя' });

      const toSocketId = playerToSocket.get(toPlayerId);
      if (!toSocketId) return socket.emit('invite_result', { status: 'not_found' });

      clearQueueForPlayer(fromPlayerId);
      clearQueueForPlayer(toPlayerId);
      emitSearchQueueToAll();

      const inviteId = uuidv4();
      pendingInvites.set(inviteId, {
        fromPlayerId,
        toPlayerId,
        createdAt: Date.now()
      });

      const fromPlayer = await pool.query(`SELECT username FROM players WHERE id = $1`, [fromPlayerId]);
      const fromNickname = fromPlayer.rows[0]?.username || 'Игрок';

      io.to(toSocketId).emit('invite_received', { inviteId, fromNickname });
      socket.emit('invite_result', { status: 'sent', targetNickname });

      setTimeout(() => {
        const inv = pendingInvites.get(inviteId);
        if (!inv) return;
        pendingInvites.delete(inviteId);
        const fromSock = playerToSocket.get(inv.fromPlayerId);
        if (fromSock) io.to(fromSock).emit('invite_result', { status: 'expired' });
      }, 60000);
    } catch (e) {
      socket.emit('invite_result', { status: 'error', message: 'Ошибка приглашения' });
    }
  });

  socket.on('invite_response', async ({ inviteId, accept, skinId }) => {
    const invite = pendingInvites.get(inviteId);
    if (!invite) return;

    const responderId = socketToPlayer.get(socket.id);
    if (!responderId || responderId !== invite.toPlayerId) return;

    pendingInvites.delete(inviteId);
    const inviterSocketId = playerToSocket.get(invite.fromPlayerId);
    if (!inviterSocketId) return;

    if (!accept) {
      io.to(inviterSocketId).emit('invite_result', { status: 'declined' });
      return;
    }

    await rememberPlayerSkin(responderId, skinId);
    const inviterIsWhite = Math.random() < 0.5;
    await createRoomAndNotifyPlayers({
      whitePlayerId: inviterIsWhite ? invite.fromPlayerId : invite.toPlayerId,
      blackPlayerId: inviterIsWhite ? invite.toPlayerId : invite.fromPlayerId,
      whiteSocketId: inviterIsWhite ? inviterSocketId : socket.id,
      blackSocketId: inviterIsWhite ? socket.id : inviterSocketId,
      mode: 'private'
    });
    io.to(inviterSocketId).emit('invite_result', { status: 'accepted' });
  });

  function emitDrawState(game) {
    if (!game || !game.roomId) return;
    io.to(game.roomId).emit('draw_state', {
      roomId: game.roomId,
      by: game.drawOfferBy || null,
      waitWhite: !!game.drawWaitWhite,
      waitBlack: !!game.drawWaitBlack
    });
  }

  async function settleOnlineGame(game, result, reason) {
    if (!game || game.finished) return;
    game.finished = true;
    game.drawOfferBy = null;
    const roomId = game.roomId;
    if (!['white', 'black', 'draw'].includes(result)) return;
    await archiveOnlineGame(game, result, { rated: false, reason: reason || null });

    if (game.mode === 'ranked') {
      try {
        const [dailyWhite, dailyBlack] = await Promise.all([
          getDailyRatedCount(game.whitePlayerId),
          getDailyRatedCount(game.blackPlayerId)
        ]);
        if (dailyWhite >= MAX_RATED_GAMES_PER_DAY_PER_PLAYER || dailyBlack >= MAX_RATED_GAMES_PER_DAY_PER_PLAYER) {
          await pool.query(`UPDATE archive_games SET reason = $2 WHERE id = $1`, [roomId, 'daily_limit_reached']).catch(() => {});
          io.to(roomId).emit('game_finished', {
            roomId,
            result,
            rated: false,
            reason: 'daily_limit_reached'
          });
          activeGames.delete(roomId);
          return;
        }

        const suspiciousPair = await isSuspiciousPair(game.whitePlayerId, game.blackPlayerId);
        if (suspiciousPair) {
          await pool.query(`UPDATE archive_games SET reason = $2 WHERE id = $1`, [roomId, 'suspicious_pair_locked']).catch(() => {});
          io.to(roomId).emit('game_finished', {
            roomId,
            result,
            rated: false,
            reason: 'suspicious_pair_locked'
          });
          activeGames.delete(roomId);
          return;
        }

        const whiteRes = await pool.query(`SELECT * FROM players WHERE id = $1`, [game.whitePlayerId]);
        const blackRes = await pool.query(`SELECT * FROM players WHERE id = $1`, [game.blackPlayerId]);
        if (!whiteRes.rows.length || !blackRes.rows.length) return;

        const w = whiteRes.rows[0];
        const b = blackRes.rows[0];
        const whiteAccount = !!(w.email && String(w.email).trim() && w.email_verified);
        const blackAccount = !!(b.email && String(b.email).trim() && b.email_verified);
        if (!whiteAccount || !blackAccount) {
          await pool.query(`UPDATE archive_games SET reason = $2 WHERE id = $1`, [roomId, 'account_required']).catch(() => {});
          io.to(roomId).emit('game_finished', {
            roomId,
            result,
            rated: false,
            reason: 'account_required'
          });
          activeGames.delete(roomId);
          return;
        }
        const Ew = expectedScore(w.rating, b.rating);
        const Eb = expectedScore(b.rating, w.rating);
        const Sw = result === 'white' ? 1 : result === 'draw' ? 0.5 : 0;
        const Sb = result === 'black' ? 1 : result === 'draw' ? 0.5 : 0;
        const Kw = kFactor(w.rating, w.games_played, w.calibration_games_remaining);
        const Kb = kFactor(b.rating, b.games_played, b.calibration_games_remaining);
        const wNew = Math.max(0, Math.round(w.rating + Kw * (Sw - Ew)));
        const bNew = Math.max(0, Math.round(b.rating + Kb * (Sb - Eb)));

        await pool.query('BEGIN');
        await pool.query(
          `UPDATE players
           SET rating=$2, peak_rating=GREATEST(peak_rating,$2), games_played=games_played+1,
               calibration_games_remaining=GREATEST(0, calibration_games_remaining - 1),
               wins=wins+$3, losses=losses+$4, draws=draws+$5, updated_at=NOW()
           WHERE id=$1`,
          [w.id, wNew, result === 'white' ? 1 : 0, result === 'black' ? 1 : 0, result === 'draw' ? 1 : 0]
        );
        await pool.query(
          `UPDATE players
           SET rating=$2, peak_rating=GREATEST(peak_rating,$2), games_played=games_played+1,
               calibration_games_remaining=GREATEST(0, calibration_games_remaining - 1),
               wins=wins+$3, losses=losses+$4, draws=draws+$5, updated_at=NOW()
           WHERE id=$1`,
          [b.id, bNew, result === 'black' ? 1 : 0, result === 'white' ? 1 : 0, result === 'draw' ? 1 : 0]
        );
        await pool.query(
          `INSERT INTO rated_games(
            id, room_id, white_player_id, black_player_id, result,
            white_rating_before, white_rating_after, black_rating_before, black_rating_after, moves_count, moves_json
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
          [uuidv4(), roomId, w.id, b.id, result, w.rating, wNew, b.rating, bNew, game.movesCount || 0, JSON.stringify(game.moves || [])]
        );
        await pool.query(
          `UPDATE archive_games SET rated = true, reason = NULL WHERE id = $1`,
          [roomId]
        );
        await increasePairDailyCount(w.id, b.id);
        await pool.query('COMMIT');

        io.to(roomId).emit('rating_updated', {
          white: {
            playerId: w.id,
            oldRating: w.rating,
            newRating: wNew,
            delta: wNew - w.rating,
            title: rankTitle(wNew),
            kUsed: Kw,
            calibrationRemaining: Math.max(0, (w.calibration_games_remaining || 0) - 1)
          },
          black: {
            playerId: b.id,
            oldRating: b.rating,
            newRating: bNew,
            delta: bNew - b.rating,
            title: rankTitle(bNew),
            kUsed: Kb,
            calibrationRemaining: Math.max(0, (b.calibration_games_remaining || 0) - 1)
          }
        });
      } catch (e) {
        try { await pool.query('ROLLBACK'); } catch (_) {}
        console.error('settleOnlineGame', e);
      }
    }

    clearAwayTimer(game, 'white');
    clearAwayTimer(game, 'black');
    io.to(roomId).emit('game_finished', { roomId, result, rated: game.mode === 'ranked', reason: reason || null });
    activeGames.delete(roomId);
  }

  socket.on('make_move', async ({ roomId, move }) => {
    const game = activeGames.get(roomId);
    if (!game || game.finished) return;

    const playerId = socketToPlayer.get(socket.id);
    if (!playerId) return;
    const side = playerId === game.whitePlayerId ? 'white' : playerId === game.blackPlayerId ? 'black' : null;
    if (!side) return;
    if (game.turn !== side) return socket.emit('error_message', { message: 'Не ваш ход' });
    const opponentAway = side === 'white' ? game.blackAway : game.whiteAway;
    if (opponentAway) {
      return socket.emit('error_message', { message: 'Соперник отключился. Ждём возвращения.' });
    }

    if (!game.board) {
      game.board = bezdnaRules.createStartBoard();
      game.positionCounts = {};
      noteGamePosition(game);
    }
    const applied = bezdnaRules.applyClientMove(game.board, move || {});
    if (!applied.ok) {
      socket.emit('move_rejected', { roomId, reason: applied.error, message: 'Сервер не принял этот ход' });
      return;
    }

    game.movesCount += 1;
    game.turn = game.board.turn;
    game.moves.push({
      from: move.from,
      to: move.to,
      promotedTo: applied.promotedTo,
      by: side,
      at: Date.now()
    });
    socket.to(roomId).emit('opponent_move', { roomId, move, by: playerId });
    io.to(roomId).emit('turn_changed', { turn: game.turn, movesCount: game.movesCount });
    if (side === 'white') game.drawWaitBlack = false;
    else game.drawWaitWhite = false;
    if (game.drawOfferBy) game.drawOfferBy = null;
    emitDrawState(game);

    const repeated = noteGamePosition(game) >= 3;
    const boardEnd = bezdnaRules.positionResult(game.board);
    const ended = (boardEnd && boardEnd !== 'draw') ? boardEnd : ((repeated || boardEnd === 'draw') ? 'draw' : null);
    if (ended) await settleOnlineGame(game, ended);
  });

  socket.on('match_chat', ({ roomId, text } = {}) => {
    const game = activeGames.get(roomId);
    if (!game || game.finished) {
      socket.emit('match_chat_error', { message: 'Партия уже закончена.' });
      return;
    }
    const playerId = socketToPlayer.get(socket.id);
    if (!playerId) return;
    const side = gameSide(game, playerId);
    if (!side) return;
    const clean = String(text || '')
      .replace(/[\u0000-\u001F\u007F]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 180);
    if (!clean) return;
    const now = Date.now();
    const last = game.chatAt && game.chatAt[side] ? game.chatAt[side] : 0;
    if (now - last < 2000) {
      socket.emit('match_chat_error', { message: 'Сообщение не ушло. Подождите пару секунд.' });
      return;
    }
    if (!game.chatAt) game.chatAt = { white: 0, black: 0 };
    game.chatAt[side] = now;
    const row = {
      nick: playerIdToUsername.get(playerId) || '',
      side,
      text: clean,
      at: now
    };
    if (!Array.isArray(game.chat)) game.chat = [];
    game.chat.push(row);
    if (game.chat.length > 40) game.chat = game.chat.slice(-40);
    io.to(roomId).emit('match_chat', { roomId, nick: row.nick, side: row.side, text: row.text, at: row.at });
  });

  socket.on('draw_offer', async ({ roomId } = {}) => {
    const game = activeGames.get(roomId);
    if (!game || game.finished) return;
    const playerId = socketToPlayer.get(socket.id);
    const side = gameSide(game, playerId);
    if (!side) return;
    const waiting = side === 'white' ? game.drawWaitWhite : game.drawWaitBlack;
    if (waiting) {
      socket.emit('error_message', { message: 'Ничью можно снова предложить после хода соперника.' });
      return;
    }
    if (game.drawOfferBy && game.drawOfferBy !== side) {
      await settleOnlineGame(game, 'draw', 'agreed_draw');
      return;
    }
    if (game.drawOfferBy === side) return;
    game.drawOfferBy = side;
    if (side === 'white') game.drawWaitWhite = true;
    else game.drawWaitBlack = true;
    emitDrawState(game);
  });

  socket.on('draw_response', async ({ roomId, accept } = {}) => {
    const game = activeGames.get(roomId);
    if (!game || game.finished || !game.drawOfferBy) return;
    const playerId = socketToPlayer.get(socket.id);
    const side = gameSide(game, playerId);
    if (!side || side === game.drawOfferBy) return;
    if (accept) {
      await settleOnlineGame(game, 'draw', 'agreed_draw');
      return;
    }
    game.drawOfferBy = null;
    emitDrawState(game);
  });

  socket.on('resign', async ({ roomId } = {}) => {
    const game = activeGames.get(roomId);
    if (!game || game.finished) return;
    const playerId = socketToPlayer.get(socket.id);
    const side = gameSide(game, playerId);
    if (!side) return;
    const winner = side === 'white' ? 'black' : 'white';
    await settleOnlineGame(game, winner, 'resign');
  });

  socket.on('match_leave', async ({ roomId } = {}) => {
    const game = activeGames.get(roomId);
    if (!game || game.finished) return;
    const playerId = socketToPlayer.get(socket.id);
    if (!playerId) return;
    if (playerId !== game.whitePlayerId && playerId !== game.blackPlayerId) return;
    game.finished = true;
    clearAwayTimer(game, 'white');
    clearAwayTimer(game, 'black');
    await archiveOnlineGame(game, 'draw', { rated: false, reason: 'player_left' });
    io.to(roomId).emit('game_finished', {
      roomId,
      result: 'draw',
      rated: false,
      reason: 'player_left',
      leftPlayerId: playerId
    });
    activeGames.delete(roomId);
  });

  socket.on('game_end', async ({ roomId, result }) => {
    const game = activeGames.get(roomId);
    if (!game || game.finished) return;
    const repeated = game.board && game.positionCounts && game.positionCounts[bezdnaRules.positionKey(game.board)] >= 3;
    const boardEnd = game.board ? bezdnaRules.positionResult(game.board) : null;
    const agreed = game.board ? ((boardEnd && boardEnd !== 'draw') ? boardEnd : ((repeated || boardEnd === 'draw') ? 'draw' : null)) : null;
    if (!agreed || agreed !== result) {
      socket.emit('error_message', { message: 'Сервер не подтвердил конец партии' });
      return;
    }
    await settleOnlineGame(game, result);
  });

  socket.on('disconnect', () => {
    const playerId = socketToPlayer.get(socket.id);
    socketToPlayer.delete(socket.id);
    if (!playerId) return;
    if (playerToSocket.get(playerId) && playerToSocket.get(playerId) !== socket.id) return;

    markPlayerAway(playerId);
    clearQueueForPlayer(playerId);
    emitSearchQueueToAll();
    playerToSocket.delete(playerId);
    playerIdToUsername.delete(playerId);

    for (const [nickLower, pId] of usernameToPlayer.entries()) {
      if (pId === playerId) usernameToPlayer.delete(nickLower);
    }
    emitOnlinePlayersToAll();
  });
});

initDb()
  .then(() => {
    attachBattleship(io, { frontendBase: FRONTEND_BASE_URL });
    server.listen(PORT, () => console.log(`bezdna-api started on :${PORT}`));
  })
  .catch((e) => {
    console.error('DB init failed:', e);
    process.exit(1);
  });
