import { Exercice } from "../../../Entity/Exercice";

export abstract class IExerciceRepository {
  abstract findById(id: number): Promise<Exercice>;
  abstract findAll(): Promise<Exercice[]>;
  abstract create(exercice: Exercice): Promise<Exercice>;
  abstract update(exercice: Exercice): Promise<Exercice>;
  abstract delete(id: number): Promise<boolean>;
}
