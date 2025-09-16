import { DataSource, DataSourceOptions } from "typeorm";
import { ConfigService } from '@nestjs/config';
import { config } from 'dotenv';

config();

const configService = new ConfigService();

const isSslEnabled = configService.get<string>('DB_SSL') ? true : false ;
const SSL = configService.get<string>('DB_SSL');

const sslOptions = isSslEnabled
  ? {
      rejectUnauthorized: true,
      ca: Buffer.from(SSL, 'base64').toString('utf-8')
    }
  : undefined;

export const dataSourceOptions: DataSourceOptions = {
    type: 'mysql',
    host: configService.get<string>('DB_HOST'),
    port: configService.get<number>('DB_PORT'),
    username: configService.get<string>('DB_USERNAME'),
    password: configService.get<string>('DB_PASSWORD'),
    database: configService.get<string>('DB_DATABASE'),
    entities: ['dist/modules/**/entities/*.entity{.ts,.js}'],
    migrations: ['dist/db/migrations/*{.ts,.js}'],
    synchronize: configService.get<boolean>('DB_SYNC'),
    logging: configService.get<boolean>('DB_LOGGING'),
    migrationsTableName: '_migrations',
    ssl: sslOptions
};

