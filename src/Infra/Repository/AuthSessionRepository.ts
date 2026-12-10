import { pool } from "../Config/db";

export class AuthSessionRepository {
  async create(userId: number, tokenHash: string, lifetimeSeconds: number): Promise<boolean> {
    const { rowCount } = await pool.query(
      `INSERT INTO auth_sessions (user_id, refresh_token_hash, expires_at)
       SELECT id, $2, CURRENT_TIMESTAMP + make_interval(secs => $3)
       FROM users WHERE id = $1 AND is_enable FOR SHARE`,
      [userId, tokenHash, lifetimeSeconds]
    );
    return rowCount === 1;
  }

  async rotate(tokenHash: string, newTokenHash: string): Promise<number | undefined> {
    const { rows } = await pool.query<{ user_id: string }>(
      `WITH account AS MATERIALIZED (
         SELECT u.id FROM users u JOIN auth_sessions s ON s.user_id = u.id
         WHERE s.refresh_token_hash = $1 AND u.is_enable FOR SHARE OF u
       )
       UPDATE auth_sessions s SET refresh_token_hash = $2
       FROM account WHERE s.user_id = account.id AND s.refresh_token_hash = $1
       AND s.status = 'active' AND s.expires_at > clock_timestamp()
       RETURNING s.user_id`,
      [tokenHash, newTokenHash]
    );
    return rows[0] ? Number(rows[0].user_id) : undefined;
  }

  async revoke(tokenHash: string): Promise<void> {
    await pool.query("UPDATE auth_sessions SET status = 'revoked' WHERE refresh_token_hash = $1 AND status = 'active'", [tokenHash]);
  }

  async findActiveAccount(userId: number): Promise<{ isWmAdmin: boolean } | undefined> {
    const { rows } = await pool.query<{ isWmAdmin: boolean }>(
      `SELECT EXISTS (
         SELECT 1 FROM user_roles ur JOIN roles r ON r.id = ur.role_id
         WHERE ur.user_id = u.id AND r.name = 'admin' AND r.app_id = 'wm'
       ) AS "isWmAdmin"
       FROM users u WHERE u.id = $1 AND u.is_enable`,
      [userId]
    );
    return rows[0];
  }
}
