import { ApiError } from "../../../Utils/ApiError";
import { Request, Response, NextFunction } from "express";
import { inject, injectable } from "tsyringe";
import { User } from "../../../Domain/Entity/User";
import { IUserService } from "../../../Domain/Port/Out/Service/IUserService";

@injectable()
export class UserController {
  constructor(private readonly userService: IUserService) {}

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { name, email, password, is_public, is_enable, phone, picture } = req.body;

      if (typeof name !== "string" || typeof email !== "string" || typeof password !== "string") {
        throw new ApiError(400, "Données utilisateur invalides");
      }

      const user = new User(1, name, email, password, is_public, is_enable, undefined, phone, picture);

      const createdUser = await this.userService.create(user);

      res.status(201).json({ message: "Utilisateur créé avec succès", user: createdUser });
    } catch (error) {
      next(error);
    }
  };

  findByName = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const name = req.params.name;

      if (typeof name !== "string") {
        throw new ApiError(400, "name invalide");
      }

      const exists = await this.userService.findByName(name);

      res.status(200).json({ exists });
    } catch (error) {
      next(error);
    }
  };

  findByEmail = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const email = req.params.email;

      if (typeof email !== "string") {
        throw new ApiError(400, "email invalide");
      }

      const exists = await this.userService.findByEmail(email);

      res.status(200).json({ exists });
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

      const exists = await this.userService.findByID(id);

      res.status(200).json({ exists });
    } catch (error) {
      next(error);
    }
  };

  findAll = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const exists = await this.userService.findAll();

      res.status(200).json({ exists });
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = Number(req.params.id);
      const { name, email, password, is_public, is_enable, phone, picture } = req.body;
      if (!Number.isSafeInteger(id) || id <= 0) {
        throw new ApiError(400, "Identifiant invalide", "INVALID_ID");
      }
      if (typeof name !== "string" || typeof email !== "string" || typeof password !== "string") {
        throw new ApiError(400, "Données utilisateur invalides");
      }

      const user = { id, name, email, password, is_public, is_enable, phone, picture } as User;

      const updatedUser = await this.userService.update(user);

      res.status(200).json({ user: updatedUser });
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

      const deleted = await this.userService.delete(id);

      res.status(200).json({ deleted });
    } catch (error) {
      next(error);
    }
  };

  disable = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = Number(req.params.id);

      if (!Number.isSafeInteger(id) || id <= 0) {
        throw new ApiError(400, "Identifiant invalide", "INVALID_ID");
      }

      const disabled = await this.userService.disable(id);

      res.status(200).json({ disabled });
    } catch (error) {
      next(error);
    }
  };

  enable = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = Number(req.params.id);

      if (!Number.isSafeInteger(id) || id <= 0) {
        throw new ApiError(400, "Identifiant invalide", "INVALID_ID");
      }

      const enabled = await this.userService.enable(id);

      res.status(200).json({ enabled });
    } catch (error) {
      next(error);
    }
  };
}
