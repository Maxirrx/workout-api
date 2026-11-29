import { ApiError } from "../../../Utils/ApiError";
import { WorkoutSession } from "../../../Domain/Entity/WorkoutSession";
import { NextFunction, Request, Response } from "express";
import { IWorkoutSessionService } from "../../../Domain/Port/Out/Service/IWorkoutSessionService";

export class WorkoutSessionController {
  constructor(private readonly service: IWorkoutSessionService) {}

  findById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = Number(req.params.id);
      if (!Number.isSafeInteger(id) || id <= 0) {
        throw new ApiError(400, "Identifiant invalide", "INVALID_ID");
      }

      const item = await this.service.findById(id);
      res.status(200).json(item);
    } catch (error) {
      next(error);
    }
  };

  findAll = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      res.status(200).json(await this.service.findAll());
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { user, workout_template, date_of_workout, is_end, pictures } = req.body;
      const date = new Date(date_of_workout);
      if (!user || !workout_template || Number.isNaN(date.getTime()) || typeof is_end !== "boolean" || (pictures !== undefined && !Array.isArray(pictures))) {
        throw new ApiError(400, "Données séance invalides");
      }
      const session = new WorkoutSession(0, user, workout_template, date, is_end, pictures);
      res.status(201).json(await this.service.create(session));
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = Number(req.params.id);
      if (!Number.isSafeInteger(id) || id <= 0) {
        throw new ApiError(400, "Identifiant invalide", "INVALID_ID");
      }

      const { user, workout_template, date_of_workout, is_end, pictures } = req.body;
      const date = new Date(date_of_workout);
      if (!user || !workout_template || Number.isNaN(date.getTime()) || typeof is_end !== "boolean" || !Array.isArray(pictures)) {
        throw new ApiError(400, "Données séance invalides");
      }
      const session = new WorkoutSession(id, user, workout_template, date, is_end, pictures);
      const item = await this.service.update(session);
      res.status(200).json(item);
    } catch (error) {
      next(error);
    }
  };

  delete = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = Number(req.params.id);
      if (!Number.isSafeInteger(id) || id <= 0) {
        throw new ApiError(400, "Identifiant invalide", "INVALID_ID");
      }

      const deleted = await this.service.delete(id);
      res.status(200).json({ deleted });
    } catch (error) {
      next(error);
    }
  };
}
