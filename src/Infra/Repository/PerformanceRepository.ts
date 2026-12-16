import { ExerciceRow, makeExercice } from "./ExerciceRepository";
import { makeWorkoutSession, WorkoutSessionRow } from "./WorkoutSessionRepository";
import { Performance } from "../../Domain/Entity/Performance";
import { PerformanceStatus } from "../../Domain/Entity/PerformanceStatus";
import { IPerformanceRepository } from "../../Domain/Port/Out/Repository/IPerformanceRepository";
import { ApiError } from "../../Utils/ApiError";
import { pool } from "../Config/db";

interface PerformanceRow {
  id: string;
  exercise: ExerciceRow;
  session: WorkoutSessionRow;
  weight: string | null;
  rep: number | null;
  time_seconds: number | null;
  rest_seconds: number | null;
  status_id: string | null;
  status_name: string;
}

export class PerformanceRepository implements IPerformanceRepository {
  private makePerformance(row: PerformanceRow): Performance {
    const status = row.status_id == null ? null : new PerformanceStatus(Number(row.status_id), row.status_name);
    return new Performance(Number(row.id), makeExercice(row.exercise), row.weight === null ? undefined : Number(row.weight),
      row.rep ?? undefined, row.time_seconds ?? undefined, row.rest_seconds ?? undefined, makeWorkoutSession(row.session), status);
  }

  async findById(id: number): Promise<Performance> {
    const { rows } = await pool.query<PerformanceRow>(`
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
      ),
      performance_exercises AS NOT MATERIALIZED (
        SELECT e.id, row_to_json(e) AS exercise FROM exercises_with_relations e
      ),
      performance_sessions AS NOT MATERIALIZED (
        SELECT s.id, row_to_json(s) AS session FROM sessions_with_relations s
      )
      SELECT p.*, ps.name AS status_name, e.exercise, s.session
      FROM performances p
      JOIN performance_exercises e ON e.id = p.exercise_id
      JOIN performance_sessions s ON s.id = p.workout_session_id
      LEFT JOIN performance_statuses ps ON ps.id = p.status_id
      WHERE p.id = $1
    `, [id]);
    if (!rows[0]) {
      throw new ApiError(404, "Performance introuvable");
    }
    return this.makePerformance(rows[0]);
  }

  async findAll(): Promise<Performance[]> {
    const { rows } = await pool.query<PerformanceRow>(`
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
      ),
      performance_exercises AS MATERIALIZED (
        SELECT e.id, row_to_json(e) AS exercise FROM exercises_with_relations e
      ),
      performance_sessions AS MATERIALIZED (
        SELECT s.id, row_to_json(s) AS session FROM sessions_with_relations s
      )
      SELECT p.*, ps.name AS status_name, e.exercise, s.session
      FROM performances p
      JOIN performance_exercises e ON e.id = p.exercise_id
      JOIN performance_sessions s ON s.id = p.workout_session_id
      LEFT JOIN performance_statuses ps ON ps.id = p.status_id
      ORDER BY p.id
    `);
    return rows.map((row) => this.makePerformance(row));
  }

  async create(performance: Performance): Promise<Performance> {
    const { rows } = await pool.query(
      `INSERT INTO performances (workout_session_id, exercise_id, weight, rep, time_seconds, rest_seconds, status_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [performance.workout_session.id, performance.exercice.id, performance.weight, performance.rep, performance.time, performance.rest, performance.status?.id]
    );

    const created = await this.findById(Number(rows[0].id));
    if (!created) {
      throw new ApiError(404, "Performance créée mais introuvable");
    }
    return created;
  }

  async update(performance: Performance): Promise<Performance> {
    const { rows } = await pool.query(
      `UPDATE performances SET workout_session_id = $1, exercise_id = $2,
       weight = $3, rep = $4, time_seconds = $5, rest_seconds = $6, status_id = CASE WHEN $7 THEN $8 ELSE status_id END
       WHERE id = $9 RETURNING id`,
      [performance.workout_session.id, performance.exercice.id, performance.weight, performance.rep, performance.time, performance.rest, performance.status !== undefined, performance.status?.id, performance.id]
    );

    if (!rows[0]) {
      throw new ApiError(404, "Performance introuvable");
    }
    return this.findById(Number(rows[0].id));
  }

  async delete(id: number): Promise<boolean> {
    const { rowCount } = await pool.query("DELETE FROM performances WHERE id = $1", [id]);
    if (rowCount === 0) {
      throw new ApiError(404, "Performance introuvable");
    }
    return true;
  }
}
