import {
  Injectable,
  NotFoundException,
  HttpException,
  BadRequestException,
  HttpStatus,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { paginate, Paginated, PaginateQuery } from "nestjs-paginate";
import { UserDto } from "src/modules/users/dto/user.dto";
// import { RedisCacheService } from 'src/shared/services/redis-cache.service';
import { Brackets, Repository, Not } from "typeorm";

import {
  PermissionCreateDto,
  PermissionUpdateDto,
} from "../dto/permission.dto";

import PermissionEntity, {
  PermissionAction,
  PermissionResource,
} from "../entities/permission.entity";

export enum AppPermissions {
  EMPLOYEE = "Finance Approver",
  ADMIN = "Employee Supervisor",
  HR_ROLE = "HR_ROLE",
}

@Injectable()
export class PermissionService {
  constructor(
    @InjectRepository(PermissionEntity)
    private readonly permissionRepository: Repository<PermissionEntity>,
  ) {
    // @InjectRepository(UserEntity)
    // private readonly userRepository: Repository<UserEntity>,
    // private redisCacheService: RedisCacheService,
    //----
  }

  public async findAll(
    query: PaginateQuery,
  ): Promise<Paginated<PermissionEntity>> {

    return paginate(query, this.permissionRepository, {
      sortableColumns: ["id", "title", "permissionStatus"],
      maxLimit: 1000,
      defaultLimit: 1000,
      searchableColumns: ["title", "permissionStatus"],
      defaultSortBy: [["id", "ASC"]],
    });
  }

  async find(query: PaginateQuery) {
    const permissionSelectList = [
      "id",
      "title",
      "permissionStatus",
      "createdAt",
      "updatedAt",
    ];
    try {
      const qb = this.permissionRepository
        .createQueryBuilder("permission")
        .select(permissionSelectList?.map((item) => "permission." + item))
        .where("permission.status = :status", { status: 1 });
      if (query?.search) {
        qb.andWhere(
          new Brackets((innerQb) => {
            innerQb.orWhere(
              "permission.title like :search OR permission.permissionStatus like :search",
              {
                search: `%${query?.search}%`,
              },
            );
          }),
        );
      }

      return paginate(query, this.permissionRepository, {
        sortableColumns: ["id", "title", "permissionStatus"],
        searchableColumns: ["title", "permissionStatus"],
        defaultSortBy: [["id", "DESC"]],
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

  async findOne(id: number): Promise<PermissionEntity> {
    return this.permissionRepository.findOneBy({ id: id });
  }

  async remove(id: number): Promise<void> {
    await this.permissionRepository.delete(id);
  }

  async findPermission(
    options: Partial<{ title?: string; permissionStatus?: string }>,
  ): Promise<PermissionEntity | undefined> {
    try {
      const queryBuilder =
        this.permissionRepository.createQueryBuilder("permission");
      // .leftJoinAndSelect('permission.permission', 'permission')
      if (options?.title) {
        queryBuilder.orWhere("permission.title = :title", {
          title: options.title,
        });
      }
      if (options?.permissionStatus) {
        queryBuilder.orWhere(
          "permission.permissionStatus = :permissionStatus",
          { permissionStatus: options.permissionStatus },
        );
      }
      queryBuilder.addSelect([
        "permission.id",
        "permission.title",
        "permission.permissionStatus",
      ]);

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

  async create(
    body: PermissionCreateDto,
  ): Promise<PermissionEntity | undefined> {
    try {
      if (!body?.title && !body?.permissionStatus) {
        throw new BadRequestException("please enter required fields");
      }

      const permission = await this.permissionRepository.findOneBy({
        title: body?.title,
      });
      if (permission) {
        throw new HttpException(
          "Permission already exists",
          HttpStatus.BAD_REQUEST,
        );
      }

      return await this.permissionRepository.save({ ...body, users: null });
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

  async update(id: number, body: PermissionUpdateDto) {
    try {
      const permission = await this.permissionRepository.findOneBy({ id }); //TODO: Need to check;
      if (!permission) {
        throw new NotFoundException("Permission not found");
      }

      // unique title and permissionStatus validate
      if (body?.title) {
        const is_title_exists = await this.permissionRepository.findOne({
          where: { title: body?.title, id: Not(id) },
        });
        if (is_title_exists) {
          throw new BadRequestException("another permission name exist!");
        }
      }

      const updatedPermission = await this.permissionRepository.save({
        ...body,
        id,
      });
      return await this.permissionRepository.findOneBy({
        id: updatedPermission.id,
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

  async getMyPermissions(
    userRoles: string[],
    user: UserDto,
  ): Promise<string[]> {

    const permissions: Array<string> = [];
    if (user?.roles_obj?.length) {
      user?.roles_obj.forEach(async function (Role) {
        if (Role?.permissions) {
          Role.permissions.forEach(async function (Perm) {
            if (!permissions.includes(Perm.title)) permissions.push(Perm.title);
          });
        }
      });
    }
    return permissions;
  }

  async isSuperAdmin(permissions: PermissionEntity[]): Promise<boolean> {
    return Boolean(
      permissions.find(
        (permission) =>
          permission.resource === PermissionResource.USER_SUPER_ADMIN &&
          permission.action === PermissionAction.READ,
      ),
    );
  }
  async isSystemAdmin(permissions: PermissionEntity[]): Promise<boolean> {
    return Boolean(
      permissions.find(
        (permission) =>
          permission.resource === PermissionResource.SQ_SYSTEM_ADMIN &&
          permission.action === PermissionAction.READ,
      ),
    );
  }
  
  async isAdmin(permissions: PermissionEntity[]): Promise<boolean> {
    return Boolean(
      permissions.find(
        (permission) =>
          permission.resource === PermissionResource.USER_ADMIN &&
          permission.action === PermissionAction.READ,
      ),
    );
  }
  async isAdminOrUser(permissions: PermissionEntity[]): Promise<boolean> {
    const isSystemAdmin = await this.isSystemAdmin(permissions);
    const isAdmin = await this.isAdmin(permissions);
    const isSuperAdmin = await this.isSuperAdmin(permissions);
  
    // If the user is a System Admin, Admin, or Super Admin, return false
    if (isSystemAdmin || isAdmin || isSuperAdmin) {
      return false;
    }
  
    // If none of the above roles are present, return true for User role
    return true;
  }
  


}
