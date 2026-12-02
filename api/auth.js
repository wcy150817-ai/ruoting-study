// ============================================================================
// 智学空间 · 云端用户认证与档案管理 API (/api/auth)
// 支持：GET ?action=me | POST ?action=register|login|logout|profile|password
// ============================================================================

import crypto from 'node:crypto';
import {
  getSql,
  ensureSchema,
  hashPassword,
  verifyPassword,
  signSession,
  getSessionFromRequest,
  buildSessionCookieHeader,
  buildClearCookieHeader,
  jsonRes,
  VALID_GRADES
} from './_lib/db.js';

function sanitizeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    username: row.username,
    nickname: row.nickname,
    grade: row.grade || '初一上',
    createdAt: row.created_at
  };
}

export async function GET(request) {
  try {
    const url = new URL(request.url);
    const action = url.searchParams.get('action') || 'me';
    if (action !== 'me') {
      return jsonRes({ ok: false, error: '不支持的操作' }, 400);
    }

    const session = getSessionFromRequest(request);
    if (!session) {
      return jsonRes({ ok: true, user: null });
    }

    await ensureSchema();
    const sql = getSql();
    const rows = await sql`
      SELECT id, username, nickname, grade, created_at
      FROM zx_users
      WHERE id = ${session.uid}
      LIMIT 1
    `;
    if (!rows.length) {
      return jsonRes({ ok: true, user: null }, 200, {
        'Set-Cookie': buildClearCookieHeader(request)
      });
    }
    return jsonRes({ ok: true, user: sanitizeUser(rows[0]) });
  } catch (err) {
    console.error('[api/auth GET] error:', err);
    return jsonRes({ ok: false, error: '账号服务暂不可用，请稍后重试' }, 500);
  }
}

export async function POST(request) {
  try {
    const url = new URL(request.url);
    const body = await request.json().catch(() => ({}));
    const action = url.searchParams.get('action') || body.action || '';

    if (action === 'logout') {
      return jsonRes({ ok: true }, 200, {
        'Set-Cookie': buildClearCookieHeader(request)
      });
    }

    await ensureSchema();
    const sql = getSql();

    if (action === 'register') {
      const rawUser = String(body.username || '').trim();
      const username = rawUser.toLowerCase();
      const password = String(body.password || '');
      const nickname = String(body.nickname || rawUser).trim().slice(0, 16);
      const grade = VALID_GRADES.has(body.grade) ? body.grade : '初一上';

      if (!/^[a-z0-9_-]{3,24}$/.test(username)) {
        return jsonRes({ ok: false, error: '账号名需为 3~24 位字母、数字、下划线或短横线' }, 400);
      }
      if (password.length < 6 || password.length > 64) {
        return jsonRes({ ok: false, error: '密码长度需在 6~64 位之间' }, 400);
      }
      if (!nickname) {
        return jsonRes({ ok: false, error: '请填写显示昵称（如：小明、星辰）' }, 400);
      }

      const existing = await sql`SELECT id FROM zx_users WHERE username = ${username} LIMIT 1`;
      if (existing.length > 0) {
        return jsonRes({ ok: false, error: '该账号名已被注册，请换一个或直接登录' }, 409);
      }

      const id = 'u_' + crypto.randomUUID().replace(/-/g, '').slice(0, 20);
      const { salt, hash } = hashPassword(password);
      const initialState = (body.initialState && typeof body.initialState === 'object') ? body.initialState : {};

      const inserted = await sql`
        INSERT INTO zx_users (id, username, nickname, grade, password_hash, password_salt)
        VALUES (${id}, ${username}, ${nickname}, ${grade}, ${hash}, ${salt})
        RETURNING id, username, nickname, grade, created_at
      `;
      await sql`
        INSERT INTO zx_user_states (user_id, state_json, version)
        VALUES (${id}, ${JSON.stringify(initialState)}::jsonb, 1)
        ON CONFLICT (user_id) DO NOTHING
      `;

      const user = sanitizeUser(inserted[0]);
      const token = signSession({ uid: user.id, u: user.username });
      return jsonRes({ ok: true, user }, 201, {
        'Set-Cookie': buildSessionCookieHeader(request, token)
      });
    }

    if (action === 'login') {
      const username = String(body.username || '').trim().toLowerCase();
      const password = String(body.password || '');
      if (!username || !password) {
        return jsonRes({ ok: false, error: '请输入账号和密码' }, 400);
      }

      const rows = await sql`
        SELECT id, username, nickname, grade, password_hash, password_salt, created_at
        FROM zx_users
        WHERE username = ${username}
        LIMIT 1
      `;
      if (!rows.length || !verifyPassword(password, rows[0].password_salt, rows[0].password_hash)) {
        return jsonRes({ ok: false, error: '账号或密码不正确' }, 401);
      }

      const user = sanitizeUser(rows[0]);
      const token = signSession({ uid: user.id, u: user.username });
      return jsonRes({ ok: true, user }, 200, {
        'Set-Cookie': buildSessionCookieHeader(request, token)
      });
    }

    if (action === 'profile') {
      const session = getSessionFromRequest(request);
      if (!session) return jsonRes({ ok: false, error: '请先登录账号' }, 401);

      const nickname = String(body.nickname || '').trim().slice(0, 16);
      const grade = VALID_GRADES.has(body.grade) ? body.grade : null;
      if (!nickname) return jsonRes({ ok: false, error: '昵称不能为空' }, 400);

      const updated = grade
        ? await sql`
            UPDATE zx_users
            SET nickname = ${nickname}, grade = ${grade}, updated_at = NOW()
            WHERE id = ${session.uid}
            RETURNING id, username, nickname, grade, created_at
          `
        : await sql`
            UPDATE zx_users
            SET nickname = ${nickname}, updated_at = NOW()
            WHERE id = ${session.uid}
            RETURNING id, username, nickname, grade, created_at
          `;

      if (!updated.length) return jsonRes({ ok: false, error: '账号不存在' }, 404);
      return jsonRes({ ok: true, user: sanitizeUser(updated[0]) });
    }

    if (action === 'password') {
      const session = getSessionFromRequest(request);
      if (!session) return jsonRes({ ok: false, error: '请先登录账号' }, 401);

      const oldPassword = String(body.oldPassword || '');
      const newPassword = String(body.newPassword || '');
      if (newPassword.length < 6 || newPassword.length > 64) {
        return jsonRes({ ok: false, error: '新密码长度需在 6~64 位之间' }, 400);
      }

      const rows = await sql`
        SELECT password_hash, password_salt FROM zx_users WHERE id = ${session.uid} LIMIT 1
      `;
      if (!rows.length || !verifyPassword(oldPassword, rows[0].password_salt, rows[0].password_hash)) {
        return jsonRes({ ok: false, error: '原密码不正确' }, 401);
      }

      const { salt, hash } = hashPassword(newPassword);
      await sql`
        UPDATE zx_users
        SET password_hash = ${hash}, password_salt = ${salt}, updated_at = NOW()
        WHERE id = ${session.uid}
      `;
      return jsonRes({ ok: true });
    }

    return jsonRes({ ok: false, error: '未知操作类型' }, 400);
  } catch (err) {
    console.error('[api/auth POST] error:', err);
    return jsonRes({ ok: false, error: '服务器处理失败，请稍后重试' }, 500);
  }
}
