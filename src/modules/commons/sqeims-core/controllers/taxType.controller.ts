import { Controller, Get } from '@nestjs/common';
import { ApiOperation } from "@nestjs/swagger";
import { ApiTags } from "../../../../common/constants/api-tags";
import { UseRoles } from 'nest-access-control';
import { PermissionAction, PermissionPossession, PermissionResource } from 'src/modules/role/entities/permission.entity';
import { TaxTypeService } from '../services/tax-type.service';
import TaxTypeEntity from '../entities/taxType.entity';

@Controller("tax-type")
export class TaxTypeController {
    constructor(private readonly taxTypeService: TaxTypeService) { }

    @Get()
    @ApiOperation({ tags: [ApiTags.TAX_TYPE], summary: "find all TaxType" })
    @UseRoles({
        resource: PermissionResource.CORE,
        action: PermissionAction.READ,
        possession: PermissionPossession.ANY,
    })
    async findAll(): Promise<TaxTypeEntity[]> {
        return await this.taxTypeService.findAll();
    }
}
