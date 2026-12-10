import { inject, injectable } from "tsyringe";
import { User } from "../Entity/User";
import { IUserRepository } from "../Port/Out/Repository/IUserRepository";
import { ApiError } from "../../Utils/ApiError";

@injectable()
export class DUserService {
  constructor(@inject("IUserRepository") private readonly userRepository: IUserRepository) {}

  async canCreateUser(user: User): Promise<void> {
    user.checkPassword();

    try {
      await this.userRepository.findByEmail(user.email);
      throw new ApiError(409, "Il existe déjà un compte qui utilise cette adresse email", "EMAIL_ALREADY_EXISTS");
    } catch (error) {
      if (!(error instanceof ApiError) || error.statusCode !== 404) throw error;
    }

    try {
      await this.userRepository.findByName(user.name);
      throw new ApiError(409, "Il existe déjà un compte qui utilise ce nom", "USERNAME_ALREADY_EXISTS");
    } catch (error) {
      if (!(error instanceof ApiError) || error.statusCode !== 404) throw error;
    }
  }
}
