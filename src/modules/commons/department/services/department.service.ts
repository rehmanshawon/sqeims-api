import {
  BadRequestException,
  HttpStatus,
  Injectable,
  NotFoundException,
  PreconditionFailedException,
} from "@nestjs/common";
import { DataSource, Not, Raw, Repository } from "typeorm";
import {
  FilterOperator,
  PaginateQuery,
  Paginated,
  paginate,
} from "nestjs-paginate";
import { ResourceService } from "src/modules/resource/services/resource.service";
import { InjectRepository } from "@nestjs/typeorm";
import UserEntity from "src/modules/users/entities/user.entity";
import DepartmentEntity from "../entities/department.entity";
import { DepartmentDto } from "../dto/department.dto";
import { DepartmentUpdateDto } from "../dto/department-update.dto";
import { v4 as uuidv4 } from "uuid";
import { IrbmService } from "../../irbm/services/irbm.service";
import { IrbmTokenManagementService } from "../../irbm/services/irbm-token-management.service";
import { UpdateTINVerifyDto } from "../dto/update-tin-verify";
import { MasterDataService } from "../../invoice/services/master-data.service";
import CountryEntity from "../../sqeims-core/entities/country.entity";
import StateEntity from "../../sqeims-core/entities/state.entity";
import { CountryService } from "../../sqeims-core/services/country.service";
import { StateService } from "../../sqeims-core/services/state.service";
import { SupplierDto } from "../../invoice/dto/supplier.dto";
import { PartyIdentificationType } from "../../../../common/constants/party-type";
import { UserDto } from "src/modules/users/dto/user.dto";
import { PermissionService } from "src/modules/role/services/permission.service";

@Injectable()
export class DepartmentService {
  constructor(
    @InjectRepository(DepartmentEntity)
    private readonly departmentRepository: Repository<DepartmentEntity>,
    private readonly resourceService: ResourceService,
    private readonly dataSource: DataSource,
    private readonly irbmService: IrbmService,
    private readonly irbmTokenManagementService: IrbmTokenManagementService,
    private readonly countryService: CountryService,
    private readonly permissionService: PermissionService,
    private readonly stateService: StateService,

  ) { }

  public async validateCountryAndState(countryCodeOrName: string, stateCodeOrName: string) {
    // * State and Country
    const country = await this.countryService.getCountryByCodeOrName(countryCodeOrName)

    if (!country) {
      throw new PreconditionFailedException(
        "Country not found!",
      );
    }

    const state = await this.stateService.getStateByCodeOrName(stateCodeOrName)

    if (!state) {
      throw new PreconditionFailedException(
        "State not found!",
      );
    }

    return { country, state }
  }

  //get the department list
  public async findAll(query: PaginateQuery, user: UserDto): Promise<Paginated<DepartmentEntity>> {
    let adminDepartment: any
    const permissions = user.roles_obj.reduce((permissions, role) => {
      return permissions.concat(role.permissions);
    }, []);

    if (!query.filter) {
      query.filter = {};
    }
    if (!await this.permissionService.isSuperAdmin(permissions) && !await this.permissionService.isSystemAdmin(permissions)) {
      console.log("enter")
      if (user?.departments?.length <= 0) {
        throw new BadRequestException(
          `This logged-in user is not associated with any department.`,
        );
      }
      adminDepartment = user?.departments?.map(dept => { return dept.id });
    }
    console.log("Department service");
    const queryBuilder = this.departmentRepository
      .createQueryBuilder("deparment")
    if (adminDepartment) {
      queryBuilder.andWhere("deparment.id IN (:...departmentIds)", { departmentIds: adminDepartment });
    }
    if (query?.filter?.status) {
      queryBuilder.andWhere("deparment.status = :status", {
        status: query?.filter?.status,
      });
    }
    return paginate(query, queryBuilder, {
      sortableColumns: ["id", "name", "email"],
      searchableColumns: ["name", "email", "phone", "website"],
      defaultSortBy: [["id", "DESC"]]
    });
  }

  async findOne(id: number): Promise<DepartmentEntity> {
    return this.departmentRepository.findOne({
      where: { id },
      relations: { country: true, state: true, city: true }
    });
  }

  async findAllByPDFPath(): Promise<DepartmentEntity[]> {
    const departments = await this.departmentRepository.find({
      where: {
        outboundPdf: Raw(alias => `${alias} IS NOT NULL AND ${alias} != ''`),
      },
    });

    return departments;
  }


  async findAllByOutboundJsonPath(): Promise<DepartmentEntity[]> {
    const departments = await this.departmentRepository.find({
      where: {
        outboundJson: Raw(alias => `${alias} IS NOT NULL AND ${alias} != ''`),
      },
    });

    return departments;
  }

  public async isExist(companyCode: string): Promise<boolean> {
    const department = await this.departmentRepository.findOne({
      where: { companyCode }
    });
    // console.log("==department validator==", department)
    //if any department found with the specified name, it will return true
    if (department) return true;
    else return false;
  }

  //create department
  async create(
    createDepartmentDto: DepartmentDto,
    res: any,
    user: UserDto,
  ): Promise<DepartmentEntity> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const permissions = user.roles_obj.reduce((permissions, role) => {
        return permissions.concat(role.permissions);
      }, []);

      if (!await this.permissionService.isSystemAdmin(permissions)) {
        throw new PreconditionFailedException(
          "This user haven't any access for creating entity!",
        );
      }

      if (createDepartmentDto?.name) {
        const dptName = await this.departmentRepository.find({
          where: {
            name: createDepartmentDto?.name,
          },
        });

        if (dptName.length > 0) {
          throw new PreconditionFailedException(
            "Entity name already exist!",
          );
        }
      }

      if (createDepartmentDto?.inbound) {

        const inbound = await this.departmentRepository.find({
          where: {
            inbound: createDepartmentDto?.inbound,
          },
        });

        if (inbound.length > 0) {
          throw new PreconditionFailedException(
            "Inbound path already exist!",
          );
        }
      }

      if (createDepartmentDto?.companyCode) {
        const companyCode = await this.departmentRepository.find({
          where: {
            companyCode: createDepartmentDto?.companyCode,
          },
        });

        if (companyCode.length > 0) {
          throw new PreconditionFailedException(
            "Entity Company Code already exist!",
          );
        }
      }

      if (createDepartmentDto?.companyCode) {
        const dptCompanyCode = await this.departmentRepository.find({
          where: {
            companyCode: createDepartmentDto?.companyCode,
          },
        });

        if (dptCompanyCode.length > 0) {
          throw new PreconditionFailedException(
            "Company Code already exist!",
          );
        }
      }

      if (createDepartmentDto?.sstRegNo) {
        const sstRegNo = await this.departmentRepository.find({
          where: {
            sstRegNo: createDepartmentDto?.sstRegNo,
          },
        });

        if (sstRegNo.length > 0) {
          throw new PreconditionFailedException(
            "Entity sst registration number already exist!",
          );
        }
      }

      if (createDepartmentDto?.email) {
        const email = await this.departmentRepository.find({
          where: {
            email: createDepartmentDto?.email,
          },
        });

        if (email.length > 0) {
          throw new PreconditionFailedException(
            "Entity email already exist!",
          );
        }
      }

      if (createDepartmentDto?.TIN && createDepartmentDto?.TIN !== "e2e-TIN") {
        const TIN = await this.departmentRepository.find({
          where: {
            TIN: createDepartmentDto?.TIN,
          },
        });

        if (TIN.length > 0) {
          throw new PreconditionFailedException(
            "Entity TIN already exist!",
          );
        }
      }

      // console.log("createDepartmentDto?.ttRegNo", createDepartmentDto?.ttRegNo);

      if (createDepartmentDto?.ttRegNo) {
        const tourTaxRegNo = await this.departmentRepository.find({
          where: {
            ttRegNo: createDepartmentDto?.ttRegNo,
          },
        });


        if (tourTaxRegNo.length > 0) {
          throw new PreconditionFailedException(
            "Tourism tax registration number already exist!",
          );
        }
      }

      // if (createDepartmentDto?.phone) {
      //   const phone = await this.departmentRepository.find({
      //     where: {
      //       phone: createDepartmentDto?.phone,
      //     },
      //   });

      //   if (phone.length > 0) {
      //     throw new PreconditionFailedException(
      //       "Department phone number already exist!",
      //     );
      //   }
      // }

      // * State and Country
      let newCreateDepartment: any = createDepartmentDto;
      if (createDepartmentDto?.country && createDepartmentDto?.state) {
        // const { country, state } = await this.validateCountryAndState(createDepartmentDto?.country, createDepartmentDto?.state)
        newCreateDepartment = {
          ...createDepartmentDto,
          // country,
          // state,
        };
      }



      let departmentData = queryRunner.manager.create(
        DepartmentEntity,
        newCreateDepartment,
      );

      departmentData.uuid = uuidv4();
      departmentData.status = createDepartmentDto.status;
      if (!departmentData.bankAccNo) {
        departmentData.bankAccNo = "";
      }

      departmentData.status = [true, "true"].includes(
        createDepartmentDto.status,
      );

      const newCreatedDepartment =
        await queryRunner.manager.save(departmentData);

      await queryRunner.commitTransaction();

      const individualDepartment = await this.departmentRepository.findOne({
        where: { uuid: newCreatedDepartment.uuid },
      });

      return res.status(HttpStatus.OK).json({
        statusCode: HttpStatus.OK,
        data: individualDepartment,
      });
    } catch (error) {
      await queryRunner.rollbackTransaction();
      console.log(
        "=======Error:Failed to create department ===========",
        error,
      );
      throw new BadRequestException(error.response);
    } finally {
      await queryRunner.release();
    }
  }

  // update department
  async update(
    id: string,
    body: DepartmentUpdateDto,
    user: UserDto,
  ): Promise<any> {
    try {
      const department = await this.departmentRepository.findOne({
        where: { id: parseInt(id) },
      });
      if (!department) {
        throw new NotFoundException("Entity not found");
      }
      const permissions = user.roles_obj.reduce((permissions, role) => {
        return permissions.concat(role.permissions);
      }, []);
      if (!await this.permissionService.isSystemAdmin(permissions)) {
        throw new PreconditionFailedException(
          "This user haven't any access for creating entity!",
        );
      }

      const { inbound, outbound, processing, logs, backup } = body;
      const requiredFields = ['inbound', 'outbound', 'processing', 'logs', 'backup'];
      const isAnyFieldProvided = inbound || outbound || processing || logs || backup;
      if (isAnyFieldProvided) {
        const missingFields = requiredFields.filter((field) => !body[field]);
        if (missingFields.length > 0) {
          throw new BadRequestException(`Missing required fields: ${missingFields.join(', ')}`);
        }
      }


      if (body?.name) {
        const dptName = await this.departmentRepository.find({
          where: {
            name: body?.name,
          },
        });

        if (
          dptName.length > 0 &&
          dptName[0].id.toString().trim() != id.trim()
        ) {
          throw new PreconditionFailedException(
            "Entity name already exist!",
          );
        }
      }

      if (body?.TIN && body?.TIN !== "e2e-TIN") {
        const is_TIN_exists = await this.departmentRepository.findOne({
          where: { TIN: body?.TIN, id: Not(parseInt(id)) },
        });
        if (is_TIN_exists) {
          throw new BadRequestException(
            "another entity TIN already exist!",
          );
        }
      }

      if (body?.sstRegNo) {
        const is_partySstRegistrationNumber_exists =
          await this.departmentRepository.findOne({
            where: {
              sstRegNo: body?.sstRegNo,
              id: Not(parseInt(id)),
            },
          });
        if (is_partySstRegistrationNumber_exists) {
          throw new BadRequestException(
            "another entity sst registration number already exist!",
          );
        }
      }

      let newUpdatedBody: any = body;
      if (body?.country && body?.state) {
        // * State and Country
        // const { country, state } = await this.validateCountryAndState(body?.country, body?.state)
        newUpdatedBody = {
          ...body,
          // country,
          // state,
        };
      }

      if (body?.status) {
        newUpdatedBody.status = [true, "true"].includes(body.status);
      }

      await this.departmentRepository.update(
        id,
        newUpdatedBody
      );
      const updatedIndividualDepartment =
        await this.departmentRepository.findOne({
          where: { id: parseInt(id) },
        });
      return updatedIndividualDepartment;
    } catch (error) {
      console.log(error);
      throw new BadRequestException(error.response);
    }
  }

  async findByCompanyCode(code: string): Promise<DepartmentEntity | undefined> {
    return this.departmentRepository.findOne({ where: { companyCode: code } })
  }

  async validateTIN(id: number, updateTINVerifyDto: UpdateTINVerifyDto): Promise<any> {
    const department = await this.findOne(id);
    if (department?.isTINVerifiyed) return { success: false, message: 'TIN already verified' }
    const validateTin = await this.irbmService.validateTaxPayerTin(department?.TIN, updateTINVerifyDto.identificationType, updateTINVerifyDto.identificationValue, department.TIN);

    if (validateTin) {
      await this.departmentRepository.update(id, { isTINVerifiyed: true });
      return { success: true, message: 'TIN verified Successfully' }
    } else return { success: false, message: 'TIN verifcation failed' }
  }

  async IRBMEndorsment(id: number): Promise<any> {
    try {
      const department = await this.findOne(id);
      if (!department.isIRBMEndorsed) {

        const endrosementToken = await this.irbmTokenManagementService.generateTokenBasedOnTIN(department?.TIN);
        if (!endrosementToken) return { success: false, message: 'IRBM endorsment failed' }
        await this.departmentRepository.update(id, { isIRBMEndorsed: true });
        return { success: true, message: 'Sucessfully IRBM endorsment' }

      } else if (department.isIRBMEndorsed) return { success: false, message: 'Already IRBM endored' }

    } catch (error) {
      throw new BadRequestException('IRBM endorsment failed')
    }

  }

  async getSupplierFromCompanyCode(companyCode: string): Promise<Partial<SupplierDto>> {
    const department = await this.departmentRepository.findOne({
      where: { companyCode },
      select: [
        'name',
        'TIN',
        'bizRegNo',
        'email',
        'phone',
        'miscCode',
        'bizActivityDes',
        'addressLine1',
        'addressLine2',
        'addressLine3',
        'postCode',
        'city',
        'state',
        'country',
        'website',
        'sstRegNo',
        'ttRegNo',
      ],
      relations: ['state', 'country'],
    });

    return {
      name: department.name,
      tin: department.TIN,
      msicCode: department.miscCode,
      email: department.email,
      businessActivityDescription: department.bizActivityDes,
      addressLine1: department.addressLine1,
      addressLine2: department.addressLine2,
      addressLine3: department.addressLine3,
      city: department.city?.cityName,
      state: department.state.stateCode,
      country: department.country.countryCode,
      contactNumber: department.phone,
      sstRegistrationNumber: department.sstRegNo,
      tourismTaxRegistrationNumber: department.ttRegNo,
      postCode: department.postCode,
      partyIdentificationType: PartyIdentificationType.BUSINESS,
      registrationNo: department.bizRegNo,
    }
  }

  getSingleLineDepartmentAddress(department: DepartmentEntity): string {
    if (department?.addressLine1 === "NA") return "NA";
    let address = "";
    address += department?.addressLine1;

    if (department?.addressLine2 && department?.addressLine2 !== "NA") address += ", " + department?.addressLine2;
    if (department?.addressLine3 && department?.addressLine3 !== "NA") address += ", " + department?.addressLine3;
    if (department?.city && department?.city?.cityName !== "NA") address += ", " + department?.city;
    if (department?.state && department?.state?.stateName !== "NA") address += ", " + department?.state?.stateName;
    if (department?.postCode && department?.postCode !== "NA") address += ", " + department?.postCode;
    if (department?.country && department?.country?.countryName !== "NA") address += ", " + department?.country?.countryName;
    return address;
  }
}
