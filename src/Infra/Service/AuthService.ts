import { User } from "../../Domain/Entity/User";
import { IUserRepository } from "../../Domain/Port/Out/Repository/IUserRepository";
import bcrypt from "bcrypt";
import jwt from 'jsonwebtoken';
import { ApiError } from "../../Utils/ApiError";
import "dotenv/config";
import crypto from "crypto";
import { AuthSessionRepository } from "../Repository/AuthSessionRepository";


export class AuthService{

    constructor(public userRepository: IUserRepository, private readonly authSessionRepository = new AuthSessionRepository()) {}

    async login(email : string, password : string){
        const user = await this.checkLogin(email, password)
        const jwt = await this.createJWT(Number(user.id))
        const refreshToken = await this.createRefreshToken()
        await this.storeRefreshToken(user.id, refreshToken)
        return {
            jwt,
            refreshToken
        }
    }

    async checkLogin(email : string, password : string): Promise<User>{
        try{
            const user = await this.userRepository.findByEmail(email)
            if(await bcrypt.compare(password, user.password)){
                return user
            }
            throw new Error('Mot de passe incorrect !')
        }catch(e){
            throw new ApiError(400, "Email ou mot de passe incorrect")
        }
    }

    async createJWT(user_id : number) {
        return jwt.sign( { sub: String(user_id) },process.env["JWT_PRIVATE_KEY"]!,{ expiresIn: process.env["JWT_LIFETIME"]! as jwt.SignOptions["expiresIn"]})
    }

    async createRefreshToken() {
        return crypto.randomBytes(64).toString("hex");
    }
    
    async hashRefreshToken(token: string) {
        return crypto.createHash("sha256").update(token).digest("hex");
    }

    async storeRefreshToken(userId: number, token: string): Promise<void> {
        const lifetimeSeconds = Number(process.env["REFRESH_TOKEN_LIFETIME"]?.trim() || 2_592_000);
        if (!Number.isSafeInteger(lifetimeSeconds) || lifetimeSeconds <= 0) {
            throw new Error("REFRESH_TOKEN_LIFETIME doit être une durée entière positive en secondes");
        }

        const tokenHash = await this.hashRefreshToken(token);
        await this.authSessionRepository.create(userId, tokenHash, lifetimeSeconds);
    }
    
    async verifyAccessToken(token: string) {
        try {
            const payload = jwt.verify(token, process.env.JWT_PRIVATE_KEY!);
            return payload;
        } catch {
            throw new ApiError(403, "Vous ne pouvez pas accéder a cette ressource");
        }
    }
}
