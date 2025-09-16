import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { BusinessAppActivityEntity } from './entities/business-app-activity.entity';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from "uuid";

@Injectable()
export class BusinessAppActivityService {
  constructor(
    @InjectRepository(BusinessAppActivityEntity)
    private businessAppActivityEntity: Repository<BusinessAppActivityEntity>,
  ) { }
  
  async create(app: any, endPoint: string ){


    try {

      const businessAppActivity = {
        app,
        endPoint,
        count: 1,
        duration: Number(process.env.BUSINESS_APP_TOKEN_DURATION ?? 84600),
        countStartedAt: new Date()
      }
  
      const newBusinessAppActivity:any = this.businessAppActivityEntity.create(businessAppActivity);
      newBusinessAppActivity.uuid = uuidv4();
      await this.businessAppActivityEntity.save(newBusinessAppActivity)

    } catch (error) {
      console.log(error)
    }
  }

  async countUpdate(app: any){

    try {
      await this.businessAppActivityEntity.update({id: app.businessApp[0]?.id}, {count: app.businessApp[0]?.count + 1})
    } catch (error) {
      console.log(error)
    }
  }
}
