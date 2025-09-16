import { Body, Controller, Post, Get, Param} from '@nestjs/common';
import { IrbmService } from '../services/irbm.service';
import { IrbmTokenManagementService } from '../services/irbm-token-management.service';
import { ApiOperation } from '@nestjs/swagger';
import { ApiTags } from 'src/common/constants/api-tags';
import { UseRoles } from 'nest-access-control';
import { PermissionAction, PermissionPossession, PermissionResource } from 'src/modules/role/entities/permission.entity';

@Controller('irbm')
export class IrbmController {
  constructor(
    private readonly irbmService: IrbmService,
    private readonly irbmTokenService: IrbmTokenManagementService
  ) {}

  @Get('token')
  async getToken() {
    const token = this.irbmTokenService.getToken();
    return token;
  }

  @Post('send-data')
  async sendData(@Body() body: any) {
    return this.irbmService.fetchInvoiceAndSendToIRBM(body?.eInvoiceNo);
  }
}
