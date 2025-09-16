import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import UserAuthToken from '../entities/user-auth-token.entity';
import { CreateUserAuthTokenDto } from '../dto/create-user-auth-token.dto';

@Injectable()
export class UserAuthTokenService {
    constructor(
        @InjectRepository(UserAuthToken)
        private readonly userAuthTokenRepository: Repository<UserAuthToken>,
    ) { }

    async createToken(createUserAuthTokenDto: CreateUserAuthTokenDto): Promise<UserAuthToken> {
        const token = this.userAuthTokenRepository.create(createUserAuthTokenDto);
        return await this.userAuthTokenRepository.save(token);
    }

    async deleteToken(token: string): Promise<void> {
    // Delete the token record based on the token value
    await this.userAuthTokenRepository.delete({ token });
}
}