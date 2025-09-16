import { RoleService } from './../services/role.service';


import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { InjectRolesBuilder, RolesBuilder } from 'nest-access-control';
import { CACHE_ACL } from '../role.constants';

@Injectable()
export class CacheACLEvent {
    constructor(
        @InjectRolesBuilder() private readonly rolesBuilder: RolesBuilder,
        private readonly roleService: RoleService,
    ) {}

    @OnEvent(CACHE_ACL, { async: true })
    async handle(): Promise<void> {
        this.rolesBuilder.reset();
        this.rolesBuilder.setGrants(await this.roleService.getGrantList());
    }
}
