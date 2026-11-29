import { ApiError } from "../../../Utils/ApiError";
import { NextFunction, Request, Response } from "express";
import { IMuscleService } from "../../../Domain/Port/Out/Service/IMuscleService";

export class MuscleController {
  constructor(private readonly service: IMuscleService) {}

  findById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = Number(req.params.id);
      if (!Number.isSafeInteger(id) || id <= 0) {
        throw new ApiError(400, "Identifiant invalide", "INVALID_ID");
      }

      const item = await this.service.findById(id);
      res.status(200).json(item);
    } catch (error) { next(error); }
  };

  findAll = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try { res.status(200).json(await this.service.findAll()); } catch (error) { next(error); }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (typeof req.body?.name !== "string") {
        throw new ApiError(400, "Données muscle invalides");
      }
      res.status(201).json(await this.service.create(req.body));
    } catch (error) { next(error); }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = Number(req.params.id);
      if (!Number.isSafeInteger(id) || id <= 0) {
        throw new ApiError(400, "Identifiant invalide", "INVALID_ID");
      }

      if (typeof req.body?.name !== "string") {
        throw new ApiError(400, "Données muscle invalides");
      }
      const item = await this.service.update({ ...req.body, id });
      res.status(200).json(item);
    } catch (error) { next(error); }
  };

  delete = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = Number(req.params.id);
      if (!Number.isSafeInteger(id) || id <= 0) {
        throw new ApiError(400, "Identifiant invalide", "INVALID_ID");
      }

      const deleted = await this.service.delete(id);
      res.status(200).json({ deleted });
    } catch (error) { next(error); }
  };
}
