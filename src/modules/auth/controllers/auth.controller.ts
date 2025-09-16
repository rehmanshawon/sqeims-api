import {
  Body,
  Res,
  Controller,
  Get,
  Post,
  UseGuards,
  Patch,
  Inject,
  Logger,
  LoggerService,
  Req,
  Delete,
} from "@nestjs/common";
import { ApiOperation, ApiBearerAuth, ApiSecurity } from "@nestjs/swagger";
import { AuthService } from "../services/auth.service";
import { AppAuthGuard } from "../guards/app-auth.guard";
import { ApiTags } from "src/common/constants/api-tags";
import { UserLoginDto } from "../dto/UserLoginDto";
import { LoginPayloadDto } from "../dto/LoginPayloadDto";
import { UserInfoPayloadDto } from "../dto/UserInfoPayloadDto";
import { UserDto } from "src/modules/users/dto/user.dto";
import { AuthUser } from "../decorators/auth-user.decorator";
import { UseRoles, UserRoles } from "nest-access-control";
import {
  PermissionAction,
  PermissionPossession,
  PermissionResource,
} from "src/modules/role/entities/permission.entity";
import {
  ValidateForgetPassDto,
  UpdateForgetPassDto,
  ForgetPassDto,
} from "../dto/ForgetPassDto";
import UserEntity from "../../users/entities/user.entity";
import { PermissionControlGuard } from "../guards/permission-control.guard";
import { SamlAuthGuard } from "../guards/saml-auth.guard";
import { UserAuthTokenService } from "../services/user-auth-token.service";
import { CreateUserAuthTokenDto } from "../dto/create-user-auth-token.dto";
import { v4 as uuidv4 } from "uuid";
import { Throttle } from '@nestjs/throttler';

@Controller("auth")
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly userAuthTokenService: UserAuthTokenService,

    @Inject(Logger)
    private readonly logger: LoggerService
  ) {}
  
  // Override default configuration for Rate limiting and duration.
  @Throttle({ default: { limit: 4, ttl: 60000 } })
  @Post("login")
  @ApiOperation({
    tags: [ApiTags.AUTH],
    summary: "Admin Login with phone/email and password",
  })
  async userLogin(
    @Body() userLoginDto: UserLoginDto,
  ): Promise<LoginPayloadDto> {
    //'log' | 'error' | 'warn' | 'debug' | 'verbose' | 'fatal'
    this.logger.log(userLoginDto, AuthController.name)
    console.log('=====userLoginDto=====', userLoginDto);

    const userEntity = await this.authService.validateUser(userLoginDto);
    const token = await this.authService.createToken(userEntity);

    // Create token record for database storage
    const createUserAuthTokenDto = new CreateUserAuthTokenDto();
    createUserAuthTokenDto.userId = userEntity.id;
    createUserAuthTokenDto.token = token.accessToken;
    createUserAuthTokenDto.expiryDate = new Date(new Date().getTime() + token.expiresIn);
    createUserAuthTokenDto.uuid = uuidv4();
    await this.userAuthTokenService.createToken(createUserAuthTokenDto);

    return new LoginPayloadDto(userEntity, token);
  }

  @Get("user-info")
  @ApiOperation({
    tags: [ApiTags.AUTH],
    summary: "Get the current user info from the bearer token",
  })
  @ApiSecurity("bearer")
  @ApiBearerAuth()
  @UseGuards(AppAuthGuard, PermissionControlGuard)
  @UseRoles({
    resource: PermissionResource.PROFILE,
    action: PermissionAction.READ,
    possession: PermissionPossession.OWN,
  })
  async getCurrentUserInfo(@AuthUser() user: UserEntity): Promise<UserInfoPayloadDto> {
    const userEntity = await this.authService.getUserById(user.id);
    return new UserInfoPayloadDto(userEntity);
  }


  @Delete("remove-token")
  @ApiOperation({
    tags: [ApiTags.AUTH],
    summary: "Delete current user token",
  })
  @ApiSecurity("bearer")
  @ApiBearerAuth()
  @UseGuards(AppAuthGuard, PermissionControlGuard)
  @UseRoles({
    resource: PermissionResource.PROFILE,
    action: PermissionAction.READ,
    possession: PermissionPossession.OWN,
  })
  async deleteUserTokenInfo(@Body() body: { data: string }): Promise<void> {
    const token = body?.data;
    await this.userAuthTokenService.deleteToken(token);
  }

  @Get('saml')
  @ApiOperation({
    tags: [ApiTags.AUTH],
    summary: "Login with SSO",
  })
  @UseGuards(SamlAuthGuard)
  async samlLogin(): Promise<any> {
    return;
  }

  @Post('saml/callback')
  @UseGuards(SamlAuthGuard)
  async samlAssertionConsumer(@Req() req, @Res() res) {
    const userEntity = await this.authService.getUserById(req.user.id);
    const tokenPayload = await this.authService.createToken(userEntity);

    //Setting token in cookies
    /*res.cookie('token', JSON.stringify(tokenPayload), {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: tokenPayload.expiresIn * 1000 // Set cookie expiration time
    })*/

    // Serialize the token payload to JSON
    const tokenPayloadJson = JSON.stringify(tokenPayload);
    const encodedTokenPayload = encodeURIComponent(tokenPayloadJson);

    const redirectUrl = `${process.env.FRONTEND_URL}/user/saml/callback?token=${encodedTokenPayload}`;

    // Redirect the user to the frontend callback route
    res.redirect(redirectUrl);
  }

  // get current user
  @Get("me")
  @ApiOperation({
    tags: [ApiTags.AUTH],
    summary: "Get the current user from the bearer token",
  })
  @ApiSecurity("bearer")
  @ApiBearerAuth()
  @UseGuards(AppAuthGuard, PermissionControlGuard)
  @UseRoles({
    resource: PermissionResource.PROFILE,
    action: PermissionAction.READ,
    possession: PermissionPossession.OWN,
  })
  getCurrentUser(@AuthUser() user: UserEntity): UserDto {
    const theUser = new UserDto();
    Object.assign(theUser, user);

    return theUser;
  }

  //is logged in user
  @Get("isloggedIn")
  @ApiOperation({
    tags: [ApiTags.AUTH],
    summary: "check token validation from the bearer token",
  })
  @ApiSecurity("bearer")
  @ApiBearerAuth()
  @UseGuards(AppAuthGuard, PermissionControlGuard)
  @UseRoles({
    resource: PermissionResource.PROFILE,
    action: PermissionAction.READ,
    possession: PermissionPossession.OWN,
  })
  getIsLogin(): any {
    const message = {
      statusCode: 200,
      message: "success",
    };

    return message;
  }

  @Get("my-permissions")
  @ApiOperation({ tags: [ApiTags.AUTH], summary: "get all of my permissions" })
  @ApiSecurity("bearer")
  @ApiBearerAuth()
  @UseGuards(AppAuthGuard, PermissionControlGuard)
  @UseRoles({
    resource: PermissionResource.PERMISSION,
    action: PermissionAction.READ,
    possession: PermissionPossession.OWN,
  })
  myPermissions(@UserRoles() userRoles: string[], @AuthUser() user: UserDto) {
    return this.authService.myPermissions(userRoles, user);
  }

  @Post("forgotPassword")
  @ApiOperation({ tags: [ApiTags.AUTH], summary: "Initiate forget password" })
  findEmailOrPhoneAndSendEmail(
    @Body() forgetPassDto: ForgetPassDto,
    @Res() res,
  ): Promise<any> {
    return this.authService.findEmailOrPhoneAndSendEmail(forgetPassDto, res);
  }

  @Post("forgotPassword/validate")
  @ApiOperation({
    tags: [ApiTags.AUTH],
    summary: "Validate forget password token from email",
  })
  validateForgetPassToken(
    @Body() validateForgetPassDto: ValidateForgetPassDto,
    @Res() res: any,
  ): Promise<any> {
    return this.authService.validateForgetPassToken(validateForgetPassDto, res);
  }

  @Patch("forgotPassword/update")
  @ApiOperation({
    tags: [ApiTags.AUTH],
    summary: "Update password for forget password with token",
  })
  updateForgetPass(
    @Body() updateForgetPassDto: UpdateForgetPassDto,
    @Res() res: any,
  ): Promise<any> {
    return this.authService.updateForgetPass(updateForgetPassDto, res);
  }
}
