import { Muscle } from "../../../Entity/Muscle";

export abstract class IMuscleRepository {
  abstract findById(id: number): Promise<Muscle | undefined>;
  abstract findAll(): Promise<Muscle[]>;
  abstract create(muscle: Muscle): Promise<Muscle>;
  abstract update(muscle: Muscle): Promise<Muscle | undefined>;
  abstract delete(id: number): Promise<boolean>;
}
