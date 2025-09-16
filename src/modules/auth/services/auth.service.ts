import {
  BadRequestException,
  HttpStatus,
  Injectable,
  NotFoundException,
  PreconditionFailedException,
  Logger, 
  LoggerService,
  Inject,
  UnauthorizedException
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";

import { HelperConfigService } from "src/shared/services/helper-config.service";
import { UserService } from "../../users/services/user.service";
import { UtilsProvider } from "src/common/providers/utils.provider";
import { ProfilePassDto, UserDto } from "src/modules/users/dto/user.dto";
import { TokenPayloadDto } from "../dto/TokenPayloadDto";
import { UserLoginDto } from "../dto/UserLoginDto";
import { PermissionService } from "src/modules/role/services/permission.service";
import { MailDto } from "src/common/dto/mail.dto";
import { GeneratorService } from "src/shared/services/generator.service";
import {
  ValidateForgetPassDto,
  UpdateForgetPassDto,
  ForgetPassDto,
} from "../dto/ForgetPassDto";
import { TEMPLATE_FORGET_PASS } from "src/common/email-templates/forget-pass.template";
import { NotificationService } from "src/shared/services/notification.service";
import { Notification2Service } from "src/modules/notification/services/notification2.service";
import UserEntity from "../../users/entities/user.entity";
import { BusinessAppsService } from "src/modules/commons/business-apps/businessApps.service";
import { LoginBusinessAppDto } from "src/modules/commons/business-apps/dto/login-business-app.dto";
import { use } from "passport";

@Injectable()
export class AuthService {
  constructor(
    @Inject(Logger) 
    private readonly logger: LoggerService,
    // private readonly logger: Logger,
    
    private readonly usersService: UserService,
    private readonly jwtService: JwtService,
    private readonly helperConfigService: HelperConfigService,
    private readonly notificationService: NotificationService,
    private readonly Notification2Service: Notification2Service,
    private readonly permissionService: PermissionService,
    private readonly generatorService: GeneratorService,
    private readonly businessAppsService: BusinessAppsService,
  ) {}

  async validateUser(userLoginDto: UserLoginDto): Promise<UserEntity> {
    try {
      const user = await this.usersService.findUser({
        email: userLoginDto.emailOrPhone.toLowerCase(),
        phone: userLoginDto.emailOrPhone,
      });
      if (!user) {
        throw new NotFoundException("User not found");
      } else if (user.status === false) {
        throw new PreconditionFailedException(
          "The user account is not active!",
        );
      }

      const isPasswordValid = await UtilsProvider.validateHash(
        userLoginDto.password,
        user?.password,
      );
      if (!isPasswordValid) {
        throw new BadRequestException("Wrong password");
      }
      delete user.password;
      return user;
    } catch (e) {
      throw new BadRequestException(e.message);
    }
  }

  async createToken(user: UserEntity): Promise<TokenPayloadDto> {

    const payload: any = {
      id: user.id,
      roles: user.roles.map((item) => {
        return item.title;
      }),
      roleIds: user.roles.map((item) => {
        return item.id;
      }),
      departments: user.departments.map((item) => {
        return item.name;
      }),
      departmentIds: user.departments.map((item) => {
        return item.id;
      })
    };
    
    return new TokenPayloadDto({
      expiresIn: this.helperConfigService.authConfig.jwtExpirationTime, //600
      accessToken: await this.jwtService.signAsync(payload),
    });
  }

  async login(user: any) {
    const payload = { email: user.username, sub: user.userId };
    this.logger.log(payload,AuthService.name)
    console.log('=====payload=====',payload);
    
    return {
      access_token: this.jwtService.sign(payload),
    };
  }

  async myPermissions(userRoles: string[], user: UserDto): Promise<any> {
    return await this.permissionService.getMyPermissions(userRoles, user);
  }

  async findEmailOrPhoneAndSendEmail(
    forgetPassDto: ForgetPassDto,
    res: any,
  ): Promise<any> {
    const user = await this.usersService.isExistByEmailOrPhone(
      forgetPassDto.emailOrPhone,
    );
    if (!user) {
      throw new BadRequestException("Invalid email or phone!");
    } else if (user.email) {
      const textToEncrypt = user.id + "#" + user.email;
      const encrypted =
        await this.generatorService.encryptUserToken(textToEncrypt);

      const result = await this.usersService.updateUserToken(
        user.id,
        encrypted["iv"],
        encrypted["token"],
      );
      if (!result || result?.affected == 0) {
        throw new BadRequestException("User token update error!");
      }

      const siteUrl = this.helperConfigService.getString("SITE_URL");
      //send email:
      const mailDto = new MailDto();
      mailDto.to = user.email;
      mailDto.subject = "Skill Quotient : Forget Password";
      mailDto.body = TEMPLATE_FORGET_PASS.replace(
        /#_NAME_#/g,
        user.firstName + " " + user.lastName,
      )
        .replace(/#_EMAIL_#/g, user.email)
        .replace(/#_SITE_URL_#/g, siteUrl)
        .replace(/#_TOKEN_#/g, encrypted["token"]);
      console.log(">>>>mailDto111:", mailDto);
      try {
        const result = await this.Notification2Service.sendMail(mailDto);

        if (result?.success === true) {
          return res.status(HttpStatus.OK).json({
            statusCode: HttpStatus.OK,
            message: "Please check your email!",
          });
        } else {
          throw new BadRequestException("Email not sent!");
        }
      } catch (error) {
        console.log(error);
        return res.status(HttpStatus.OK).json({
          statusCode: HttpStatus.OK,
          message: "Email not sent!",
        });
        // throw error;
      }
    }
    throw new BadRequestException("An error occurred!");
  }

  async validateForgetPassToken(
    validateForgetPassDto: ValidateForgetPassDto,
    res: any,
  ): Promise<boolean> {
    const user = await this.usersService.validateForgetPassToken(
      validateForgetPassDto,
    );

    if (!user) {
      throw new BadRequestException("Token is not valid or expired!");
    } else {
      const decrypted = await this.generatorService.decryptUserToken(
        validateForgetPassDto.token,
        user.passwordResetKey,
      );

      if (user.id + "#" + user.email !== decrypted) {
        throw new BadRequestException("Token is not valid!");
      }
    }
    return res.status(HttpStatus.OK).json({
      statusCode: HttpStatus.OK,
      message: "The token is valid!",
      status: true,
    });
  }

  async updateForgetPass(
    updateForgetPassDto: UpdateForgetPassDto,
    res: any,
  ): Promise<any> {
    const forgetPassDto = new ValidateForgetPassDto();
    forgetPassDto.token = updateForgetPassDto.token;
    const user = await this.usersService.validateForgetPassToken(forgetPassDto);
    if (!user) {
      throw new BadRequestException("Token not valid or expired!");
    }

    const profilePassDto = new ProfilePassDto(
      updateForgetPassDto.password,
      updateForgetPassDto.confirmPassword,
    );
    const result = await this.usersService.updateProfilePass(
      user.id,
      profilePassDto,
    );
    if (!result || result?.affected == 0) {
      throw new BadRequestException("Password not saved! Please try again.");
    }
    return res.status(HttpStatus.OK).json({
      statusCode: HttpStatus.OK,
      message: "Your account password is updated successfully!",
      status: true,
    });
  }


  async getAnyUserById(id: number): Promise<UserEntity> {
    try {
      const user = await this.usersService.findUserById(id);
      if (!user) {
        throw new NotFoundException("User not found");
      }
      delete user.password;
      return user;
    } catch (e) {
      throw new BadRequestException(e.message);
    }
  }

  async getUserById(id: number): Promise<UserEntity> {
    try {
      const user = await this.usersService.findUserById(id);
      if (!user) {
        throw new NotFoundException("User not found");
      } else if (user.status === false) {
        throw new PreconditionFailedException(
          "The user account is not active!",
        );
      }
      delete user.password;
      return user;
    } catch (e) {
      throw new BadRequestException(e.message);
    }
  }
  async verifyAsync(token){
    return this.jwtService.verifyAsync(token)
  }

  async createTokenForClientAuthentication(loginBusinessAppDto: LoginBusinessAppDto): Promise<TokenPayloadDto> {
    return new TokenPayloadDto({
      expiresIn: this.helperConfigService.authConfig.jwtExpirationTime, //600
      accessToken: await this.jwtService.signAsync(loginBusinessAppDto),
    });
  }
}
