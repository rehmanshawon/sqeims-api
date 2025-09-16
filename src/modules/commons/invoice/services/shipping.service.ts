import {
  Injectable,
  HttpStatus,
  BadRequestException,
  PreconditionFailedException,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, DataSource, In, Not, QueryRunner, EntityManager } from "typeorm";

import StateEntity from "src/modules/commons/sqeims-core/entities/state.entity";
import { ResourceService } from "src/modules/resource/services/resource.service";
import { CountryService } from "src/modules/commons/sqeims-core/services/country.service";
import UserEntity from "src/modules/users/entities/user.entity";
import { UtilsProvider } from "src/common/providers/utils.provider";
import ShippingEntity from "../entities/shipping.entity";
import PartyResponse from "../dto/party.response";
import { ShippingDto } from "../dto/shipping.dto";
import { ShippingUpdateDto } from "../dto/shipping-update.dto";
import { ErrorUtils } from "../../utils/error-utils";
import { PartyIdentificationType, PartyTypeToIdType } from "src/common/constants/party-type";
import { IrbmService } from "../../irbm/services/irbm.service";
import { invoiceFields } from "src/common/constants/invoice-default-field";
import { LoggerService } from "src/shared/services/logger.service";

const phoneUtil =
  require("google-libphonenumber").PhoneNumberUtil.getInstance();
const shortMetadata = require("google-libphonenumber")
  .PhoneNumberUtil.getInstance()
  .getSupportedRegions();

const countries = require("i18n-iso-countries");

@Injectable()
export class ShippingService {
  // private readonly users: User[];
  private consolidatedBuyerTin: string = invoiceFields.LOCAL_TIN;;

  constructor(
    @InjectRepository(ShippingEntity)
    private readonly shippingRepository: Repository<ShippingEntity>,
    @InjectRepository(StateEntity)
    private readonly stateRepository: Repository<StateEntity>,
    private readonly resourceService: ResourceService,
    private readonly countryService: CountryService,
    private readonly dataSource: DataSource, // private readonly datasource,
    private readonly irbmService: IrbmService,
    private readonly loggerService: LoggerService
  ) {
    //......
  }

  async findAll(): Promise<ShippingEntity[]> {
    return this.shippingRepository.find();
  }

  async findOne(uuid: string): Promise<any> {
    return this.shippingRepository.findOne({
      where: { uuid: uuid },
    });
  }

  async create(
    createShippingDto: ShippingDto,
    res: any,
    user: UserEntity,
    file: Express.Multer.File,
  ): Promise<ShippingEntity | UserEntity> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const TIN = await this.shippingRepository.findOneBy({
        TIN: createShippingDto?.tin,
      });

      if (TIN) {
        throw new PreconditionFailedException("Shipping TIN already exist!");
      }

      let mappedResource = null;
      if (file) {
        const startDt = new Date();
        //FILE PROCESS: Move the file from /tmp to /target and SAVE into DB
        const newFileName =
          "SQeIMSP" +
          "-" +
          UtilsProvider.capitalizeAndConcat(createShippingDto.name);
        mappedResource = await this.resourceService.saveToResource(
          file,
          newFileName,
          user,
          "uploads/party-docs/" +
          startDt.getFullYear() +
          "/" +
          (startDt.getMonth() + 1).toString().padStart(2, "0"),
          "party-document",
        );
        if (!mappedResource) {
          throw new NotFoundException("Asset Document file not found!");
        }
      }

      const newCreateShipping: any = {
        ...createShippingDto,
        resource: mappedResource,
        resources: mappedResource,
      };

      const shippingData = queryRunner.manager.create(
        ShippingEntity,
        newCreateShipping,
      );
      const newCreatedShipping = await queryRunner.manager.save(shippingData);

      await queryRunner.commitTransaction();

      const individualShipping = await this.shippingRepository.findOne({
        where: { id: newCreatedShipping.id },
      });
      return res.status(HttpStatus.OK).json({
        statusCode: HttpStatus.OK,
        data: individualShipping,
        // message: resPonse,
      });
    } catch (error) {
      await queryRunner.rollbackTransaction();
      this.loggerService.logError( `ShippingService/create this error is: ${error}`);
      throw new BadRequestException(error.response);
    } finally {
      await queryRunner.release();
    }
  }

  // * Find by IDs
  async findByIds(shippingIds: number[]): Promise<any> {
    return this.shippingRepository.findBy({
      id: In(shippingIds),
    });
  }

  // update shipping
  async update(
    uuid: string,
    body: ShippingUpdateDto,
    user: UserEntity,
    file: Express.Multer.File,
  ): Promise<any> {
    try {
      const shipping = await this.shippingRepository.findOne({
        where: { uuid },
      });
      if (!shipping) {
        throw new NotFoundException("shipping not found");
      }

      if (body?.tin) {
        const is_shippingTIN_exists = await this.shippingRepository.findOne({
          where: { TIN: body?.tin, uuid: Not(uuid) },
        });
        if (is_shippingTIN_exists) {
          throw new BadRequestException("another Shipping TIN already exist!");
        }
      }

      if (body?.registrationNo) {
        const is_shippingSstRegistrationNumber_exists =
          await this.shippingRepository.findOne({
            where: {
              registrationNo: body?.registrationNo,
              uuid: Not(uuid),
            },
          });
        if (is_shippingSstRegistrationNumber_exists) {
          throw new BadRequestException(
            "another Shipping Sst Registration Number already exist!",
          );
        }
      }

      const updatedIndividualShipping = await this.shippingRepository.findOne({
        where: { id: shipping.id },
      });

      return updatedIndividualShipping;
    } catch (error) {
      this.loggerService.logError(`ShippingService/update this error is : ${error}`);
      throw new BadRequestException(error.response);
    }
  }

  async getShippingDetailsFromShippingDto(
    manager: EntityManager,
    shippingDto: ShippingDto,
    departmentTin: string,
  ) {    

    if (!shippingDto.name || !shippingDto.addressLine1 || !shippingDto.partyIdentificationType) {      
      return;
    }

    if (shippingDto.tin) {
      const tinValid = await this.isValidShippingTin(shippingDto, departmentTin);
      if (!tinValid) {
        ErrorUtils.throwBadRequestException("shippingDetails.tin", "The shipping tin '" + shippingDto?.tin + "' is invalid");
      }
    }

    const newShippingObj: any = manager.create(ShippingEntity, {
      ...new ShippingEntity(),
      TIN: shippingDto.tin,
      registrationNo: shippingDto.registrationNo,
      mykadIdNo: shippingDto.mykadIdNo,
      passportNumber: shippingDto.passportNumber,
      name: shippingDto.name,
      addressLine1: shippingDto.addressLine1,
      addressLine2: shippingDto.addressLine2,
      addressLine3: shippingDto.addressLine3,
      postCode: shippingDto.postCode,
      city: shippingDto.city,
      shipmentId: shippingDto.shipmentId,
      shipmentAllowanceChargeAmount: shippingDto.shipmentAllowanceChargeAmount,
      shipmentAllowanceChargeReason: shippingDto.shipmentAllowanceChargeReason,
      shipmentFreightAllowanceChargeIndicator: shippingDto.shipmentFreightAllowanceChargeIndicator,
      partyIdentificationType: shippingDto.partyIdentificationType,
    });

    if (shippingDto.country) {
      const country = await this.countryService.findByCode(shippingDto.country);
      newShippingObj['country'] = country;
    }

    if (shippingDto.state) {
      const state = await this.stateRepository.findOne({
        where: { stateName : shippingDto.state }
      });
      newShippingObj['state'] = state;
    }

    return await manager.save(newShippingObj);
  }

  getSingleLineShippingAddress(shipping: ShippingEntity): string {
    let address = "";

    if (shipping.addressLine1 === "NA") {
      return "NA";
    }

    address += shipping.addressLine1;

    if (shipping.addressLine2 && shipping.addressLine2 !== "NA") {
      address += ", " + shipping.addressLine2;
    }
    if (shipping.addressLine3 && shipping.addressLine3 !== "NA") {
      address += ", " + shipping.addressLine3;
    }
    if (shipping.city && shipping.city !== "NA") {
      address += ", " + shipping.city;
    }
    if (shipping.state && shipping.state.stateName !== "NA") {
      address += ", " + shipping.state.stateName;
    }
    if (shipping.postCode && shipping.postCode !== "NA") {
      address += ", " + shipping.postCode;
    }
    if (shipping.country && shipping.country.countryName !== "NA") {
      address += ", " + shipping.country.countryName;
    }

    return address;
  }

  getShippingResponseFromShipping(shipping: ShippingEntity): PartyResponse {
    if (!shipping) return new PartyResponse();

    return {
      ...new PartyResponse(),
      name: shipping.name,
      email: shipping.email,
      tin: shipping.TIN,
      registrationNo: shipping.registrationNo,
      mykadIdNo: shipping.mykadIdNo,
      passportNumber: shipping.passportNumber,
      sstRegistrationNumber: shipping.registrationNo,
      msicCode: shipping.msicCode ? shipping.msicCode.msicCode : "",
      address: this.getSingleLineShippingAddress(shipping),
      partyIdentificationType: shipping.partyIdentificationType,
      addressLine1: shipping?.addressLine1,
      addressLine2: shipping?.addressLine2,
      addressLine3: shipping?.addressLine3,
      state: shipping?.state?.stateName,
      city: shipping?.city,
      country: shipping?.country?.countryName,
    };
  }

  async getShippingResponseFromShippingPayload(payload: any): Promise<PartyResponse> {
    if (!payload) {
      return new PartyResponse();
    }
    return {
      ...new PartyResponse(),
      name: payload["name"],
      tin: payload["tin"],
      sstRegistrationNumber: payload["sstRegistrationNumber"],
      tourismTaxRegistrationNumber: payload["tourismTaxRegistrationNumber"],
      businessActivityDescription: payload["businessActivityDescription"],
      registrationNo: payload["registrationNo"],
      msicCode: payload["msicCode"],
      email: payload["email"],
      contactNumber: payload["contactNumber"],
      addressLine1: payload["addressLine1"],
      addressLine2 :payload["addressLine2"],
      addressLine3 :payload["addressLine3"],

      address: [
        payload["addressLine1"],
        payload["addressLine2"],
        payload["addressLine3"],
        payload["city"],
        payload["postCode"],
        payload["state"],
        payload["country"],
      ].join(","),
    };
  }

  async isValidShippingTin(shippingDto: ShippingDto, departmentTin: string): Promise<boolean> {
    let identificationType = null, identificationValue = null;
    if (shippingDto.partyIdentificationType) {
      identificationType = PartyTypeToIdType[shippingDto.partyIdentificationType].idType;

      switch (shippingDto.partyIdentificationType) {
        case PartyIdentificationType.BUSINESS:
          identificationValue = shippingDto.registrationNo;
          break;
        case PartyIdentificationType.MALAY_INDIVIDUAL:
          identificationValue = shippingDto.mykadIdNo;
          break;
        case PartyIdentificationType.NON_MALAY_INDIVIDUAL:
          identificationValue = shippingDto.passportNumber;
          break;
        case PartyIdentificationType.ARMY:
          identificationValue = shippingDto.armyNumber;
          break;
        default:
          identificationValue = null;
      }
    }
    if (identificationType && identificationValue) {
      return await this.irbmService.validateTaxPayerTin(shippingDto.tin, identificationType, identificationValue, departmentTin);
    }
    return false;
  }
}
