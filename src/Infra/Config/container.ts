import "reflect-metadata";
import { container } from "tsyringe";

import { userRepository } from "../Repository/UserRepository";
import { UserService } from "../Service/UserService";
import { AuthSessionRepository } from "../Repository/AuthSessionRepository";
import { AuthService } from "../Service/AuthService";
import { AuthController } from "../Http/Controller/AuthController";
import { DUserService } from "../../Domain/Service/DUserService";
import { UserController } from "../Http/Controller/UserController";
import { IUserService } from "../../Domain/Port/Out/Service/IUserService";
import { IExerciceRepository } from "../../Domain/Port/Out/Repository/IExerciceRepository";
import { ExerciceRepository } from "../Repository/ExerciceRepository";
import { ExerciceService } from "../Service/ExerciceService";
import { IExerciceService } from "../../Domain/Port/Out/Service/IExerciceService";
import { ExerciceController } from "../Http/Controller/ExerciceController";
import { IUserRepository } from "../../Domain/Port/Out/Repository/IUserRepository";
import { IWorkoutTemplateRepository } from "../../Domain/Port/Out/Repository/IWorkoutTemplateRepository";
import { IWorkoutTemplateService } from "../../Domain/Port/Out/Service/IWorkoutTemplateService";
import { WorkoutTemplateRepository } from "../Repository/WorkoutTemplateRepository";
import { WorkoutTemplateService } from "../Service/WorkoutTemplateService";
import { WorkoutTemplateController } from "../Http/Controller/WorkoutTemplateController";

import { IPerformanceRepository } from "../../Domain/Port/Out/Repository/IPerformanceRepository";
import { IPerformanceService } from "../../Domain/Port/Out/Service/IPerformanceService";
import { PerformanceController } from "../Http/Controller/PerformanceController";
import { PerformanceRepository } from "../Repository/PerformanceRepository";
import { PerformanceService } from "../Service/PerformanceService";

// ==================== USER ====================

container.register<IUserRepository>("IUserRepository", { useClass: userRepository });

container.register(DUserService, { useFactory: (c) => new DUserService(c.resolve<IUserRepository>("IUserRepository")) });

container.register(UserService, { useFactory: (c) => new UserService(c.resolve<IUserRepository>("IUserRepository"), c.resolve(DUserService)) });

container.register("IUserService", { useFactory: (c) => c.resolve(UserService) });

container.register(UserController, { useFactory: (c) => new UserController(c.resolve(UserService)) });

container.register(AuthSessionRepository, { useClass: AuthSessionRepository });
container.register(AuthService, { useFactory: (c) => new AuthService(c.resolve<IUserRepository>("IUserRepository"), c.resolve(AuthSessionRepository)) });
container.register(AuthController, { useFactory: (c) => new AuthController(c.resolve(AuthService)) });

// ==================== EXERCICE ====================

container.register<IExerciceRepository>("IExerciceRepository", { useFactory: (c) => new ExerciceRepository(c.resolve<IUserRepository>("IUserRepository")) });

container.register(ExerciceService, { useFactory: (c) => new ExerciceService(c.resolve<IExerciceRepository>("IExerciceRepository")) });

container.register<IExerciceService>("IExerciceService", { useFactory: (c) => c.resolve(ExerciceService) });

container.register(ExerciceController, { useFactory: (c) => new ExerciceController(c.resolve(ExerciceService)) });

// ==================== WORKOUT TEMPLATE ====================

container.register<IWorkoutTemplateRepository>("IWorkoutTemplateRepository", {
  useFactory: (c) => new WorkoutTemplateRepository(c.resolve<IUserRepository>("IUserRepository"), c.resolve<IExerciceRepository>("IExerciceRepository"))
});

container.register(WorkoutTemplateService, { useFactory: (c) => new WorkoutTemplateService(c.resolve<IWorkoutTemplateRepository>("IWorkoutTemplateRepository")) });

container.register<IWorkoutTemplateService>("IWorkoutTemplateService", { useFactory: (c) => c.resolve(WorkoutTemplateService) });

container.register(WorkoutTemplateController, { useFactory: (c) => new WorkoutTemplateController(c.resolve(WorkoutTemplateService)) });

// ==================== PERFORMANCE ====================

container.register<IPerformanceRepository>("IPerformanceRepository", { useFactory: (c) => new PerformanceRepository(c.resolve<IExerciceRepository>("IExerciceRepository")) });

container.register(PerformanceService, { useFactory: (c) => new PerformanceService(c.resolve<IPerformanceRepository>("IPerformanceRepository")) });

container.register<IPerformanceService>("IPerformanceService", { useFactory: (c) => c.resolve(PerformanceService) });

container.register(PerformanceController, { useFactory: (c) => new PerformanceController(c.resolve<IPerformanceService>("IPerformanceService")) });

import { MuscleRepository } from "../Repository/MuscleRepository";
import { MuscleService } from "../Service/MuscleService";
import { MuscleController } from "../Http/Controller/MuscleController";

container.register(MuscleRepository, { useFactory: (c) => new MuscleRepository() });
container.register(MuscleService, { useFactory: (c) => new MuscleService(c.resolve(MuscleRepository)) });
container.register(MuscleController, { useFactory: (c) => new MuscleController(c.resolve(MuscleService)) });

import { WorkoutSessionRepository } from "../Repository/WorkoutSessionRepository";
import { WorkoutSessionService } from "../Service/WorkoutSessionService";
import { WorkoutSessionController } from "../Http/Controller/WorkoutSessionController";

container.register(WorkoutSessionRepository, {
  useFactory: (c) => new WorkoutSessionRepository(c.resolve<IUserRepository>("IUserRepository"), c.resolve<IWorkoutTemplateRepository>("IWorkoutTemplateRepository"))
});
container.register(WorkoutSessionService, { useFactory: (c) => new WorkoutSessionService(c.resolve(WorkoutSessionRepository)) });
container.register(WorkoutSessionController, { useFactory: (c) => new WorkoutSessionController(c.resolve(WorkoutSessionService)) });
