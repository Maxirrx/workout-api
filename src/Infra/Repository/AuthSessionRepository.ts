import { pool } from "../Config/db";

export class AuthSessionRepository {
  async create(userId: number, tokenHash: string, lifetimeSeconds: number): Promise<void> {
    await pool.query(
      `INSERT INTO auth_sessions (user_id, refresh_token_hash, expires_at)
       VALUES ($1, $2, CURRENT_TIMESTAMP + make_interval(secs => $3))`,
      [userId, tokenHash, lifetimeSeconds]
    );
  }
}
