import { ExerciceRow, makeExercice } from "./ExerciceRepository";
import { makeUser, UserRow } from "./UserRepository";
import { WorkoutTemplate } from "../../Domain/Entity/WorkoutTemplate";
import { IWorkoutTemplateRepository } from "../../Domain/Port/Out/Repository/IWorkoutTemplateRepository";
import { ApiError } from "../../Utils/ApiError";
import { pool } from "../Config/db";

type DatabaseId = string | number;

export interface WorkoutTemplateRow {
  id: DatabaseId;
  name: string;
  template_user: UserRow;
  exercises: ExerciceRow[];
  is_public: boolean;
}

export class WorkoutTemplateRepository implements IWorkoutTemplateRepository {
  async create(template: WorkoutTemplate): Promise<WorkoutTemplate> {
    const result = await pool.query(
      `INSERT INTO workout_templates (name, user_id, is_public)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [template.name, template.user.id, template.is_public]
    );

    const id = Number(result.rows[0].id);

    await pool.query(
      `INSERT INTO workout_template_exercises (workout_template_id, exercise_id, position)
       SELECT $1, exercise_id, position
       FROM unnest($2::bigint[]) WITH ORDINALITY AS exercices(exercise_id, position)`,
      [id, template.exercices.map((exercice) => exercice.id)]
    );

    return this.findById(id);
  }

  async delete(id: number): Promise<boolean> {
    const result = await pool.query(`DELETE FROM workout_templates WHERE id = $1`, [id]);

    if (result.rowCount === 0) {
      throw new ApiError(404, "WorkoutTemplate introuvable");
    }

    return true;
  }

  async update(template: WorkoutTemplate): Promise<WorkoutTemplate> {
    const result = await pool.query(
      `UPDATE workout_templates
       SET name = $1, user_id = $2, is_public = $3
       WHERE id = $4
       RETURNING id`,
      [template.name, template.user.id, template.is_public, template.id]
    );

    if (result.rowCount === 0) {
      throw new ApiError(404, "WorkoutTemplate introuvable");
    }

    await pool.query(
      `DELETE FROM workout_template_exercises
       WHERE workout_template_id = $1`,
      [template.id]
    );

    await pool.query(
      `INSERT INTO workout_template_exercises (workout_template_id, exercise_id, position)
       SELECT $1, exercise_id, position
       FROM unnest($2::bigint[]) WITH ORDINALITY AS exercices(exercise_id, position)`,
      [template.id, template.exercices.map((exercice) => exercice.id)]
    );

    return this.findById(template.id);
  }

  async findById(id: number): Promise<WorkoutTemplate> {
    const { rows } = await pool.query<WorkoutTemplateRow>(`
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
      )
      SELECT t.*
      FROM templates_with_relations t
      WHERE t.id = $1
    `, [id]);

    if (!rows[0]) {
      throw new ApiError(404, "WorkoutTemplate introuvable");
    }

    return makeWorkoutTemplate(rows[0]);
  }

  async findAll(): Promise<WorkoutTemplate[]> {
    const { rows } = await pool.query<WorkoutTemplateRow>(`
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
      )
      SELECT t.*
      FROM templates_with_relations t
      ORDER BY t.id
    `);
    return rows.map(makeWorkoutTemplate);
  }
}

export function makeWorkoutTemplate(row: WorkoutTemplateRow): WorkoutTemplate {
  return new WorkoutTemplate(Number(row.id), row.name, makeUser(row.template_user), row.exercises.map(makeExercice), row.is_public);
}
