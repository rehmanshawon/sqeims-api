import { Controller, Get } from '@nestjs/common';
import { ApiOperation } from "@nestjs/swagger";
import { ApiTags } from "../../../../common/constants/api-tags";
import { UseRoles } from 'nest-access-control';
import { PermissionAction, PermissionPossession, PermissionResource } from 'src/modules/role/entities/permission.entity';
import { InvoiceTypeService } from '../services/invoice-type.service';
import InvoiceTypeEntity from '../entities/invoiceType.entity';

@Controller("invoice-type")
export class InvoiceTypeController {
    constructor(private readonly invoiceTypeService: InvoiceTypeService) { }

    @Get()
    @ApiOperation({ tags: [ApiTags.INVOICE_TYPE], summary: "find all Invoice Type" })
    @UseRoles({
        resource: PermissionResource.CORE,
        action: PermissionAction.READ,
        possession: PermissionPossession.ANY,
    })
    async findAll(): Promise<InvoiceTypeEntity[]> {
        return await this.invoiceTypeService.getAllInvoiceTypeEntity();
    }
}
