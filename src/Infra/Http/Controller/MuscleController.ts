import { NextFunction, Request, Response } from "express";
import { IMuscleService } from "../../../Domain/Port/Out/Service/IMuscleService";

export class MuscleController {
  constructor(private readonly service: IMuscleService) {}

  findById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const item = await this.service.findById(Number(req.params.id));
      res.status(200).json(item);
    } catch (error) { next(error); }
  };

  findAll = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try { res.status(200).json(await this.service.findAll()); } catch (error) { next(error); }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try { res.status(201).json(await this.service.create(req.body)); } catch (error) { next(error); }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const item = await this.service.update({ ...req.body, id: Number(req.params.id) });
      res.status(200).json(item);
    } catch (error) { next(error); }
  };

  delete = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const deleted = await this.service.delete(Number(req.params.id));
      res.status(200).json({ deleted });
    } catch (error) { next(error); }
  };
}
