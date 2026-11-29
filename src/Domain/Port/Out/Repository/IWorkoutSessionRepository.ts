import { WorkoutSession } from "../../../Entity/WorkoutSession";

export abstract class IWorkoutSessionRepository {
  abstract findById(id: number): Promise<WorkoutSession | undefined>;
  abstract findAll(): Promise<WorkoutSession[]>;
  abstract create(session: WorkoutSession): Promise<WorkoutSession>;
  abstract update(session: WorkoutSession): Promise<WorkoutSession | undefined>;
  abstract delete(id: number): Promise<boolean>;
}
