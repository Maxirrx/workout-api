import { makeWorkoutTemplate, WorkoutTemplateRow } from "./WorkoutTemplateRepository";
import bcrypt from "bcrypt";
import { Image } from "../../Domain/Entity/Image";
import { Role } from "../../Domain/Entity/Role";
import { User } from "../../Domain/Entity/User";
import { IUserRepository } from "../../Domain/Port/Out/Repository/IUserRepository";
import { ApiError } from "../../Utils/ApiError";
import { pool } from "../Config/db";

type DatabaseId = string | number;

export interface UserRow {
  id: DatabaseId;
  name: string;
  email: string;
  password: string;
  is_public: boolean;
  is_enable: boolean;
  roles: Array<Omit<Role, "id"> & { id: DatabaseId }>;
  phone: string | null;
  picture_id: DatabaseId | null;
  picture_url: string;
  email_verified_at: Date | string | null;
  friends?: UserRow[];
  favorites?: WorkoutTemplateRow[];
}

export class userRepository implements IUserRepository {
  async findByEmail(email: string): Promise<User> {
    const result = await pool.query<UserRow>(`
      WITH user_references AS NOT MATERIALIZED (
        SELECT u.*, i.url AS picture_url,
          ARRAY(SELECT json_build_object('id', r.id::text, 'name', r.name, 'app_id', r.app_id)
            FROM user_roles ur JOIN roles r ON r.id = ur.role_id
            WHERE ur.user_id = u.id ORDER BY r.id) AS roles
        FROM users u LEFT JOIN images i ON i.id = u.picture_id
      ),
      exercise_references AS NOT MATERIALIZED (
        SELECT e.*, m1.name AS muscle_1_name, m2.name AS muscle_2_name,
          m3.name AS muscle_3_name, i.url AS picture_url, row_to_json(u) AS exercise_user
        FROM exercises e
        JOIN user_references u ON u.id = e.user_id
        JOIN muscles m1 ON m1.id = e.muscle_1_id
        LEFT JOIN muscles m2 ON m2.id = e.muscle_2_id
        LEFT JOIN muscles m3 ON m3.id = e.muscle_3_id
        LEFT JOIN images i ON i.id = e.picture_id
      ),
      template_references AS NOT MATERIALIZED (
        SELECT t.*, row_to_json(u) AS template_user,
          COALESCE((SELECT json_agg(row_to_json(e) ORDER BY te.position)
            FROM workout_template_exercises te JOIN exercise_references e ON e.id = te.exercise_id
            WHERE te.workout_template_id = t.id), '[]'::json) AS exercises
        FROM workout_templates t JOIN user_references u ON u.id = t.user_id
      ),
      users_with_relations AS NOT MATERIALIZED (
        SELECT u.*,
          COALESCE((SELECT json_agg(row_to_json(friend) ORDER BY f.created_at, f.friend_id)
            FROM friends f JOIN user_references friend ON friend.id = f.friend_id
            WHERE f.user_id = u.id), '[]'::json) AS friends,
          COALESCE((SELECT json_agg(row_to_json(t) ORDER BY f.created_at, f.workout_template_id)
            FROM favorites f JOIN template_references t ON t.id = f.workout_template_id
            WHERE f.user_id = u.id), '[]'::json) AS favorites
        FROM user_references u
      )
      SELECT u.*
      FROM users_with_relations u
      WHERE lower(u.email) = lower($1)
    `, [email]);
    if (result.rows.length === 0) {
      throw new ApiError(404, "Utilisateur introuvable");
    }
    const row = result.rows[0];
    return makeUser(row);
  }

  async findByName(name: string): Promise<User> {
    const result = await pool.query<UserRow>(`
      WITH user_references AS NOT MATERIALIZED (
        SELECT u.*, i.url AS picture_url,
          ARRAY(SELECT json_build_object('id', r.id::text, 'name', r.name, 'app_id', r.app_id)
            FROM user_roles ur JOIN roles r ON r.id = ur.role_id
            WHERE ur.user_id = u.id ORDER BY r.id) AS roles
        FROM users u LEFT JOIN images i ON i.id = u.picture_id
      ),
      exercise_references AS NOT MATERIALIZED (
        SELECT e.*, m1.name AS muscle_1_name, m2.name AS muscle_2_name,
          m3.name AS muscle_3_name, i.url AS picture_url, row_to_json(u) AS exercise_user
        FROM exercises e
        JOIN user_references u ON u.id = e.user_id
        JOIN muscles m1 ON m1.id = e.muscle_1_id
        LEFT JOIN muscles m2 ON m2.id = e.muscle_2_id
        LEFT JOIN muscles m3 ON m3.id = e.muscle_3_id
        LEFT JOIN images i ON i.id = e.picture_id
      ),
      template_references AS NOT MATERIALIZED (
        SELECT t.*, row_to_json(u) AS template_user,
          COALESCE((SELECT json_agg(row_to_json(e) ORDER BY te.position)
            FROM workout_template_exercises te JOIN exercise_references e ON e.id = te.exercise_id
            WHERE te.workout_template_id = t.id), '[]'::json) AS exercises
        FROM workout_templates t JOIN user_references u ON u.id = t.user_id
      ),
      users_with_relations AS NOT MATERIALIZED (
        SELECT u.*,
          COALESCE((SELECT json_agg(row_to_json(friend) ORDER BY f.created_at, f.friend_id)
            FROM friends f JOIN user_references friend ON friend.id = f.friend_id
            WHERE f.user_id = u.id), '[]'::json) AS friends,
          COALESCE((SELECT json_agg(row_to_json(t) ORDER BY f.created_at, f.workout_template_id)
            FROM favorites f JOIN template_references t ON t.id = f.workout_template_id
            WHERE f.user_id = u.id), '[]'::json) AS favorites
        FROM user_references u
      )
      SELECT u.*
      FROM users_with_relations u
      WHERE u.name = $1
    `, [name]);
    if (result.rows.length === 0) {
      throw new ApiError(404, "Utilisateur introuvable");
    }
    const row = result.rows[0];
    return makeUser(row);
  }

  async findById(id: number): Promise<User> {
    const result = await pool.query<UserRow>(`
      WITH user_references AS NOT MATERIALIZED (
        SELECT u.*, i.url AS picture_url,
          ARRAY(SELECT json_build_object('id', r.id::text, 'name', r.name, 'app_id', r.app_id)
            FROM user_roles ur JOIN roles r ON r.id = ur.role_id
            WHERE ur.user_id = u.id ORDER BY r.id) AS roles
        FROM users u LEFT JOIN images i ON i.id = u.picture_id
      ),
      exercise_references AS NOT MATERIALIZED (
        SELECT e.*, m1.name AS muscle_1_name, m2.name AS muscle_2_name,
          m3.name AS muscle_3_name, i.url AS picture_url, row_to_json(u) AS exercise_user
        FROM exercises e
        JOIN user_references u ON u.id = e.user_id
        JOIN muscles m1 ON m1.id = e.muscle_1_id
        LEFT JOIN muscles m2 ON m2.id = e.muscle_2_id
        LEFT JOIN muscles m3 ON m3.id = e.muscle_3_id
        LEFT JOIN images i ON i.id = e.picture_id
      ),
      template_references AS NOT MATERIALIZED (
        SELECT t.*, row_to_json(u) AS template_user,
          COALESCE((SELECT json_agg(row_to_json(e) ORDER BY te.position)
            FROM workout_template_exercises te JOIN exercise_references e ON e.id = te.exercise_id
            WHERE te.workout_template_id = t.id), '[]'::json) AS exercises
        FROM workout_templates t JOIN user_references u ON u.id = t.user_id
      ),
      users_with_relations AS NOT MATERIALIZED (
        SELECT u.*,
          COALESCE((SELECT json_agg(row_to_json(friend) ORDER BY f.created_at, f.friend_id)
            FROM friends f JOIN user_references friend ON friend.id = f.friend_id
            WHERE f.user_id = u.id), '[]'::json) AS friends,
          COALESCE((SELECT json_agg(row_to_json(t) ORDER BY f.created_at, f.workout_template_id)
            FROM favorites f JOIN template_references t ON t.id = f.workout_template_id
            WHERE f.user_id = u.id), '[]'::json) AS favorites
        FROM user_references u
      )
      SELECT u.*
      FROM users_with_relations u
      WHERE u.id = $1
    `, [id]);
    if (result.rows.length === 0) {
      throw new ApiError(404, "Utilisateur introuvable");
    }
    const row = result.rows[0];
    return makeUser(row);
  }

  async findAll(): Promise<User[] | undefined> {
    const result = await pool.query<UserRow>(`
      WITH user_references AS MATERIALIZED (
        SELECT u.*, i.url AS picture_url,
          ARRAY(SELECT json_build_object('id', r.id::text, 'name', r.name, 'app_id', r.app_id)
            FROM user_roles ur JOIN roles r ON r.id = ur.role_id
            WHERE ur.user_id = u.id ORDER BY r.id) AS roles
        FROM users u LEFT JOIN images i ON i.id = u.picture_id
      ),
      exercise_references AS MATERIALIZED (
        SELECT e.*, m1.name AS muscle_1_name, m2.name AS muscle_2_name,
          m3.name AS muscle_3_name, i.url AS picture_url, row_to_json(u) AS exercise_user
        FROM exercises e
        JOIN user_references u ON u.id = e.user_id
        JOIN muscles m1 ON m1.id = e.muscle_1_id
        LEFT JOIN muscles m2 ON m2.id = e.muscle_2_id
        LEFT JOIN muscles m3 ON m3.id = e.muscle_3_id
        LEFT JOIN images i ON i.id = e.picture_id
      ),
      template_references AS MATERIALIZED (
        SELECT t.*, row_to_json(u) AS template_user,
          COALESCE((SELECT json_agg(row_to_json(e) ORDER BY te.position)
            FROM workout_template_exercises te JOIN exercise_references e ON e.id = te.exercise_id
            WHERE te.workout_template_id = t.id), '[]'::json) AS exercises
        FROM workout_templates t JOIN user_references u ON u.id = t.user_id
      ),
      users_with_relations AS MATERIALIZED (
        SELECT u.*,
          COALESCE((SELECT json_agg(row_to_json(friend) ORDER BY f.created_at, f.friend_id)
            FROM friends f JOIN user_references friend ON friend.id = f.friend_id
            WHERE f.user_id = u.id), '[]'::json) AS friends,
          COALESCE((SELECT json_agg(row_to_json(t) ORDER BY f.created_at, f.workout_template_id)
            FROM favorites f JOIN template_references t ON t.id = f.workout_template_id
            WHERE f.user_id = u.id), '[]'::json) AS favorites
        FROM user_references u
      )
      SELECT u.*
      FROM users_with_relations u
    `);
    if (result.rows.length === 0) {
      return undefined;
    }
    return result.rows.map(makeUser);
  }

  async create(user: User): Promise<User> {
    const passwordHash = await this.hashPassword(user.password);
    const query = `WITH created AS (
      INSERT INTO users (name, email, password, phone, picture_id, email_verified_at)
      VALUES ($1, $2, $3, $4, $5, $6) RETURNING id
    ), assigned_roles AS (
      INSERT INTO user_roles (user_id, role_id)
      SELECT created.id, role_id FROM created CROSS JOIN unnest($7::bigint[]) AS roles(role_id)
      ON CONFLICT DO NOTHING
    )
    SELECT id FROM created`;

    const values = [user.name, user.email, passwordHash, user.phone, user.picture?.id, user.email_verified_at, user.roles?.map((role) => role.id)];

    const result = await pool.query(query, values);

    const row = result.rows[0];

    const saved = await this.findById(Number(row.id));
    if (!saved) {
      throw new ApiError(404, "Utilisateur introuvable");
    }
    return saved;
  }
  async update(user: User): Promise<User> {
    const passwordHash = await this.hashPassword(user.password);
    const query = `WITH updated AS (
      UPDATE users SET name = $1, email = $2, password = $3, is_public = $4, is_enable = $5,
        phone = CASE WHEN $6 THEN $7 ELSE phone END,
        picture_id = CASE WHEN $8 THEN $9 ELSE picture_id END,
        email_verified_at = CASE WHEN $10 THEN $11 ELSE email_verified_at END
      WHERE id = $12 RETURNING id
    ), removed_roles AS (
      DELETE FROM user_roles USING updated
      WHERE user_roles.user_id = updated.id AND $13::bigint[] IS NOT NULL
        AND NOT (user_roles.role_id = ANY($13))
    ), assigned_roles AS (
      INSERT INTO user_roles (user_id, role_id)
      SELECT updated.id, role_id FROM updated CROSS JOIN unnest($13::bigint[]) AS roles(role_id)
      ON CONFLICT DO NOTHING
    )
    SELECT id FROM updated`;

    const values = [
      user.name,
      user.email,
      passwordHash,
      user.is_public,
      user.is_enable,
      user.phone !== undefined,
      user.phone,
      user.picture !== undefined,
      user.picture?.id,
      user.email_verified_at !== undefined,
      user.email_verified_at,
      user.id,
      user.roles?.map((role) => role.id)
    ];

    const result = await pool.query(query, values);

    if (result.rows.length === 0) {
      throw new ApiError(404, "Utilisateur introuvable");
    }

    const row = result.rows[0];

    const saved = await this.findById(Number(row.id));
    if (!saved) {
      throw new ApiError(404, "Utilisateur introuvable");
    }
    return saved;
  }

  async delete(id: number): Promise<boolean> {
    const query = ` DELETE FROM users WHERE id = $1 RETURNING id`;

    const result = await pool.query(query, [id]);

    if (result.rows.length === 0) {
      throw new ApiError(404, "Utilisateur introuvable ou état inchangé");
    }
    return true;
  }

  async disable(id: number): Promise<boolean> {
    const query = ` UPDATE users SET is_enable = FALSE WHERE id = $1 AND is_enable = TRUE RETURNING id
  `;

    const result = await pool.query(query, [id]);

    if (result.rows.length === 0) {
      throw new ApiError(404, "Utilisateur introuvable ou état inchangé");
    }
    return true;
  }

  async enable(id: number): Promise<boolean> {
    const query = ` UPDATE users SET is_enable = TRUE WHERE id = $1 AND is_enable = FALSE RETURNING id
  `;

    const result = await pool.query(query, [id]);

    if (result.rows.length === 0) {
      throw new ApiError(404, "Utilisateur introuvable ou état inchangé");
    }
    return true;
  }

  private hashPassword(password: string): Promise<string> {
    if (Buffer.byteLength(password, "utf8") > 72) {
      throw new ApiError(400, "Le mot de passe doit tenir dans 72 octets", "PASSWORD_TOO_LONG");
    }
    return bcrypt.hash(password, 12);
  }
}

export function makeUser(row: UserRow): User {
  const roles = row.roles.map((role) => new Role(Number(role.id), role.name, role.app_id));
  const picture = row.picture_id == null ? null : new Image(Number(row.picture_id), row.picture_url);
  const emailVerifiedAt = typeof row.email_verified_at === "string" ? new Date(row.email_verified_at) : row.email_verified_at;
  const user = new User(Number(row.id), row.name, row.email, row.password, row.is_public, row.is_enable, roles, row.phone, picture, emailVerifiedAt);
  Object.defineProperty(user, "password", { enumerable: false });
  user.friends = row.friends?.map(makeUser) ?? [];
  user.favorites = row.favorites?.map(makeWorkoutTemplate) ?? [];
  return user;
}
