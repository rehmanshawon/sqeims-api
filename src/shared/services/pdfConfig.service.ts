import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import * as fs from "fs";

@Injectable()
export class PdfConfigService {
  constructor(private configService: ConfigService) {}

  public pdfHeader(doc: any): any {
    var imgData = fs.readFileSync("assests/logo/SQLogo_image.png", "base64url");
    doc.addImage(imgData, "PNG", 80, 10, 50, 10);
    doc.text("Asset Allocation Form", 105, 25, null, null, "center");
    doc.line(20, 30, 195, 30);
    return doc;
  }

  public pdfFooter(doc: any): any {
    doc.line(20, 270, 195, 270);
    doc.text(
      `Skill Quotient Resources Sdn Bhd,2A-16-1, Plaza Sentral,`,
      70,
      280,
      null,
      null,
      "center",
    );
    doc.text(
      `Jalan Stesen Sentral 5,KL Sentral, 50470, Kuala Lumpur, MY `,
      70,
      287,
      null,
      null,
      "center",
    );

    doc.text("inquiry@skillquotient.net", 150, 280, null, null, "left");
    doc.text("www.skillquotient.net", 150, 287, null, null, "left");
    return doc;
  }

  //   public getBoolean(key: string, defaultValue?: boolean): boolean {
  //     const value = this.configService.get(key, defaultValue)?.trim();
  //     return value && value == 'true' ? true : false;
  //   }

  //   public getString(key: string, defaultValue?: string): string {
  //     const value = this.configService.get(key, defaultValue)?.trim();
  //     if (!value) {
  //       return;
  //     }
  //     return value.toString().replace(/\\n/g, '\n');
  //   }

  //   get nodeEnv(): string {
  //     return this.getString('NODE_ENV', 'development');
  //   }

  //   get fallbackLanguage(): string {
  //     return this.getString('FALLBACK_LANGUAGE').toLowerCase();
  //   }

  //   get server(): string {
  //     console.log(
  //       '${this.getString(API_SERVER_URL)}',
  //       this.getString('API_SERVER_URL'),
  //     );
  //     console.log('this.nodeEnv', this.nodeEnv);

  //     // return this.nodeEnv === 'development'
  //     // 	? `http://localhost:${this.getString('PORT')}`
  //     // 	: `${this.getString('API_SERVER_URL')}`;

  //     return `${this.getString('API_SERVER_URL')}`;
  //   }

  // get typeOrmConfig(): TypeOrmModuleOptions {
  // 	let entities = [__dirname + '/../../modules/**/*.entity{.ts,.js}'];
  // 	// let subscribers = [__dirname + '/../../entity-subscribers/*.subscriber{.ts,.js}'];
  // 	//let subscribers = [TermValueSubscriber, UserSubscriber, SellerSubscriber, ProductSubscriber];
  // 	let migrations = [__dirname + '/../../migrations/*{.ts,.js}'];
  // 	if (module.hot) {
  // 		const entityContext = require.context(
  // 			'./../../modules',
  // 			true,
  // 			/\.entity\.ts$/,
  // 		);
  // 		entities = entityContext.keys().map((id) => {
  // 			const entityModule = entityContext(id);
  // 			const [entity] = Object.values(entityModule);
  // 			return entity as string;
  // 		});
  // 		const migrationContext = require.context(
  // 			'./../../migrations',
  // 			false,
  // 			/\.ts$/,
  // 		);
  // 		migrations = migrationContext.keys().map((id) => {
  // 			const migrationModule = migrationContext(id);
  // 			const [migration] = Object.values(migrationModule);
  // 			return migration as string;
  // 		});
  // 	}

  // 	return {
  // 		entities,
  // 		migrations,
  // 		keepConnectionAlive: true,
  // 		autoLoadEntities: this.getBoolean('DB_AUTO_LOAD_ENTITIES'),
  // 		type: 'mysql',
  // 		host: this.getString('DB_HOST'),
  // 		port: this.getNumber('DB_PORT'),
  // 		username: this.getString('DB_USERNAME'),
  // 		password: this.getString('DB_PASSWORD'),
  // 		database: this.getString('DB_DATABASE'),
  // 		//subscribers,
  // 		migrationsRun: true,
  // 		synchronize: this.getBoolean('DB_SYNC'),
  // 		logging: this.getBoolean('DB_LOGGING'),
  // 		namingStrategy: new SnakeNamingStrategy()
  // 	};
  // }

  //   get authConfig() {
  //     return {
  //       jwtSecret: this.getString('JWT_SECRET_KEY'), //jwtConstants.secret
  //       jwtExpirationTime: this.getNumber('JWT_EXPIRATION_TIME'), //84600
  //     };
  //   }

  //   get appConfig() {
  //     return {
  //       port: this.getString('PORT'),
  //     };
  //   }
}
