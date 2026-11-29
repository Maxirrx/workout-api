
import { WorkoutTemplate } from "../../../Entity/WorkoutTemplate";

export abstract class IWorkoutTemplateService {
  abstract create(workoutTemplate: WorkoutTemplate): Promise<WorkoutTemplate>;
  abstract findById(id: number): Promise<WorkoutTemplate>;
  abstract findAll(): Promise<WorkoutTemplate[]>;
  abstract update(workoutTemplate: WorkoutTemplate): Promise<WorkoutTemplate>;
  abstract delete(id: number): Promise<boolean>;
}
