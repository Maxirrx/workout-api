import { WorkoutSession } from "../../../Entity/WorkoutSession";

export abstract class IWorkoutSessionRepository {
  abstract findById(id: number): Promise<WorkoutSession>;
  abstract findAll(): Promise<WorkoutSession[]>;
  abstract create(session: WorkoutSession): Promise<WorkoutSession>;
  abstract update(session: WorkoutSession): Promise<WorkoutSession>;
  abstract delete(id: number): Promise<boolean>;
}
