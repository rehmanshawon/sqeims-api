import { Controller, Post, Body, Get, Param } from '@nestjs/common';
import { BusinessAppsService } from './businessApps.service';
import { CreateBusinessAppDto } from './dto/create-business-app.dto';
import { ApiOperation } from '@nestjs/swagger';
import { ApiTags } from 'src/common/constants/api-tags';
import { LoginBusinessAppDto } from './dto/login-business-app.dto';
import { AuthService } from 'src/modules/auth/services/auth.service';
import { CreateUserAuthTokenDto } from 'src/modules/auth/dto/create-user-auth-token.dto';
import { v4 as uuidv4 } from "uuid";
import { UserAuthTokenService } from 'src/modules/auth/services/user-auth-token.service';

@Controller('app')
export class BusinessAppsController {
  constructor(
    private readonly businessAppsService: BusinessAppsService,
    private readonly userAuthTokenService: UserAuthTokenService,
    private readonly authService: AuthService
  ) { }

  @ApiOperation({ tags: [ApiTags.APPS], summary: "App registrations" })
  @Post('registration')
  create(@Body() createBusinessAppDto: CreateBusinessAppDto) {
    return this.businessAppsService.create(createBusinessAppDto);
  }

  @ApiOperation({ tags: [ApiTags.APPS], summary: "Login by appId and appSecret" })
  @Post('login')
  async businessAppLogin(
    @Body() loginBusinessAppDto: LoginBusinessAppDto,
  ): Promise<any> {
    const validClient = await this.businessAppsService.validateBusinessApp(loginBusinessAppDto);
    const token = await this.authService.createTokenForClientAuthentication({ appId: validClient.appId, appSecret: validClient.appSecret });
    const createUserAuthTokenDto = new CreateUserAuthTokenDto();
    createUserAuthTokenDto.token = token.accessToken;
    createUserAuthTokenDto.expiryDate = new Date(new Date().getTime() + token.expiresIn);
    createUserAuthTokenDto.uuid = uuidv4();
    await this.userAuthTokenService.createToken(createUserAuthTokenDto);
    return token;
  }

  @ApiOperation({ tags: [ApiTags.APPS], summary: "App details by id" })
  @Get(':id')
  findOne(@Param('id') id: number) {
    return this.businessAppsService.findOne(id);
  }
}
