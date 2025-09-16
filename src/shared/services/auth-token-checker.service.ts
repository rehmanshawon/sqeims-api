import { Injectable } from "@nestjs/common";
import UserAuthToken from "src/modules/auth/entities/user-auth-token.entity";
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
@Injectable()
export class AuthTokenCheckerService {
    constructor(
        @InjectRepository(UserAuthToken)
        private readonly userAuthTokenRepository: Repository<UserAuthToken>,
        ) { }

    // Filter by token
    async findByToken(token: string): Promise<UserAuthToken | undefined> {
        // Find the token in the database
        return await this.userAuthTokenRepository.findOne({
            where: { token },
        });
    }

}