// ============================================================================
// 智学空间 · 云端学习进度与错题本实时同步 API (/api/sync)
// 支持：GET /api/sync（拉取当前账号全部学习状态） | POST /api/sync（保存学习状态快照）
// ============================================================================

import {
  getSql,
  ensureSchema,
  getSessionFromRequest,
  jsonRes
} from './_lib/db.js';

const MAX_STATE_BYTES = 2 * 1024 * 1024; // 2MB 上限（远小于 Vercel 4.5MB 限制，足够存放数万条记录）

export async function GET(request) {
  try {
    const session = getSessionFromRequest(request);
    if (!session) {
      return jsonRes({ ok: false, error: '未登录' }, 401);
    }

    await ensureSchema();
    const sql = getSql();
    const rows = await sql`
      SELECT state_json, version, updated_at
      FROM zx_user_states
      WHERE user_id = ${session.uid}
      LIMIT 1
    `;
    if (!rows.length) {
      return jsonRes({ ok: true, state: {}, version: 0, updatedAt: null });
    }
    return jsonRes({
      ok: true,
      state: rows[0].state_json || {},
      version: Number(rows[0].version || 1),
      updatedAt: rows[0].updated_at
    });
  } catch (err) {
    console.error('[api/sync GET] error:', err);
    return jsonRes({ ok: false, error: '云端同步拉取失败' }, 500);
  }
}

export async function POST(request) {
  try {
    const session = getSessionFromRequest(request);
    if (!session) {
      return jsonRes({ ok: false, error: '未登录' }, 401);
    }

    const body = await request.json().catch(() => null);
    if (!body || !body.state || typeof body.state !== 'object' || Array.isArray(body.state)) {
      return jsonRes({ ok: false, error: '无效的同步数据结构' }, 400);
    }

    const serialized = JSON.stringify(body.state);
    if (Buffer.byteLength(serialized, 'utf8') > MAX_STATE_BYTES) {
      return jsonRes({ ok: false, error: '同步数据超过 2MB 上限' }, 413);
    }

    await ensureSchema();
    const sql = getSql();
    const saved = await sql`
      INSERT INTO zx_user_states (user_id, state_json, version, updated_at)
      VALUES (${session.uid}, ${serialized}::jsonb, 1, NOW())
      ON CONFLICT (user_id) DO UPDATE
        SET state_json = EXCLUDED.state_json,
            version = zx_user_states.version + 1,
            updated_at = NOW()
      RETURNING version, updated_at
    `;

    return jsonRes({
      ok: true,
      version: Number(saved[0].version),
      updatedAt: saved[0].updated_at
    });
  } catch (err) {
    console.error('[api/sync POST] error:', err);
    return jsonRes({ ok: false, error: '云端同步保存失败' }, 500);
  }
}
