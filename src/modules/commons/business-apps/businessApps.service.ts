import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { CreateBusinessAppDto } from './dto/create-business-app.dto';
import crypto from 'crypto';
import { BusinessAppEntity } from './entities/businessApp.entity';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { v4 as uuidv4 } from "uuid";
import { LoginBusinessAppDto } from './dto/login-business-app.dto';

@Injectable()
export class BusinessAppsService {
  constructor(
    @InjectRepository(BusinessAppEntity)
    private appRepository: Repository<BusinessAppEntity>,
  ) { }

  async create(CreateBusinessAppDto: CreateBusinessAppDto) {
    try {
      const exitingBusinessAppName = await this.findByBusinessAppName(CreateBusinessAppDto.appName);
      if (exitingBusinessAppName) throw Error('Business app name already registered');

      const appRegistationPayload = {
        appName: CreateBusinessAppDto.appName,
        appId: this.generate32CharHash(),
        appSecret: this.generate32CharHash()
      }

      const newApp = this.appRepository.create(appRegistationPayload);
      newApp.uuid = uuidv4();
      await this.appRepository.save(newApp);

      return newApp
    } catch (error) {  
      throw new BadRequestException(error) 
    }

  }

  async findOneByAppId(appId: string, appSecret: string) {

    try {
      const appDetails = await this.appRepository
      .createQueryBuilder("business_app")
      .leftJoinAndSelect("business_app.businessApp", "businessApp")
      .where("business_app.appId =:appId", {appId})
      .andWhere("business_app.appSecret =:appSecret", {appSecret})
      .limit(1)
      .getOne();

      if (!appDetails) throw new Error('Business App details not found')
      return appDetails
    } catch (error) {
      throw new BadRequestException(error);
    }

  }

  async findLastActivityAgainistBusinessApp(appId: string, appSecret: string, endPoint: string) {
    try {
      const appDetails = await this.appRepository
      .createQueryBuilder("business_app")
      .leftJoinAndSelect("business_app.businessApp", "businessApp", "businessApp.endPoint = :endPoint", { endPoint })
      .where("business_app.appId =:appId", {appId})
      .andWhere("business_app.appSecret =:appSecret", {appSecret})
      .orderBy("businessApp.id", "DESC")
      .limit(1)
      .getOne();

      if (!appDetails) throw new Error('Business App details not found')
      return appDetails
    } catch (error) {
      throw new BadRequestException(error);
    }

  }

  async findByBusinessAppName(businessAppName: string) {

    try {
      return await this.appRepository.findOne({
        where: { appName: businessAppName }
      })

    } catch (error) {
      throw new BadRequestException(error);
    }

  }

  async findOne(id: number): Promise<BusinessAppEntity> {
    return this.appRepository.findOne({
      where: { id },
    });
  }

  generate32CharHash() {
    return crypto.createHash('sha256')
      .update(crypto.randomBytes(32))
      .digest('hex')
      .slice(0, 32);
  }

  async validateBusinessApp(loginBusinessAppDto: LoginBusinessAppDto): Promise<any> {
    try {
      const client = await this.findOneByAppId(loginBusinessAppDto.appId, loginBusinessAppDto.appSecret);
      if (!client) throw new UnauthorizedException()
      return client
    } catch (e) {
      throw new BadRequestException(e.message);
    }
  }
}

