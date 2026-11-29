import { ApiError } from "../../Utils/ApiError";
import { Muscle } from "../../Domain/Entity/Muscle";
import { IMuscleRepository } from "../../Domain/Port/Out/Repository/IMuscleRepository";
import { pool } from "../Config/db";

export class MuscleRepository implements IMuscleRepository {
  private readonly selectMuscle: string = `SELECT * FROM muscles`;

  private makeMuscle(row: Record<string, any>): Muscle {
    return new Muscle(Number(row.id), row.name);
  }

  async findById(id: number): Promise<Muscle | undefined> {
    const { rows } = await pool.query(`${this.selectMuscle} WHERE id = $1`, [id]);
    if (!rows[0]) {
      throw new ApiError(404, "Muscle introuvable");
    }
    return rows[0] && this.makeMuscle(rows[0]);
  }

  async findAll(): Promise<Muscle[]> {
    const { rows } = await pool.query(`${this.selectMuscle} ORDER BY id`);
    return rows.map((row) => this.makeMuscle(row));
  }

  async create(muscle: Muscle): Promise<Muscle> {
    const { rows } = await pool.query(`INSERT INTO muscles (name) VALUES ($1) RETURNING *`, [muscle.name]);
    return this.makeMuscle(rows[0]);
  }

  async update(muscle: Muscle): Promise<Muscle | undefined> {
    const { rows } = await pool.query(`UPDATE muscles SET name = $1 WHERE id = $2 RETURNING *`, [muscle.name, muscle.id]);
    if (!rows[0]) {
      throw new ApiError(404, "Muscle introuvable");
    }
    return this.makeMuscle(rows[0]);
  }

  async delete(id: number): Promise<boolean> {
    const { rowCount } = await pool.query(`DELETE FROM muscles WHERE id = $1`, [id]);
    if (rowCount === 0) {
      throw new ApiError(404, "Muscle introuvable");
    }
    return true;
  }
}
