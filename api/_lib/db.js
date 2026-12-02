// ============================================================================
// 智学空间 · Neon Postgres 云端账号与同步核心工具库 (api/_lib/db.js)
// 严格遵循延迟初始化，兼容 Vercel Functions (Fluid Compute) 与本地 server.js
// ============================================================================

import crypto from 'node:crypto';
import { neon } from '@neondatabase/serverless';

export const SESSION_COOKIE = 'zx_session';
export const SESSION_TTL_SEC = 60 * 60 * 24 * 30; // 30 天免重登

let _sql = null;
let _schemaReady = false;

export function getSql() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) {
    throw new Error('DATABASE_URL is not configured');
  }
  if (!_sql) {
    _sql = neon(url);
  }
  return _sql;
}

export async function ensureSchema() {
  if (_schemaReady) return;
  const sql = getSql();
  await sql`
    CREATE TABLE IF NOT EXISTS zx_users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      nickname TEXT NOT NULL,
      grade TEXT NOT NULL DEFAULT '初一上',
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS zx_user_states (
      user_id TEXT PRIMARY KEY REFERENCES zx_users(id) ON DELETE CASCADE,
      state_json JSONB NOT NULL DEFAULT '{}'::jsonb,
      version BIGINT NOT NULL DEFAULT 1,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  _schemaReady = true;
}

function getAuthSecret() {
  const s = process.env.AUTH_SECRET || process.env.DATABASE_URL || 'zhixue-space-local-dev-secret';
  return crypto.createHash('sha256').update(String(s)).digest();
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return { salt, hash };
}

export function verifyPassword(password, salt, storedHash) {
  try {
    const derived = crypto.scryptSync(String(password), String(salt), 64);
    const expected = Buffer.from(String(storedHash), 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch (_) {
    return false;
  }
}

export function signSession(payload) {
  const body = Buffer.from(JSON.stringify({
    uid: payload.uid,
    u: payload.u,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SEC
  }), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getAuthSecret()).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifySession(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = crypto.createHmac('sha256', getAuthSecret()).update(body).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!parsed || !parsed.uid || !parsed.exp) return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch (_) {
    return null;
  }
}

export function parseCookies(request) {
  const header = request.headers.get('cookie') || '';
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) {
      try { out[k] = decodeURIComponent(v); } catch (_) { out[k] = v; }
    }
  }
  return out;
}

export function getSessionFromRequest(request) {
  const cookies = parseCookies(request);
  const cookieToken = cookies[SESSION_COOKIE];
  if (cookieToken) {
    const s = verifySession(cookieToken);
    if (s) return s;
  }
  const auth = request.headers.get('authorization') || '';
  if (auth.startsWith('Bearer ')) {
    const s = verifySession(auth.slice(7).trim());
    if (s) return s;
  }
  return null;
}

export function buildSessionCookieHeader(request, token) {
  const url = new URL(request.url);
  const isHttps = url.protocol === 'https:' || (request.headers.get('x-forwarded-proto') || '').includes('https');
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${SESSION_TTL_SEC}`
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

export function buildClearCookieHeader(request) {
  const url = new URL(request.url);
  const isHttps = url.protocol === 'https:' || (request.headers.get('x-forwarded-proto') || '').includes('https');
  const parts = [
    `${SESSION_COOKIE}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0'
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

export function jsonRes(obj, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders
    }
  });
}

export const VALID_GRADES = new Set([
  '初一上', '初一下', '初二上', '初二下',
  '初三上', '初三下', '初四上', '初四下'
]);
