// import { DataSource, Repository } from 'typeorm';
// import UserEntity from '../../users/entities/user.entity';

// // @EntityRepository(UserEntity)
// // export class UserProvider extends Repository<UserEntity> { }

// export const UserProvider = [
//     {
//       provide: 'USER_REPOSITORY',
//       useFactory: (dataSource: DataSource) => dataSource.getRepository(UserEntity),
//       inject: ['DATA_SOURCE'],
//     },
// ];
