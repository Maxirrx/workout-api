import { WorkoutSession } from "../../Domain/Entity/WorkoutSession";
import { Image } from "../../Domain/Entity/Image";
import { IUserRepository } from "../../Domain/Port/Out/Repository/IUserRepository";
import { IWorkoutTemplateRepository } from "../../Domain/Port/Out/Repository/IWorkoutTemplateRepository";
import { IWorkoutSessionRepository } from "../../Domain/Port/Out/Repository/IWorkoutSessionRepository";
import { ApiError } from "../../Utils/ApiError";
import { pool } from "../Config/db";

export class WorkoutSessionRepository implements IWorkoutSessionRepository {
  private readonly selectWorkoutSession: string = `SELECT s.*, ARRAY(
    SELECT json_build_object('id', i.id::text, 'url', i.url) FROM workout_session_images si
    JOIN images i ON i.id = si.image_id WHERE si.workout_session_id = s.id ORDER BY i.id
  ) AS pictures FROM workout_sessions s`;

  constructor(private readonly users: IUserRepository, private readonly templates: IWorkoutTemplateRepository) {}

  private async makeWorkoutSession(row: Record<string, any>): Promise<WorkoutSession> {
    const user = await this.users.findById(Number(row.user_id));
    const template = await this.templates.findById(Number(row.workout_template_id));
    if (!user || !template) throw new ApiError(404, "Utilisateur ou modèle introuvable");
    const pictures = row.pictures.map((picture: { id: string; url: string }) => new Image(Number(picture.id), picture.url));
    return new WorkoutSession(Number(row.id), user, template, row.date_of_workout, row.is_end, pictures);
  }

  async findById(id: number): Promise<WorkoutSession | undefined> {
    const { rows } = await pool.query(`${this.selectWorkoutSession} WHERE s.id = $1`, [id]);
    if (!rows[0]) {
      throw new ApiError(404, "Séance introuvable");
    }
    return rows[0] && this.makeWorkoutSession(rows[0]);
  }

  async findAll(): Promise<WorkoutSession[]> {
    const { rows } = await pool.query(`${this.selectWorkoutSession} ORDER BY s.id`);
    return Promise.all(rows.map((row) => this.makeWorkoutSession(row)));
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

  async update(session: WorkoutSession): Promise<WorkoutSession | undefined> {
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
