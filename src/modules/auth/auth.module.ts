import { Module,Logger } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { PassportModule } from "@nestjs/passport";

import { AuthController } from "./controllers/auth.controller";
import { AuthService } from "./services/auth.service";
import { UsersModule } from "../users/users.module";
import { JwtStrategy } from "./strategies/jwt.strategy";
import { LocalStrategy } from "./strategies/local.strategy";
import { HelperConfigService } from "src/shared/services/helper-config.service";
import { RoleModule } from "../role/role.module";
import { AzureAdStrategy } from './strategies/azure-ad.strategy';
import { SamlStrategy } from "./strategies/saml.strategy";
import { BusinessAppsModule } from "../commons/business-apps/businessApps.module";
import { BusinessAppActivityModule } from "../commons/business-app-activity/business-app-activity.module";
import { NotificationModule } from "../notification/notification.module";
import { UserService } from "../users/services/user.service";
import { UserAuthTokenService } from "./services/user-auth-token.service";
import UserAuthToken from "./entities/user-auth-token.entity";
import { TypeOrmModule } from '@nestjs/typeorm';
@Module({
  imports: [
    BusinessAppsModule,
    RoleModule,
    UsersModule,
    BusinessAppActivityModule,
    PassportModule,
    NotificationModule,
    TypeOrmModule.forFeature([UserAuthToken]),
    JwtModule.registerAsync({
      //imports: [HelperConfigService],
      useFactory: async (helperConfigService: HelperConfigService) => {
        return {
          secret: helperConfigService.authConfig.jwtSecret, //jwtConstants.secret,
          signOptions: {
            expiresIn: helperConfigService.authConfig.jwtExpirationTime,
          }, //'600s'
        };
      },
      inject: [HelperConfigService],
    }),
  ],
  providers: [
    AuthService, LocalStrategy, JwtStrategy, Logger,
    UserAuthTokenService,
    {
      provide: 'AzureAdStrategy',
      useFactory: (helperConfigService: HelperConfigService, userService: UserService) => {
        const azureConfig = helperConfigService.azureConfig;
        // Only register the strategy if the required config exists
        if (azureConfig.isEnabled === 'true' && azureConfig.clientId && azureConfig.tenantId) {
          return new AzureAdStrategy(userService, helperConfigService);
        }
        return null; // Return null if Azure AD strategy shouldn't be loaded
      },
      inject: [HelperConfigService, UserService],  // Inject necessary services
    },
    {
      provide: 'SamlStrategy',
      useFactory: (helperConfigService: HelperConfigService, userService: UserService) => {
        const samlConfig = helperConfigService.samlConfig;
        // Only register the strategy if the required config exists
        if (samlConfig.isEnabled === 'true') {
          return new SamlStrategy(userService, helperConfigService);
        }
        return null; // Return null if Azure AD strategy shouldn't be loaded
      },
      inject: [HelperConfigService, UserService],  // Inject necessary services
    },
  ],
  exports: [AuthService, UserAuthTokenService],
  controllers: [AuthController],
})
export class AuthModule {}
