import {
  Injectable,
  NotFoundException,
  HttpException,
  BadRequestException,
  HttpStatus,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { RolesBuilder } from "nest-access-control";
import { FilterOperator, FilterSuffix, paginate, Paginated, PaginateQuery } from "nestjs-paginate";
// import { RedisCacheService } from 'src/shared/services/redis-cache.service';
import { Brackets, Repository, Not, In, Equal } from "typeorm";
import { EventEmitter2 } from '@nestjs/event-emitter';
import { RoleCreateDto, RoleUpdateDto } from "../dto/role.dto";
import PermissionEntity from "../entities/permission.entity";

import RoleEntity from "../entities/role.entity";
import UserEntity from "../../users/entities/user.entity";
import { CACHE_ACL } from "../role.constants";
import { PermissionService } from "./permission.service";

// export enum AppRoles {
//     EMPLOYEE = 'Finance Approver',
//     ADMIN = 'Employee Supervisor',
//     HR_ROLE = 'HR_ROLE'
// }

@Injectable()
export class RoleService {
  constructor(
    @InjectRepository(RoleEntity)
    private readonly roleRepository: Repository<RoleEntity>,

    @InjectRepository(PermissionEntity)
    private readonly permissionRepository: Repository<PermissionEntity>, // private redisCacheService: RedisCacheService
    private eventEmitter: EventEmitter2,
    
    private readonly permissionService: PermissionService,
  ) {
    //----
  }

  public async findAll(
    query: PaginateQuery,
    user: UserEntity | any,
  ): Promise<Paginated<RoleEntity>> {


    // const isUser = user?.roles_obj?.some((each) => each.title === "USER");
    // const isAdmin = user?.roles_obj?.some((each) => each.title === "ADMIN");
    // const isSuperAdmin = user?.roles_obj?.some((each) => each.title === "SUPER_ADMIN");
    // const isSystemAdmin = user?.roles_obj?.some((each) => each.title === "SYSTEM_ADMIN");


    const permissions = user.roles_obj.reduce((permissions, role) => {
      return permissions.concat(role.permissions);
    }, []);

    if (!query.filter) {
      query.filter = {};
    }


    const childRoles = await this.getChildRolesRecursively(user?.roles_obj[0]?.id);
    const childRoleTitles = childRoles.map(role=>role.title);
    childRoleTitles.push(user?.roles_obj[0]?.title)
    if(childRoleTitles.length > 0){
      query.filter["title"] = "$in:"+childRoleTitles.join(',');
    }else{
      delete query.filter["title"];
    }

    const paginateOption: any = {
      //https://typeorm.io/find-options
      // where:{title: Not(Equal('Superuser'))}, // this condition will be applicable logged in user is not superuser
      sortableColumns: ["id", "title", "roleStatus"],
      //nullSort: 'last',
      searchableColumns: [
        "title",
        "roleStatus",
        "permissions.title",
        "permissions.resource",
        "permissions.action",
        "permissions.possession",
        "permissions.attributes",
      ],
      filterableColumns: {
        "title": [FilterSuffix.NOT, FilterOperator.IN],
      },
      defaultSortBy: [["id", "DESC"]],
    };

    const queryBuilder = this.roleRepository.createQueryBuilder('RoleEntity');

    // Use relations to fetch the manager's data as well
    queryBuilder.leftJoinAndSelect('RoleEntity.parent', 'parent');

    return paginate(query, queryBuilder, paginateOption);
  }

  async find(query: PaginateQuery) {
    const roleSelectList = [
      "id",
      "title",
      "roleStatus",
      "createdAt",
      "updatedAt",
    ];
    try {
      const qb = this.roleRepository
        .createQueryBuilder("role")
        .select(roleSelectList?.map((item) => "role." + item))
        .where("role.status = :status", { status: 1 });
      if (query?.search) {
        qb.andWhere(
          new Brackets((innerQb) => {
            innerQb.orWhere(
              "role.title like :search OR role.roleStatus like :search",
              {
                search: `%${query?.search}%`,
              },
            );
          }),
        );
      }

      return paginate(query, this.roleRepository, {
        // relations: ['employees'],
        sortableColumns: ["id", "title", "roleStatus"],
        //nullSort: 'last',
        searchableColumns: ["title", "roleStatus"],
        defaultSortBy: [["id", "DESC"]],
        // filterableColumns: {
        // 	clientStatus: [FilterOperator.EQ],
        // },
      });
    } catch (error) {
      const errorMsg = error?.response?.message
        ? error?.response?.message
        : error?.sqlMessage
        ? error.sqlMessage
        : "Internal Error";

      throw new BadRequestException(errorMsg, {
        cause: new Error(),
        description: "Bad Request",
      });
      // throw error;
    }
  }

  async findOne(id: number): Promise<RoleEntity> {
    return this.roleRepository.findOne({
      where: { id },
      relations: { permissions: true, parent: true },
    });
  }

  async remove(id: number): Promise<void> {
    await this.roleRepository.delete(id);
  }

  async findRole(
    options: Partial<{ title?: string; roleStatus?: string }>,
  ): Promise<RoleEntity | undefined> {
    try {
      const queryBuilder = this.roleRepository.createQueryBuilder("role");
      // .leftJoinAndSelect('role.role', 'role')
      if (options?.title) {
        queryBuilder.orWhere("role.title = :title", { title: options.title });
      }
      if (options?.roleStatus) {
        queryBuilder.orWhere("role.roleStatus = :roleStatus", {
          roleStatus: options.roleStatus,
        });
      }
      queryBuilder.addSelect(["role.id", "role.title", "role.roleStatus", "role.parentId"]);

      return await queryBuilder.getOne();
    } catch (error) {
      console.log({ error });
      const errorMsg = error?.response?.message
        ? error?.response?.message
        : error?.sqlMessage
        ? error.sqlMessage
        : "Internal Error";

      throw new BadRequestException(errorMsg, {
        cause: new Error(),
        description: "Bad Request",
      });
      // throw error;
    }
  }

  async create(body: RoleCreateDto): Promise<RoleEntity | undefined> {
    try {
      if (!body?.title && !body?.roleStatus && !body?.parentId) {
        throw new BadRequestException("please enter required fields");
      }

      const role = await this.roleRepository.findOneBy({ title: body?.title });
      if (role) {
        throw new HttpException("Role already exists", HttpStatus.BAD_REQUEST);
      }

      let mappedPermissions = null;
      if (body?.permissions) {
        mappedPermissions = await this.permissionRepository.find({
          where: { id: In(body.permissions) },
        });
        if (!mappedPermissions) {
          throw new BadRequestException("no permissions found!");
        }
      }

      const savedRole =  await this.roleRepository.save({
        ...body,
        users: null,
        permissions: mappedPermissions,
      });
      this.eventEmitter.emit(CACHE_ACL, savedRole);
      return savedRole;
    } catch (error) {
      console.log({ error });
      const errorMsg = error?.response?.message
        ? error?.response?.message
        : error?.sqlMessage
        ? error.sqlMessage
        : "Internal Error";

      throw new BadRequestException(errorMsg, {
        cause: new Error(),
        description: "Bad Request",
      });
      // throw error;
    }
  }

  async update(id: number, body: RoleUpdateDto) {
    try {
      const role = await this.roleRepository.findOneBy({ id }); //TODO: Need to check;
      if (!role) {
        throw new NotFoundException("document");
      }

      // unique title and roleStatus validate
      if (body?.title) {
        const is_title_exists = await this.roleRepository.findOne({
          where: { title: body?.title, id: Not(id) },
        });
        if (is_title_exists) {
          throw new BadRequestException("another role name exist!");
        }
      }

      let mappedPermissions = null;
      if (body?.permissions) {
        mappedPermissions = await this.permissionRepository.find({
          where: { id: In(body.permissions) },
        });
        if (!mappedPermissions) {
          throw new BadRequestException("no permissions found!");
        }
      }

      const updatedRole = await this.roleRepository.save({
        ...body,
        id,
        permissions: mappedPermissions,
      });
      this.eventEmitter.emit(CACHE_ACL, updatedRole);
      return await this.roleRepository.findOne({
        where: { id: updatedRole.id },
        relations: { permissions: true },
      });
    } catch (error) {
      console.log({ error });
      const errorMsg = error?.response?.message
        ? error?.response?.message
        : error?.sqlMessage
        ? error.sqlMessage
        : "Internal Error";

      throw new BadRequestException(errorMsg, {
        cause: new Error(),
        description: "Bad Request",
      });
      // throw error;
    }
  }
  async getGrantList() {


    const roleSelectList = ["id", "title", "roleStatus"];
    const rolePerms = await this.roleRepository
      .createQueryBuilder("R")
      .select(roleSelectList?.map((item) => "R." + item))
      .innerJoinAndSelect("R.permissions", "P")
      .getMany();

    const grantList = [];
    if (rolePerms?.length) {
      rolePerms.forEach(async function (Role) {
        if (Role?.permissions) {
          Role.permissions.forEach(async function (Perm) {
            grantList.push({
              role: Role.title,
              resource: Perm.resource,
              action: Perm.action,
              attributes: Perm.attributes,
            });
          });
        } else {
          //No permissions assigned with this Role!
          grantList.push({
            role: Role.title,
            resource: "No_Resource",
            action: "read",
            // attributes: ''
          });
        }
      });
    }
    grantList.push({
      role: "No_Role",
      resource: "No_Resource",
      action: "read",
    });
    return grantList
  }

  async mapRolesWithPermissions(): Promise<RolesBuilder> {
    const grantList = await this.getGrantList();
    return new RolesBuilder(grantList);
  }

  async getChildRolesRecursively(parentRoleId: number): Promise<RoleEntity[]> {
    // First, fetch the immediate child roles for the given parentRoleId
    const childRoles = await this.roleRepository.find({
      where: { parentId : parentRoleId },
      relations: ['children'], // Load the child roles as well
    });

    let allChildRoles: RoleEntity[] = [...childRoles];

    // Recursively fetch child roles for each child
    for (const role of childRoles) {
      const children = await this.getChildRolesRecursively(role.id);
      allChildRoles = [...allChildRoles, ...children];  // Add the nested children to the result
    }

    return allChildRoles;
  }

}
