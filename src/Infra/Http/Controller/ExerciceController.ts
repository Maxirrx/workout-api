import { ApiError } from "../../../Utils/ApiError";
import { Request, Response, NextFunction } from "express";
import { injectable } from "tsyringe";
import { Exercice } from "../../../Domain/Entity/Exercice";
import { Muscle } from "../../../Domain/Entity/Muscle";
import { User } from "../../../Domain/Entity/User";
import { IExerciceService } from "../../../Domain/Port/Out/Service/IExerciceService";

@injectable()
export class ExerciceController {
  constructor(private readonly exerciceService: IExerciceService) {}

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { name, muscle_1, muscle_2, muscle_3, user, is_public, picture } = req.body;

      if (typeof name !== "string" || !muscle_1 || !user || typeof is_public !== "boolean") {
        throw new ApiError(400, "Données exercice invalides");
      }

      const exercice = new Exercice(0, name, muscle_1 as Muscle, muscle_2 as Muscle | undefined, muscle_3 as Muscle | undefined, user as User, is_public, picture);

      const createdExercice = await this.exerciceService.create(exercice);

      res.status(201).json({ message: "Exercice créé avec succès", exercice: createdExercice });
    } catch (error) {
      next(error);
    }
  };

  findById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = Number(req.params.id);

      if (!Number.isSafeInteger(id) || id <= 0) {
        throw new ApiError(400, "Identifiant invalide", "INVALID_ID");
      }

      const exercice = await this.exerciceService.findById(id);


      res.status(200).json({ exercice });
    } catch (error) {
      next(error);
    }
  };

  findAll = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const exercices = await this.exerciceService.findAll();

      res.status(200).json({ exercices: exercices ?? [] });
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = Number(req.params.id);
      const { name, muscle_1, muscle_2, muscle_3, user, is_public, picture } = req.body;

      if (!Number.isSafeInteger(id) || id <= 0) {
        throw new ApiError(400, "Identifiant invalide", "INVALID_ID");
      }

      if (typeof name !== "string" || !muscle_1 || !user || typeof is_public !== "boolean") {
        throw new ApiError(400, "Données exercice invalides");
      }

      const exercice = new Exercice(id, name, muscle_1 as Muscle, muscle_2 as Muscle | undefined, muscle_3 as Muscle | undefined, user as User, is_public, picture);

      const updatedExercice = await this.exerciceService.update(exercice);

      res.status(200).json({ exercice: updatedExercice });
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

      const deleted = await this.exerciceService.delete(id);

      res.status(200).json({ deleted });
    } catch (error) {
      next(error);
    }
  };
}
