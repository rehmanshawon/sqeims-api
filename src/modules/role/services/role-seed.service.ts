import {
  Injectable,
  OnModuleInit,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { v4 as uuidv4 } from "uuid";
import PermissionEntity, { PermissionStatus } from "../entities/permission.entity";
import RoleEntity, { RoleStatus } from "../entities/role.entity";
import { PERMISSIONS, ROLES } from "../constants/role-seed.constant";

@Injectable()
export class RoleSeedService implements OnModuleInit {
  constructor(
    @InjectRepository(RoleEntity)
    private readonly roleRepository: Repository<RoleEntity>,

    @InjectRepository(PermissionEntity)
    private readonly permissionRepository: Repository<PermissionEntity>, // private redisCacheService: RedisCacheService
  ) {
    //----
  }
  async onModuleInit() {
    setTimeout(()=>{this.seed()}, 1000);
  }
  async seed() {
    try {
      const permissionsPromise = [];
      PERMISSIONS.forEach(async (permission): Promise<void>=>{
        try {
          const dbPermission = this.permissionRepository.save({
            id: permission.id,
            title: permission.title,
            uuid: uuidv4(),
            resource: permission.resource,
            action: permission.action, 
            possession: permission.possession,
            attributes: permission.attributes,
            permissionStatus: PermissionStatus.ACTIVE
          });
          
          permissionsPromise.push(dbPermission);
          return;
        }catch(error) {
          console.log('[RoleSeedService]:: permissions.forEach.error', error);
        }
      });
      const permissions = await Promise.all(permissionsPromise);
      Object.keys(ROLES).forEach(async (role): Promise<void> => {
        try {
          const rolePermissions =  permissions.filter((permission)=> ROLES[role].permissions.includes(permission.id));

          const data = {
            id: ROLES[role]?.id,
            title: role,
            uuid: uuidv4(),
            roleStatus: RoleStatus.ACTIVE,
            permissions: rolePermissions
          }

          const existing = await this.roleRepository.findOne({where:{title: role}});
          if(existing) {
            data['id'] = existing.id;
          }
          await this.roleRepository.save(data);
        }catch(error) {
          console.log('[RoleSeedService]:: role.each.error ', error);
        }
      });
    } catch(error) {
      console.log('[RoleSeedService]:: error ',error);
    }
  }
}
