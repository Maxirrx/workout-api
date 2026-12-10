import { User } from "../../Domain/Entity/User";
import { IUserRepository } from "../../Domain/Port/Out/Repository/IUserRepository";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { ApiError } from "../../Utils/ApiError";
import "dotenv/config";
import crypto from "crypto";
import { AuthSessionRepository } from "../Repository/AuthSessionRepository";


export class AuthService {
  private readonly loginAttempts = new Map<string, number>();
  private loginWindowEnd = 0;

  constructor(private readonly userRepository: IUserRepository, private readonly authSessionRepository = new AuthSessionRepository()) {}

  checkLoginRateLimit(ip: string): number | undefined {
    const now = Date.now();
    if (now >= this.loginWindowEnd) {
      this.loginAttempts.clear();
      this.loginWindowEnd = now + 15 * 60 * 1000;
    }

    const attempts = this.loginAttempts.get(ip) ?? 0;
    if (attempts >= 10 || (attempts === 0 && this.loginAttempts.size >= 10_000)) {
      return Math.ceil((this.loginWindowEnd - now) / 1000);
    }

    this.loginAttempts.set(ip, attempts + 1);
    return undefined;
  }

  async login(email: string, password: string): Promise<{ jwt: string; refreshToken: string }> {
    const user = await this.checkLogin(email, password);
    const accessToken = this.createJWT(user.id);
    const refreshToken = this.createRefreshToken();
    await this.storeRefreshToken(user.id, refreshToken);
    return { jwt: accessToken, refreshToken };
  }

  async checkLogin(email: string, password: string): Promise<User> {
    const invalidCredentials = new ApiError(401, "Email ou mot de passe incorrect", "INVALID_CREDENTIALS");
    if (Buffer.byteLength(password, "utf8") > 72) throw invalidCredentials;

    const user = await this.userRepository.findByEmail(email.trim()).catch((error: unknown) => {
      if (error instanceof ApiError && error.statusCode === 404) throw invalidCredentials;
      throw error;
    });
    if (!(await bcrypt.compare(password, user.password)) || !user.is_enable) throw invalidCredentials;
    return user;
  }

  createJWT(userId: number): string {
    const { secret, lifetime } = this.signingConfig();
    return jwt.sign({ sub: String(userId) }, secret, { expiresIn: lifetime, algorithm: "HS256" });
  }

  createRefreshToken(): string {
    return crypto.randomBytes(64).toString("hex");
  }

  hashRefreshToken(token: string): string {
    return crypto.createHash("sha256").update(token).digest("hex");
  }

  async storeRefreshToken(userId: number, token: string): Promise<void> {
    const lifetimeSeconds = Number(process.env["REFRESH_TOKEN_LIFETIME"]?.trim() || 2_592_000);
    if (!Number.isSafeInteger(lifetimeSeconds) || lifetimeSeconds <= 0) {
      throw new Error("REFRESH_TOKEN_LIFETIME doit être une durée entière positive en secondes");
    }

    if (!(await this.authSessionRepository.create(userId, this.hashRefreshToken(token), lifetimeSeconds))) {
      throw new ApiError(401, "Email ou mot de passe incorrect", "INVALID_CREDENTIALS");
    }
  }

  async refresh(token: unknown): Promise<{ jwt: string; refreshToken: string }> {
    const tokenHash = this.hashPresentedRefreshToken(token);
    const { secret, lifetime } = this.signingConfig();
    const refreshToken = this.createRefreshToken();
    const userId = await this.authSessionRepository.rotate(tokenHash, this.hashRefreshToken(refreshToken));
    if (userId === undefined) throw new ApiError(401, "Session invalide ou expirée", "INVALID_SESSION");
    return { jwt: jwt.sign({ sub: String(userId) }, secret, { expiresIn: lifetime, algorithm: "HS256" }), refreshToken };
  }

  async logout(token: unknown): Promise<void> {
    await this.authSessionRepository.revoke(this.hashPresentedRefreshToken(token));
  }

  async verifyAccessToken(token: string): Promise<{ userId: number; isWmAdmin: boolean }> {
    const { secret } = this.signingConfig();
    let userId: number;
    try {
      const payload = jwt.verify(token, secret, { algorithms: ["HS256"] });
      if (typeof payload === "string" || typeof payload.exp !== "number" || typeof payload.sub !== "string" || !/^[1-9]\d*$/.test(payload.sub)) {
        throw new Error();
      }
      userId = Number(payload.sub);
      if (!Number.isSafeInteger(userId)) throw new Error();
    } catch {
      throw new ApiError(401, "Jeton d’accès invalide ou expiré", "INVALID_ACCESS_TOKEN");
    }

    const account = await this.authSessionRepository.findActiveAccount(userId);
    if (!account) throw new ApiError(401, "Compte indisponible", "INVALID_ACCESS_TOKEN");
    return { userId, ...account };
  }

  private signingConfig(): { secret: string; lifetime: jwt.SignOptions["expiresIn"] } {
    const secret = process.env["JWT_PRIVATE_KEY"];
    const duration = process.env["JWT_LIFETIME"]?.trim() || "15m";
    if (!secret?.trim()) throw new Error("JWT_PRIVATE_KEY doit être renseigné");
    if (!/^[1-9]\d{0,7}[smhd]?$/.test(duration)) throw new Error("JWT_LIFETIME doit être une durée positive, par exemple 15m");
    const lifetime = /^\d+$/.test(duration) ? Number(duration) : (duration as jwt.SignOptions["expiresIn"]);
    return { secret, lifetime };
  }

  private hashPresentedRefreshToken(token: unknown): string {
    if (typeof token !== "string" || !/^[0-9a-f]{128}$/.test(token)) {
      throw new ApiError(400, "Refresh token invalide", "INVALID_REFRESH_TOKEN");
    }
    return this.hashRefreshToken(token);
  }
}
