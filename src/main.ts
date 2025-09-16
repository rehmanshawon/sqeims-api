import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

import * as winston from "winston";
import {
  utilities as nestWinstonModuleUtilities,
  WinstonModule,
} from "nest-winston";

import { HelperConfigService } from "./shared/services/helper-config.service";
import { SharedModule } from "./shared/shared.module";
import { SwaggerModule, DocumentBuilder } from "@nestjs/swagger";
import { ValidationPipe } from "@nestjs/common";
import { useContainer } from "class-validator";
import { ValidationException } from "./common/exceptions/validation.exception";
import * as dotenv from 'dotenv';
import helmet from 'helmet';
import bodyParser from "body-parser";

dotenv.config();

process.on("unhandledRejection", (reason, promise) => {
  console.error("Unhandled Rejection", "reason:", reason);
});

export async function bootstrap() {
  const devInstance = winston.createLogger({
    // options of Winston
    transports: [
      new winston.transports.Console({
        format: winston.format.combine(
          winston.format.timestamp(),
          winston.format.ms(),
          nestWinstonModuleUtilities.format.nestLike("SMARTeIS", {
            colors: true,
            prettyPrint: true,
          }),
        ),
      }),
      // other transports...
      new winston.transports.File({
        filename: "./uploads/error.log",
        level: "verbose",
        format: winston.format.combine(
          winston.format.timestamp(),
          winston.format.ms(),
          nestWinstonModuleUtilities.format.nestLike("SMARTeIS", {
            colors: false,
            prettyPrint: true,
          }),
        ),
      }),
    ],
    level: "verbose",
  });

  const prodInstance = winston.createLogger({
    // options of Winston
    transports: [
      new winston.transports.Console({
        format: winston.format.combine(
          winston.format.timestamp(),
          winston.format.ms(),
          nestWinstonModuleUtilities.format.nestLike("SMARTeIS", {
            colors: true,
            prettyPrint: true,
          }),
        ),
      }),
      // other transports...
      new winston.transports.File({
        filename: "./uploads/prod-error.log",
        level: "verbose",
        format: winston.format.combine(
          winston.format.timestamp(),
          winston.format.ms(),
          nestWinstonModuleUtilities.format.nestLike("SMARTeIS", {
            colors: true,
            prettyPrint: true,
          }),
        ),
      }),
    ],
    level: "verbose",
  });

  const instance =
    process.env.NODE_ENV == "production" ? prodInstance : devInstance;

  const app = await NestFactory.create(AppModule, {
    logger: WinstonModule.createLogger({
      instance,
    }),
  });

  const configService = app.select(SharedModule).get(HelperConfigService);
  const port = configService.appConfig.port;


  // using body parser to fix PayloadTooLargeError: request entity too large
  app.use(bodyParser.json({ limit: '10mb' })); // Set to 10 MB
  app.use(bodyParser.urlencoded({ limit: '10mb', extended: true }));

  // Apply helmet middleware with CSP
  app.use(helmet({
    contentSecurityPolicy: {
      directives: configService.cspConfig.cspDirectives,
    },
    frameguard: { action: 'deny' }
  }));

  app.enableCors({
    origin: (origin, callback) => {
      if (!origin || origin === null || origin === undefined || origin === 'null' || configService.cdConfig.allowedOrigins.has(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true, // Enable if your API supports credentials like cookies
    allowedHeaders: 'Content-Type, Authorization',
    exposedHeaders: ['Content-Disposition'],
  });

  //remove unwanted properties being submitted
  //https://docs.nestjs.com/techniques/validation#auto-validation
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      exceptionFactory: (errors) => new ValidationException(errors),
      //stopAtFirstError: true
      // skipMissingProperties:true,
      // enableDebugMessages: true
    }),
  );
  // app.useGlobalInterceptors(new AuthUserInterceptor())
  // app.useGlobalInterceptors(new ClassSerializerInterceptor(reflector));

  useContainer(app.select(AppModule), { fallbackOnErrors: true });

  // const cacheManager = app.select(SharedModule).get(RedisCacheService);
  // await cacheManager.reset();

  //----Swagger--------
  // if (['development', 'staging'].includes(configService.nodeEnv)) {
  const config = new DocumentBuilder()
    .setTitle("Skill Quotient eInvoice MS API Panel")
    .setDescription("This is the main API panel to explore with.")
    .setVersion("1.0")
    //.addTag('all')
    .addBearerAuth(
      {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
        name: "JWT",
        description: "Enter JWT token",
        in: "header",
      },
      //'token'
    )
    .build();
  // for (let tag in ApiTags) {
  //     config.addTag(ApiTags[tag]);
  // }
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup("api-doc", app, document);
  //}
  //--------------------

  console.log(">>>port", configService.appConfig);
  await app.listen(port ?? 3001); //3000
  // await app.listen(3001);//3000

  console.log(`Application is running on: ${await app.getUrl()}`);
  return app;
}
void bootstrap();
