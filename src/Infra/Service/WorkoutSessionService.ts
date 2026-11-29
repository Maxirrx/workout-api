import { WorkoutSession } from "../../Domain/Entity/WorkoutSession";
import { IWorkoutSessionRepository } from "../../Domain/Port/Out/Repository/IWorkoutSessionRepository";
import { IWorkoutSessionService } from "../../Domain/Port/Out/Service/IWorkoutSessionService";

export class WorkoutSessionService implements IWorkoutSessionService {
  constructor(private readonly repository: IWorkoutSessionRepository) {}
  findById(id: number): Promise<WorkoutSession | undefined> { return this.repository.findById(id); }
  findAll(): Promise<WorkoutSession[]> { return this.repository.findAll(); }
  create(session: WorkoutSession): Promise<WorkoutSession> { return this.repository.create(session); }
  update(session: WorkoutSession): Promise<WorkoutSession | undefined> { return this.repository.update(session); }
  delete(id: number): Promise<boolean> { return this.repository.delete(id); }
}
