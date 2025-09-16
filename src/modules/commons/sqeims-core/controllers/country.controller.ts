import { Controller, Get } from '@nestjs/common';
import { ApiOperation } from "@nestjs/swagger";
import { ApiTags } from "../../../../common/constants/api-tags";
import { UseRoles } from 'nest-access-control';
import { PermissionAction, PermissionPossession, PermissionResource } from 'src/modules/role/entities/permission.entity';
import { CountryService } from '../services/country.service';
import { CountryDto } from '../dto/country.dto';

@Controller('country')
export class CountryController {
    constructor(private readonly countryService: CountryService) { }

    @Get()
    @ApiOperation({ tags: [ApiTags.COUNTRY], summary: "find all Country" })
    @UseRoles({
        resource: PermissionResource.CORE,
        action: PermissionAction.READ,
        possession: PermissionPossession.ANY,
    })
    async findAll(): Promise<CountryDto[]> {
        const countryList = await this.countryService.findAll();
        return countryList.map(country => new CountryDto(country.countryName, country.countryCode, country.id, country.isoCode));
    }
}
