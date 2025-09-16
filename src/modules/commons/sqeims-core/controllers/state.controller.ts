import { Controller, Get, Param } from '@nestjs/common';
import { ApiOperation } from "@nestjs/swagger";
import { ApiTags } from "../../../../common/constants/api-tags";
import { UseRoles } from 'nest-access-control';
import { PermissionAction, PermissionPossession, PermissionResource } from 'src/modules/role/entities/permission.entity';
import { StateService } from '../services/state.service';
import { StateDto } from '../dto/state.dto';

@Controller('state')
export class StateController {
    constructor(private readonly stateService: StateService) { }

    // @Get()
    // @ApiOperation({ tags: [ApiTags.STATE], summary: "find all States" })
    // @UseRoles({
    //     resource: PermissionResource.CORE,
    //     action: PermissionAction.READ,
    //     possession: PermissionPossession.ANY,
    // })
    // async findAll(): Promise<StateDto[]> {
    //     const stateList = await this.stateService.findAll();
    //     console.log(stateList)
    //     return stateList.map(state => new StateDto(state.stateName, state.stateCode));
    // }
    @Get(':countryId')
    @ApiOperation({ tags: [ApiTags.STATE], summary: "find all States by country id" })
    @UseRoles({
        resource: PermissionResource.CORE,
        action: PermissionAction.READ,
        possession: PermissionPossession.ANY,
    })
    async findAllByCountryCode(@Param("countryId") countryId: any): Promise<StateDto[]> {
        const stateList = await this.stateService.findAllByCountryCode(countryId);
        return stateList.map(state => new StateDto(state.id,state.stateName, state.stateCode,  state.countryCode));
    }
}
