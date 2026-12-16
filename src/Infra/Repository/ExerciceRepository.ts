import { makeUser, UserRow } from "./UserRepository";
import { Exercice } from "../../Domain/Entity/Exercice";
import { Image } from "../../Domain/Entity/Image";
import { Muscle } from "../../Domain/Entity/Muscle";
import { IExerciceRepository } from "../../Domain/Port/Out/Repository/IExerciceRepository";
import { ApiError } from "../../Utils/ApiError";
import { pool } from "../Config/db";

type DatabaseId = string | number;

export interface ExerciceRow {
  id: DatabaseId;
  name: string;
  muscle_1_id: DatabaseId;
  muscle_1_name: string;
  muscle_2_id: DatabaseId | null;
  muscle_2_name: string;
  muscle_3_id: DatabaseId | null;
  muscle_3_name: string;
  exercise_user: UserRow;
  is_public: boolean;
  picture_id: DatabaseId | null;
  picture_url: string;
}

export class ExerciceRepository implements IExerciceRepository {
  async findById(id: number): Promise<Exercice> {
    const { rows } = await pool.query<ExerciceRow>(`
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
      ),
      exercises_with_relations AS NOT MATERIALIZED (
        SELECT e.*, m1.name AS muscle_1_name, m2.name AS muscle_2_name,
          m3.name AS muscle_3_name, i.url AS picture_url, row_to_json(u) AS exercise_user
        FROM exercises e
        JOIN users_with_relations u ON u.id = e.user_id
        JOIN muscles m1 ON m1.id = e.muscle_1_id
        LEFT JOIN muscles m2 ON m2.id = e.muscle_2_id
        LEFT JOIN muscles m3 ON m3.id = e.muscle_3_id
        LEFT JOIN images i ON i.id = e.picture_id
      )
      SELECT e.*
      FROM exercises_with_relations e
      WHERE e.id = $1
    `, [id]);
    if (!rows[0]) {
      throw new ApiError(404, "Exercice introuvable");
    }
    return makeExercice(rows[0]);
  }

  async findAll(): Promise<Exercice[]> {
    const { rows } = await pool.query<ExerciceRow>(`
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
      ),
      exercises_with_relations AS MATERIALIZED (
        SELECT e.*, m1.name AS muscle_1_name, m2.name AS muscle_2_name,
          m3.name AS muscle_3_name, i.url AS picture_url, row_to_json(u) AS exercise_user
        FROM exercises e
        JOIN users_with_relations u ON u.id = e.user_id
        JOIN muscles m1 ON m1.id = e.muscle_1_id
        LEFT JOIN muscles m2 ON m2.id = e.muscle_2_id
        LEFT JOIN muscles m3 ON m3.id = e.muscle_3_id
        LEFT JOIN images i ON i.id = e.picture_id
      )
      SELECT e.*
      FROM exercises_with_relations e
    `);
    return rows.map(makeExercice);
  }

  async create(exercice: Exercice): Promise<Exercice> {
    const query = `
      INSERT INTO exercises (name, muscle_1_id, muscle_2_id, muscle_3_id, user_id, is_public, picture_id)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id
    `;

    const values = [exercice.name, exercice.muscle_1.id, exercice.muscle_2?.id ?? null, exercice.muscle_3?.id ?? null, exercice.user.id, exercice.is_public, exercice.picture?.id];

    const result = await pool.query(query, values);

    const created = await this.findById(result.rows[0].id);

    if (!created) {
      throw new ApiError(500, "Exercice créé mais introuvable");
    }

    return created;
  }

  async update(exercice: Exercice): Promise<Exercice> {
    const query = `UPDATE exercises SET name = $1, muscle_1_id = $2, muscle_2_id = $3, muscle_3_id = $4, user_id = $5, is_public = $6, picture_id = CASE WHEN $7 THEN $8 ELSE picture_id END WHERE id = $9 RETURNING id`;

    const values = [exercice.name, exercice.muscle_1.id, exercice.muscle_2?.id ?? null, exercice.muscle_3?.id ?? null, exercice.user.id, exercice.is_public, exercice.picture !== undefined, exercice.picture?.id, exercice.id];

    const result = await pool.query(query, values);

    if (result.rows.length === 0) {
      throw new ApiError(404, "Exercice introuvable");
    }

    const updated = await this.findById(result.rows[0].id);

    if (!updated) {
      throw new ApiError(500, "Exercice modifié mais introuvable");
    }

    return updated;
  }

  async delete(id: number): Promise<boolean> {
    const query = `DELETE FROM exercises WHERE id = $1 RETURNING id`;

    const result = await pool.query(query, [id]);

    if (result.rows.length === 0) {
      throw new ApiError(404, "Exercice introuvable");
    }
    return true;
  }
}

export function makeExercice(row: ExerciceRow): Exercice {
  return new Exercice(
    Number(row.id),
    row.name,
    new Muscle(Number(row.muscle_1_id), row.muscle_1_name),
    row.muscle_2_id == null ? undefined : new Muscle(Number(row.muscle_2_id), row.muscle_2_name),
    row.muscle_3_id == null ? undefined : new Muscle(Number(row.muscle_3_id), row.muscle_3_name),
    makeUser(row.exercise_user),
    row.is_public,
    row.picture_id == null ? null : new Image(Number(row.picture_id), row.picture_url)
  );
}
