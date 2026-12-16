import { makeUser, UserRow } from "./UserRepository";
import { makeWorkoutTemplate, WorkoutTemplateRow } from "./WorkoutTemplateRepository";
import { Image } from "../../Domain/Entity/Image";
import { WorkoutSession } from "../../Domain/Entity/WorkoutSession";
import { IWorkoutSessionRepository } from "../../Domain/Port/Out/Repository/IWorkoutSessionRepository";
import { ApiError } from "../../Utils/ApiError";
import { pool } from "../Config/db";

type DatabaseId = string | number;

export interface WorkoutSessionRow {
  id: DatabaseId;
  session_user: UserRow;
  workout_template: WorkoutTemplateRow;
  date_of_workout: Date | string;
  is_end: boolean;
  pictures: { id: DatabaseId; url: string }[];
}

export class WorkoutSessionRepository implements IWorkoutSessionRepository {
  async findById(id: number): Promise<WorkoutSession> {
    const { rows } = await pool.query<WorkoutSessionRow>(`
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
      ),
      templates_with_relations AS NOT MATERIALIZED (
        SELECT t.*, row_to_json(u) AS template_user,
          COALESCE((SELECT json_agg(row_to_json(e) ORDER BY te.position)
            FROM workout_template_exercises te JOIN exercises_with_relations e ON e.id = te.exercise_id
            WHERE te.workout_template_id = t.id), '[]'::json) AS exercises
        FROM workout_templates t JOIN users_with_relations u ON u.id = t.user_id
      ),
      sessions_with_relations AS NOT MATERIALIZED (
        SELECT s.*, row_to_json(u) AS session_user, row_to_json(t) AS workout_template,
          COALESCE((SELECT json_agg(json_build_object('id', i.id::text, 'url', i.url) ORDER BY i.id)
            FROM workout_session_images si JOIN images i ON i.id = si.image_id
            WHERE si.workout_session_id = s.id), '[]'::json) AS pictures
        FROM workout_sessions s
        JOIN users_with_relations u ON u.id = s.user_id
        JOIN templates_with_relations t ON t.id = s.workout_template_id
      )
      SELECT s.*
      FROM sessions_with_relations s
      WHERE s.id = $1
    `, [id]);
    if (!rows[0]) {
      throw new ApiError(404, "Séance introuvable");
    }
    return makeWorkoutSession(rows[0]);
  }

  async findAll(): Promise<WorkoutSession[]> {
    const { rows } = await pool.query<WorkoutSessionRow>(`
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
      ),
      templates_with_relations AS MATERIALIZED (
        SELECT t.*, row_to_json(u) AS template_user,
          COALESCE((SELECT json_agg(row_to_json(e) ORDER BY te.position)
            FROM workout_template_exercises te JOIN exercises_with_relations e ON e.id = te.exercise_id
            WHERE te.workout_template_id = t.id), '[]'::json) AS exercises
        FROM workout_templates t JOIN users_with_relations u ON u.id = t.user_id
      ),
      sessions_with_relations AS MATERIALIZED (
        SELECT s.*, row_to_json(u) AS session_user, row_to_json(t) AS workout_template,
          COALESCE((SELECT json_agg(json_build_object('id', i.id::text, 'url', i.url) ORDER BY i.id)
            FROM workout_session_images si JOIN images i ON i.id = si.image_id
            WHERE si.workout_session_id = s.id), '[]'::json) AS pictures
        FROM workout_sessions s
        JOIN users_with_relations u ON u.id = s.user_id
        JOIN templates_with_relations t ON t.id = s.workout_template_id
      )
      SELECT s.*
      FROM sessions_with_relations s
      ORDER BY s.id
    `);
    return rows.map(makeWorkoutSession);
  }

  async create(session: WorkoutSession): Promise<WorkoutSession> {
    const { rows } = await pool.query(`WITH created AS (
      INSERT INTO workout_sessions (user_id, workout_template_id, date_of_workout, is_end)
      VALUES ($1, $2, $3, $4) RETURNING id
    ), pictures AS (
      INSERT INTO workout_session_images (workout_session_id, image_id)
      SELECT created.id, image_id FROM created CROSS JOIN unnest($5::bigint[]) AS images(image_id)
    ) SELECT id FROM created`, [session.user.id, session.workout_template.id, session.date_of_workout, session.is_end, (session.pictures ?? []).map((picture) => picture.id)]);
    const created = await this.findById(Number(rows[0].id));
    if (!created) throw new ApiError(404, "Séance introuvable");
    return created;
  }

  async update(session: WorkoutSession): Promise<WorkoutSession> {
    const { rows } = await pool.query(`WITH updated AS (
      UPDATE workout_sessions SET user_id = $1, workout_template_id = $2, date_of_workout = $3, is_end = $4
      WHERE id = $5 RETURNING id
    ), removed AS (
      DELETE FROM workout_session_images USING updated WHERE workout_session_images.workout_session_id = updated.id
      AND $6::bigint[] IS NOT NULL AND NOT (workout_session_images.image_id = ANY($6))
    ), added AS (
      INSERT INTO workout_session_images (workout_session_id, image_id)
      SELECT updated.id, image_id FROM updated CROSS JOIN unnest($6::bigint[]) AS images(image_id) ON CONFLICT DO NOTHING
    ) SELECT id FROM updated`, [session.user.id, session.workout_template.id, session.date_of_workout, session.is_end, session.id, session.pictures?.map((picture) => picture.id)]);
    if (!rows[0]) {
      throw new ApiError(404, "Séance introuvable");
    }
    return this.findById(Number(rows[0].id));
  }

  async delete(id: number): Promise<boolean> {
    const { rowCount } = await pool.query("DELETE FROM workout_sessions WHERE id = $1", [id]);
    if (rowCount === 0) {
      throw new ApiError(404, "Séance introuvable");
    }
    return true;
  }
}

export function makeWorkoutSession(row: WorkoutSessionRow): WorkoutSession {
  const date = typeof row.date_of_workout === "string" ? new Date(row.date_of_workout) : row.date_of_workout;
  const pictures = row.pictures.map((picture) => new Image(Number(picture.id), picture.url));
  return new WorkoutSession(Number(row.id), makeUser(row.session_user), makeWorkoutTemplate(row.workout_template), date, row.is_end, pictures);
}
