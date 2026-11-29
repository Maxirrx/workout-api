import { Muscle } from "../../../Entity/Muscle";

export abstract class IMuscleService {
  abstract findById(id: number): Promise<Muscle>;
  abstract findAll(): Promise<Muscle[]>;
  abstract create(muscle: Muscle): Promise<Muscle>;
  abstract update(muscle: Muscle): Promise<Muscle>;
  abstract delete(id: number): Promise<boolean>;
}
