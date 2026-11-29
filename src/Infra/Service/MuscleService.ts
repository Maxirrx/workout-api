import { Muscle } from "../../Domain/Entity/Muscle";
import { IMuscleRepository } from "../../Domain/Port/Out/Repository/IMuscleRepository";
import { IMuscleService } from "../../Domain/Port/Out/Service/IMuscleService";

export class MuscleService implements IMuscleService {
  constructor(private readonly repository: IMuscleRepository) {}

  findById(id: number): Promise<Muscle | undefined> { return this.repository.findById(id); }
  findAll(): Promise<Muscle[]> { return this.repository.findAll(); }
  create(muscle: Muscle): Promise<Muscle> { return this.repository.create(muscle); }
  update(muscle: Muscle): Promise<Muscle | undefined> { return this.repository.update(muscle); }
  delete(id: number): Promise<boolean> { return this.repository.delete(id); }
}
