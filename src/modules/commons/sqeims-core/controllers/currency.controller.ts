import { Controller, Get } from '@nestjs/common';
import {CurrencyService} from "../services/currency.service";
import {ApiOperation} from "@nestjs/swagger";
import {ApiTags} from "../../../../common/constants/api-tags";
import {CurrencyDto} from "../dto/currency.dto";
import { UseRoles } from 'nest-access-control';
import { PermissionAction, PermissionPossession, PermissionResource } from 'src/modules/role/entities/permission.entity';

@Controller('currency')
export class CurrencyController {
    constructor(private readonly currencyService: CurrencyService) {}

    @Get()
    @ApiOperation({ tags: [ApiTags.CURRENCY], summary: "find all Currency" })
    @UseRoles({
        resource: PermissionResource.CORE,
        action: PermissionAction.READ,
        possession: PermissionPossession.ANY,
    })
    async findAll() : Promise<CurrencyDto[]> {
        const currencyList = await this.currencyService.findAll();
        return currencyList.map( currency => new CurrencyDto( currency.currencyName, currency.currencyCode ) );
    }
}
