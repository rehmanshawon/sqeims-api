import { Controller, Get, Param } from '@nestjs/common';
import { ApiOperation } from "@nestjs/swagger";
import { ApiTags } from "../../../../common/constants/api-tags";
import { UseRoles } from 'nest-access-control';
import { PermissionAction, PermissionPossession, PermissionResource } from 'src/modules/role/entities/permission.entity';
import { CountryDto } from '../dto/country.dto';
import { CityService } from '../services/city.service';
import { CityDto } from '../dto/city.dto';

@Controller('city')
export class CityController {
    constructor(private readonly cityService: CityService) { }

    // @Get()
    // @ApiOperation({ tags: [ApiTags.COUNTRY], summary: "find all Country" })
    // @UseRoles({
    //     resource: PermissionResource.CORE,
    //     action: PermissionAction.READ,
    //     possession: PermissionPossession.ANY,
    // })
    // async findAll(): Promise<CountryDto[]> {
    //     const cityList = await this.cityService.findAll();
    //     console.log(cityList)
    //     return cityList.map(city => new CountryDto(city.countryName, city.countryCode, city.id));
    // }
    @Get(':stateCode/:countryId')
    @ApiOperation({ tags: [ApiTags.CITY], summary: "find all cities by country id and state id" })
    @UseRoles({
        resource: PermissionResource.CORE,
        action: PermissionAction.READ,
        possession: PermissionPossession.ANY,
    })
    async findAllByCountryAndStateCode(@Param("countryId") countryId: any, @Param("stateCode") stateCode: any): Promise<CityDto[]> {
        const cityList = await this.cityService.findAllByCountryAndStateCode(countryId, stateCode);
        return cityList.map(city => new CityDto(city.id, city.cityName, city.cityCode));
    }
}
