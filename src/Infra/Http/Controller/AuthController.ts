import { NextFunction, Request, RequestHandler, Response } from "express";
import { ApiError } from "../../../Utils/ApiError";
import { AuthService } from "../../Service/AuthService";

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const retryAfter = this.authService.checkLoginRateLimit(req.ip ?? req.socket.remoteAddress ?? "unknown");
      if (retryAfter !== undefined) {
        res.set("Retry-After", String(retryAfter));
        throw new ApiError(429, "Trop de tentatives de connexion", "LOGIN_RATE_LIMIT");
      }

      const { email, password } = req.body ?? {};
      if (typeof email !== "string" || !email.trim() || typeof password !== "string" || !password) {
        throw new ApiError(400, "Email et mot de passe requis", "INVALID_LOGIN");
      }
      res.set("Cache-Control", "no-store").json(await this.authService.login(email, password));
    } catch (error) {
      next(error);
    }
  };

  refresh = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      res.set("Cache-Control", "no-store").json(await this.authService.refresh(req.body?.refreshToken));
    } catch (error) {
      next(error);
    }
  };

  logout = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await this.authService.logout(req.body?.refreshToken);
      res.status(204).end();
    } catch (error) {
      next(error);
    }
  };

  authenticate(area: "app" | "wm"): RequestHandler {
    return async (req, res, next): Promise<void> => {
      try {
        const token = /^Bearer\s+(\S+)$/i.exec(req.get("Authorization") ?? "")?.[1];
        if (!token) throw new ApiError(401, "Jeton d’accès Bearer requis", "MISSING_ACCESS_TOKEN");

        const account = await this.authService.verifyAccessToken(token);
        if (area === "wm" && !account.isWmAdmin) {
          throw new ApiError(403, "Droits administrateur requis", "FORBIDDEN");
        }
        next();
      } catch (error) {
        if (error instanceof ApiError && error.statusCode === 401) res.set("WWW-Authenticate", "Bearer");
        next(error);
      }
    };
  }
}
