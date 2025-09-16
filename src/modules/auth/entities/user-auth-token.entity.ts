import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import UserEntity from '../../users/entities/user.entity';
import AbstractEntity from 'src/common/entities/abstract.entity';

@Entity('user_auth_token')
export default class UserAuthToken extends AbstractEntity {
    
    @Column({nullable: true})
    userId: number;

    @Column({type:"text"})
    token: string;

    @Column({ type: 'timestamp' })
    expiryDate: Date;

    // Define a many-to-one relation with the User table
    @ManyToOne(() => UserEntity, (user) => user.tokens, { onDelete: 'CASCADE' })
    user: UserEntity;
}
