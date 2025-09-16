import {
  Injectable,
  NotFoundException,
  BadRequestException,
  HttpStatus,
  ForbiddenException,
  forwardRef,
  Inject,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Brackets, Repository, Not, In, Raw } from "typeorm";

import { UserFindDto } from "../dto/user-find.dto";
import {
  ProfilePassDto,
  UpdateProfilePassDto,
  UserCreateDto,
  UserDto,
  UserUpdateDto,
} from "../dto/user.dto";
import { v4 as uuidv4 } from "uuid";
import UserEntity from "../entities/user.entity";
import {
  FilterOperator,
  FilterSuffix,
  paginate,
  Paginated,
  PaginateQuery,
} from "nestjs-paginate";
import RoleEntity from "src/modules/role/entities/role.entity";
import { SettingService } from "../../commons/setting/services/setting.service";
import { HelperConfigService } from "src/shared/services/helper-config.service";
import { ValidateForgetPassDto } from "src/modules/auth/dto/ForgetPassDto";
import { GeneratorService } from "src/shared/services/generator.service";
import { UtilsProvider } from "src/common/providers/utils.provider";
import { PermissionService } from "src/modules/role/services/permission.service";
import { InAppNotificationService } from "src/modules/notification/services/in-app-notification.service";
import DepartmentEntity from "src/modules/commons/department/entities/department.entity";

@Injectable()
export class UserService {
  // private readonly users: User[];

  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,

    @InjectRepository(RoleEntity)
    private readonly roleRepository: Repository<RoleEntity>,

    @InjectRepository(DepartmentEntity)
    private readonly departmentRepository: Repository<DepartmentEntity>,
    private readonly settingService: SettingService,
    private readonly helperConfigService: HelperConfigService,
    private readonly permissionService: PermissionService,
    @Inject(forwardRef(() => InAppNotificationService))
    private readonly inAppNotificationService: InAppNotificationService,
  ) {
    // private readonly redisCacheService: RedisCacheService,
    //......
  }

  public async findAll(
    query: PaginateQuery,
    user,
  ): Promise<Paginated<UserEntity>> {
    let adminDepartment: any
    const permissions = user.roles_obj.reduce((permissions, role) => {
      return permissions.concat(role.permissions);
    }, []);

    if (!query.filter) {
      query.filter = {};
    }

    if (await this.permissionService.isSystemAdmin(permissions)) {
      // System Admin logic: Fetch all users without applying any role-related filters.
      delete query.filter["roles.title"]; // Ensures no role filters are applied.
    } else if (await this.permissionService.isSuperAdmin(permissions)) {
      query.filter["roles.title"] = ["ADMIN","USER"];
    } else if (await this.permissionService.isAdmin(permissions)) {
      console.log('enter')
      if (user?.departments?.length <= 0) {
        throw new BadRequestException(
          `This logged-in user is not associated with any entity.`,
        );
      }
      adminDepartment = user?.departments?.map(dept => { return dept.id }) ?? null;
      query.filter["roles.title"] = ["USER"]
    }
    console.log({ adminDepartment });
    const queryBuilder = this.userRepository 
      .createQueryBuilder("user")
      .leftJoinAndSelect("user.roles", "roles")
      .leftJoinAndSelect("user.departments", "departments");
    if (adminDepartment) {
      queryBuilder.andWhere("departments.id IN (:...departmentIds)", { departmentIds: adminDepartment });
    }
    if (query?.filter["departments.id"]) {
      queryBuilder.andWhere("departments.id = :department", {
        department: query?.filter["departments.id"],
      });
    }
    if (query?.filter["roles.id"]) {
      queryBuilder.andWhere("roles.id = :rolesId", {
        rolesId: query?.filter["roles.id"],
      });
    }
    if (query?.filter["roles.title"]) {
      queryBuilder.andWhere("roles.title IN (:...rolesTitle)", {
        rolesTitle: query?.filter["roles.title"],
      });
    }
    if (query?.filter?.status) {
      queryBuilder.andWhere("user.status = :status", {
        status: query?.filter?.status,
      });
    }


    return paginate(query, queryBuilder, {
      sortableColumns: ["id", "firstName", "lastName", "email"],
      searchableColumns: ["firstName", "lastName", "email", "phone"],
      defaultSortBy: [["id", "DESC"]],
    });
  }

  public async findAllSupervisor(
    query: PaginateQuery,
  ): Promise<Paginated<UserEntity>> {
    console.log('system admin callinng....')
    const defaultRole = await this.settingService.get(
      "basicSettingsEmployeeSupervisorRoleId",
    );
    if (!defaultRole) {
      throw new BadRequestException(
        `The default employee role is not set. Please contact with admin.`,
      );
    }

    const queryBuilder = this.userRepository
      .createQueryBuilder("user")
      .innerJoinAndSelect(
        "user_roles_role",
        "role",
        "role.userId=user.id AND role.roleId = :roleId",
        { roleId: defaultRole },
      );

    return paginate(query, queryBuilder, {
      sortableColumns: ["id", "firstName", "lastName", "email"],
      searchableColumns: ["firstName", "lastName", "email"],
      defaultSortBy: [["id", "DESC"]],
    });
  }

  public async findUsernames(userIds: any): Promise<any> {
    return userIds;
  }

  async findOne(id: number): Promise<UserEntity> {
    return this.userRepository.findOne({
      where: { id },
      relations: {
        roles: true,
        departments: true,
      },
    });
  }

  async findUser(
    options: Partial<{ email?: string; phone?: string }>,
  ): Promise<UserEntity | undefined> {
    try {
      const queryBuilder = this.userRepository
        .createQueryBuilder("user")
        .leftJoinAndSelect("user.roles", "roles")
        .leftJoinAndSelect("user.departments", "departments")
        .leftJoinAndSelect("roles.permissions", "permissions");
      if (options?.email) {
        queryBuilder.orWhere("user.email = :email", { email: options.email });
      }
      if (options?.phone) {
        queryBuilder.orWhere("user.phone = :phone", { phone: options.phone });
      }
      queryBuilder.addSelect([
        "user.id",
        "user.firstName",
        "user.lastName",
        "user.email",
        "user.phone",
        "user.password",
        // "department.id",
      ]);

      return await queryBuilder.getOne();
    } catch (error) {
      console.log({ error });
      const errorMsg =
        error?.response?.message ?? error?.sqlMessage ?? "Internal Error";

      throw new BadRequestException(errorMsg, {
        cause: new Error(),
        description: "Bad Request",
      });
    }
  }

  async findUserById(
    id: number
  ): Promise<UserEntity | undefined> {
    try {
      const queryBuilder = this.userRepository
        .createQueryBuilder("user")
        .leftJoinAndSelect("user.roles", "roles")
        .leftJoinAndSelect("user.departments", "departments")
        .leftJoinAndSelect("roles.permissions", "permissions");
      queryBuilder.orWhere("user.id = :id", { id: id });
      queryBuilder.addSelect([
        "user.id",
        "user.firstName",
        "user.lastName",
        "user.email",
        "user.phone",
        "user.password",
        "departments.id",
      ]);

      return await queryBuilder.getOne();
    } catch (error) {
      console.log({ error });
      const errorMsg =
        error?.response?.message ?? error?.sqlMessage ?? "Internal Error";

      throw new BadRequestException(errorMsg, {
        cause: new Error(),
        description: "Bad Request",
      });
    }
  }

  async find(query: UserFindDto) {
    const userSelectList = [
      "id",
      "firstName",
      "lastName",
      "email",
      "phone",
      "isEmailVerified",
      "isPhoneVerified",
      "createdAt",
      "updatedAt",
    ];
    try {
      const qb = this.userRepository
        .createQueryBuilder("user")
        .leftJoinAndSelect("user.roles", "roles")
        .leftJoinAndSelect("user.employee", "employee")
        .select(userSelectList?.map((item) => "user." + item))
        .where("user.status = :status", { status: true });
      if (query?.customerInfo) {
        qb.andWhere(
          new Brackets((innerQb) => {
            innerQb
              .orWhere("user.name like :search", {
                search: `%${query?.customerInfo}%`,
              })
              .orWhere("user.email like :search", {
                search: `%${query?.customerInfo}%`,
              })
              .orWhere("user.phone like :search", {
                search: `%${query?.customerInfo}%`,
              });
          }),
        );
      }
      const users = await qb.paginate(query);
      return users;
    } catch (error) {
      console.log({ error });
      const errorMsg =
        error?.response?.message ?? error?.sqlMessage ?? "Internal Error";

      throw new BadRequestException(errorMsg, {
        cause: new Error(),
        description: "Bad Request",
      });
      // throw error;
    }
  }

  async findForJwt(id: number): Promise<UserDto> {
    //Promise<UserEntity>
    try {
      const user = await this.userRepository.findOne({
        where: { id },
        relations: { roles: { permissions: true }, departments: true },
      });

      const theUser = new UserDto();
      Object.assign(theUser, user);
      theUser["roles"] = user.roles.map((item) => {
        return item.title;
      }); //As required by the extension;
      theUser["roles_obj"] = user.roles;

      if (theUser["roles"]?.length === 0) {
        theUser["roles"] = ["No_Role"];
      }

      return theUser;
    } catch (error) {
      console.log({ error });
      const errorMsg =
        error?.response?.message ?? error?.sqlMessage ?? "Internal Error";

      throw new BadRequestException(errorMsg, {
        cause: new Error(),
        description: "Bad Request",
      });
      // throw error;
    }
  }

  async findByEmail(email: string): Promise<UserDto> {
    try {
      const user = await this.userRepository.findOne({
        where: [{ email: email.toLowerCase() }],
        relations: { roles: { permissions: true }, departments: true }
      });
      if (!user)
        return null;
      const theUser = new UserDto();
      Object.assign(theUser, user);
      theUser["roles"] = user.roles.map((item) => {
        return item.title;
      }); //As required by the extension;
      theUser["roles_obj"] = user.roles;

      if (theUser["roles"]?.length === 0) {
        theUser["roles"] = ["No_Role"];
      }

      return theUser;
    } catch (error) {
      console.log({ error });
      const errorMsg =
        error?.response?.message ?? error?.sqlMessage ?? "Internal Error";

      throw new BadRequestException(errorMsg, {
        cause: new Error(),
        description: "Bad Request",
      });
      // throw error;
    }
  }

  async isExistByEmailOrPhone(emailOrPhone: string): Promise<UserEntity> {
    try {
      const user = await this.userRepository.findOne({
        where: [{ email: emailOrPhone.toLowerCase() }, { phone: emailOrPhone }],
        //relations:{roles:{permissions:true}}
      });
      return user;
    } catch (error) {
      console.log({ error });
      const errorMsg =
        error?.response?.message ?? error?.sqlMessage ?? "Internal Error";

      throw new BadRequestException(errorMsg, {
        cause: new Error(),
        description: "Bad Request",
      });
      // throw error;
    }
  }

  async updateUserToken(
    id: number,
    passwordResetKey: string,
    passwordResetToken: string,
  ): Promise<any> {
    const expMin = this.helperConfigService.getNumber(
      "FORGET_PASS_EXPIRY_IN_MINUTES",
      120,
    );
    return this.userRepository.update(id, {
      passwordResetKey: passwordResetKey,
      passwordResetToken: passwordResetToken,
      passwordResetAt: new Date(Date.now() + expMin * 60 * 1000), //10 minutes only!
    });
  }

  async validateForgetPassToken(
    validateForgetPassDto: ValidateForgetPassDto,
  ): Promise<any> {
    return await this.userRepository.findOne({
      select: { email: true, passwordResetKey: true, id: true },
      where: {
        passwordResetToken: validateForgetPassDto.token,
        passwordResetAt: Raw((alias) => `${alias} > NOW()`),
      },
    });
  }

  async updateProfilePass(
    id: number,
    profilePassDto: ProfilePassDto,
  ): Promise<any> {
    if (
      !profilePassDto?.password ||
      profilePassDto.password != profilePassDto.confirmPassword
    ) {
      throw new BadRequestException("Passwords not matched!");
    }

    return this.userRepository.update(id, {
      password: profilePassDto.password,

      //reset columns
      passwordResetKey: null,
      passwordResetToken: null,
      passwordResetAt: null,
    });
  }

  async findCurrentUser(currentUserId: number): Promise<UserEntity> {
    try {
      const queryBuilder = this.userRepository
        .createQueryBuilder("user")
        .leftJoinAndSelect("user.roles", "roles")
        .leftJoin("user.departments", "department")
        .leftJoinAndSelect("roles.permissions", "permissions");

      queryBuilder.where("user.id = :currentUserId", { currentUserId });

      queryBuilder.addSelect([
        "user.id",
        "user.firstName",
        "user.lastName",
        "user.email",
        "user.phone",
        "user.password",
        "department.id",
      ]);

      return await queryBuilder.getOne();
    } catch (error) {
      console.log({ error });
      const errorMsg =
        error?.response?.message ?? error?.sqlMessage ?? "Internal Error";

      throw new BadRequestException(errorMsg, {
        cause: new Error(),
        description: "Bad Request",
      });
    }
  }

  async validateDepartment(
    currentUserId: number,
    departmentId: number,
  ): Promise<DepartmentEntity> {
    let currentUser: UserEntity;
    let department: DepartmentEntity;

    if (!currentUserId) {
      throw new ForbiddenException();
    }
    currentUser = await this.findCurrentUser(currentUserId);
    const isAdmin = currentUser.roles
      .map(({ title }) => title)
      .includes("ADMIN");
    if (!currentUser) {
      throw new ForbiddenException();
    }
    if (isAdmin && currentUser?.departments[0].id !== departmentId) {
      throw new ForbiddenException();
    }

    department = await this.departmentRepository.findOneBy({
      id: departmentId,
    });
    if (!department) {
      throw new BadRequestException(
        `The department ${departmentId} does not exist`,
      );
    }

    return department;
  }

  async create(
    body: UserCreateDto,
    currentUserId: number,
  ): Promise<UserEntity | undefined> {
    try {
      if (!body?.email) {
        throw new BadRequestException("email is not provided");
      }

      //Role validation:
      if (!body?.roles || !Array.isArray(body.roles) || !body.roles.length) {
        throw new BadRequestException("role is not provided");
      }
      // eslint-disable-next-line no-var
      let userRoles: Array<RoleEntity> = [];
      const roles = await this.roleRepository.findBy({
        id: In(body.roles),
      });

      const currentUser =await this.findOne(currentUserId);

      let supeiorIds : number[];
      supeiorIds = await this.getSuperiorChain(currentUser?.roles[0].id);

      // Check if all roles exist and prepare the userRoles array
      for (let roleId of body.roles) {
        const userRole = roles.find(role => role.id === roleId);
        if(supeiorIds.includes(userRole?.id)){
          throw new BadRequestException(`you dont have permission to add this role`);
        }
        if (!userRole) {
          throw new BadRequestException(`The role ${roleId} does not exist`);
        }
        userRoles.push(userRole);
      }

      // Check if the user is a system admin
      const isSystemAdmin = userRoles.some(
        role => role.title.toLowerCase() === 'system_admin'
      );

      // Validate email domain if the user is a system admin
      if (isSystemAdmin && !this.isSQEmail(body.email)) {
        throw new BadRequestException(
          'Invalid email domain. Only SQ company emails are allowed for System Admin.'
        );
      }

      let departments: Array<DepartmentEntity> = [];
      for (let role of body.departments) {
        const department = await this.departmentRepository.findOneBy({
          id: In([role]),
        });
        if (!department) {
          throw new BadRequestException(
            `The department ${role} does not exist`,
          );
        }
        departments.push(department);
      }

      const user = await this.findUser({
        email: body?.email,
        // phone: body?.phone, //from now on duplicate phone is acceptable
      });
      if (!user) {

        const user: any = await this.userRepository.save({
          ...body,
          uuid: uuidv4(),
          roles: userRoles,
          departments
        });

        const isSuperAdmin = userRoles.map(({ title }) => title).includes('SUPER_ADMIN');
        if (isSuperAdmin) {
          const create = await this.inAppNotificationService.create(
            {
              title: 'Create the First Division',
              description: 'Welcome to the SMARTeIS application. To start using the application, please create your first Entity from the Admin Panel.'
            },
            { id: user.id } as UserDto
          );

        }
        return user;
      }
      //from now on duplicate phone be allowed
      const duplicate_value =
        user && (user?.email == body?.email ? "email" : "username");
      if (duplicate_value) {
        throw new BadRequestException(`${duplicate_value} is already in use`);
      }
    } catch (error) {
      console.log({ error });
      const errorMsg =
        error?.response?.message ?? error?.sqlMessage ?? "Internal Error";

      throw new BadRequestException(errorMsg, {
        cause: new Error(),
        description: "Bad Request",
      });
      // throw error;
    }
  }

  private isSQEmail(email: string): boolean {
    const validDomains = ['skillquotient.net', 'skillquotientgroup.com'];
    const emailDomain = email.split('@')[1];
    return validDomains.includes(emailDomain);
  }

  async update(id: number, body: UserUpdateDto, currentUserId: number) {
    try {
      const user = await this.userRepository.findOneBy({ id });
      if (!user) {
        throw new NotFoundException("User not found!");
      }

      user?.isEmailVerified && delete body?.email;
      user?.isPhoneVerified && delete body?.phone;

      // unique email and phone validate
      if (body?.email) {
        const is_email_exists = await this.userRepository.findOne({
          where: { email: body?.email, id: Not(id) },
        });
        if (is_email_exists) {
          throw new BadRequestException(
            "Email is already in use by  another user",
          );
        }
      }

      const currentUser =await this.findOne(currentUserId);

      //Role validation:
      if (!body?.roles || !Array.isArray(body.roles) || !body.roles.length) {
        throw new BadRequestException("role is not provided");
      }

      let supeiorIds : number[];
      supeiorIds = await this.getSuperiorChain(currentUser?.roles[0].id);

      let userRoles: Array<RoleEntity> = [];
      for (let role of body.roles) {
        const userRole = await this.roleRepository.findOneBy({
          id: In([role]),
        });        
        if(supeiorIds.includes(userRole?.id)){
          throw new BadRequestException(`you dont have permission to add this role`);
        }        
        if (!userRole) {
          throw new BadRequestException(`The role ${role} does not exist`);
        }
        userRoles.push(userRole);
      }

      let dapratments: Array<DepartmentEntity> = [];
      for (let role of body.departments) {
        const department = await this.departmentRepository.findOneBy({
          id: In([role]),
        });
        if (!department) {
          throw new BadRequestException(
            `The department ${role} does not exist`,
          );
        }
        dapratments.push(department);
      }

      const updatedUser = await this.userRepository.save({
        ...body,
        id,
        roles: userRoles,
        departments: dapratments,
      });

      return await this.userRepository.findOne({
        where: { id: updatedUser.id },
        relations: { roles: true, departments: true },
      });
    } catch (error) {
      console.log({ error });
      const errorMsg =
        error?.response?.message ?? error?.sqlMessage ?? "Internal Error";

      throw new BadRequestException(errorMsg, {
        cause: new Error(),
        description: "Bad Request",
      });
      // throw error;
    }
  }

  async updateMyProfilePass(
    user: UserEntity,
    updateProfilePassDto: UpdateProfilePassDto,
    res: any,
  ) {
    try {
      //1. Check current logged-in user:
      const foundUser = await this.userRepository.findOne({
        select: ["id", "password"],
        where: { id: user.id },
      });
      if (!user) {
        throw new NotFoundException(
          "Not a valid login! Please logout and retry.",
        );
      }

      //2. Check if the password is matched
      const isPasswordValid = await UtilsProvider.validateHash(
        updateProfilePassDto.currentPassword,
        foundUser.password,
      );
      if (!isPasswordValid) {
        throw new BadRequestException("Current password not matched!");
      }

      //3. Update the password
      const profilePassDto = new ProfilePassDto(
        updateProfilePassDto.password,
        updateProfilePassDto.confirmPassword,
      );
      const result = await this.updateProfilePass(user.id, profilePassDto);
      if (!result || result?.affected == 0) {
        throw new BadRequestException("Password not saved! Please try again.");
      }
      return res.status(HttpStatus.OK).json({
        statusCode: HttpStatus.OK,
        message: "Your account password is updated successfully!",
        status: true,
      });
    } catch (error) {
      console.log({ error });
      const errorMsg =
        error?.response?.message ?? error?.sqlMessage ?? "Internal Error";

      throw new BadRequestException(errorMsg, {
        cause: new Error(),
        description: "Bad Request",
      });
      // throw error;
    }
  }

  async remove(id: number): Promise<void> {
    await this.userRepository.delete(id);
  }

  async getSuperiorChain(currentUserId: number): Promise<number[]> {
    const chain: number[] = [];

    // Start by getting the employee's direct superior and traverse upwards
    let role = await this.roleRepository.findOne({
      where: { id: currentUserId },
      relations: ['parent'],
    });

    // Loop to go up the chain of superiors
    while (role && role.parent) {
      chain.push(role.parentId);  // Add superior's ID to the chain
      role = await this.roleRepository.findOne({
        where: { id: role.parentId },
        relations: ['parent'],
      });;      // Move up to the superior
    }

    return chain;  // Return the chain of superior IDs
  }
}
