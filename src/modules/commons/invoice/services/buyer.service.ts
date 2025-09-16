import {
  Injectable,
  HttpStatus,
  BadRequestException,
  PreconditionFailedException,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, DataSource, In, Not, EntityManager } from "typeorm";
import { CustomValidationException } from "src/common/exceptions/custom-validation.exception";
import { PartyIdentificationType, PartyTypeToIdType } from "src/common/constants/party-type";
import { CountryService } from "src/modules/commons/sqeims-core/services/country.service";

const phoneUtil =
  require("google-libphonenumber").PhoneNumberUtil.getInstance();
const shortMetadata = require("google-libphonenumber")
  .PhoneNumberUtil.getInstance()
  .getSupportedRegions();

import countries from "i18n-iso-countries";
import StateEntity from "src/modules/commons/sqeims-core/entities/state.entity";
import { ResourceService } from "src/modules/resource/services/resource.service";
import UserEntity from "src/modules/users/entities/user.entity";
import { UtilsProvider } from "src/common/providers/utils.provider";
import BuyerEntity from "../entities/buyer.entity";
import { BuyerDto } from "../dto/buyer.dto";
import { BuyerUpdateDto } from "../dto/buyer-update.dto";
import PartyResponse from "../dto/party.response";
import { IrbmService } from "../../irbm/services/irbm.service";
import { ErrorUtils } from "../../utils/error-utils";
import { CommonUtility } from "../utils/common.utility";
import ClassificationEntity from "../../sqeims-core/entities/classification.entity";
import { InvoiceType } from "../constants/invoice-type";
import { invoiceFields } from "src/common/constants/invoice-default-field";
import { StateService } from "../../sqeims-core/services/state.service";

@Injectable()
export class BuyerService {
  // private readonly users: User[];
  private consolidatedBuyerTin: string = invoiceFields.LOCAL_TIN;

  constructor(
    @InjectRepository(BuyerEntity)
    private readonly buyerRepository: Repository<BuyerEntity>,
    @InjectRepository(StateEntity)
    private readonly stateRepository: Repository<StateEntity>,
    private readonly resourceService: ResourceService,
    private readonly countryService: CountryService,
    private readonly stateService: StateService,
    private readonly dataSource: DataSource, // private readonly datasource,
    private readonly irbmService: IrbmService, // private readonly datasource,
  ) { }

  async findAll(): Promise<BuyerEntity[]> {
    return this.buyerRepository.find();
  }

  async findOne(uuid: string): Promise<any> {
    return this.buyerRepository.findOne({
      where: { uuid: uuid },
    });
  }

  async findByTin(tin: string): Promise<any> {
    return this.buyerRepository.findOne({
      where: { TIN: tin },
    });
  }


  async create(
    createBuyerDto: BuyerDto,
    res: any,
    user: UserEntity,
    file: Express.Multer.File,
  ): Promise<BuyerEntity | UserEntity | StateEntity> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const sstRegNo = await this.buyerRepository.findOneBy({
        sstRegistrationNumber: createBuyerDto?.sstRegistrationNumber,
      });

      if (sstRegNo) {
        throw new PreconditionFailedException(
          "Buyer sst registration number already exist!",
        );
      }
      const email = await this.buyerRepository.findOneBy({
        email: createBuyerDto?.email,
      });

      if (email) {
        throw new PreconditionFailedException("Buyer email already exist!");
      }
      const TIN = await this.buyerRepository.findOneBy({
        TIN: createBuyerDto?.tin,
      });

      if (TIN) {
        throw new PreconditionFailedException("Buyer TIN already exist!");
      }

      const contactNo = await this.buyerRepository.findOneBy({
        contactNumber: createBuyerDto?.contactNumber,
      });

      if (contactNo) {
        throw new PreconditionFailedException(
          "Buyer contact number already exist!",
        );
      }

      let mappedResource = null;
      if (file) {
        const startDt = new Date();
        //FILE PROCESS: Move the file from /tmp to /target and SAVE into DB
        const newFileName =
          "SQeIMSP" +
          "-" +
          UtilsProvider.capitalizeAndConcat(createBuyerDto.name);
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

      const newCreateBuyer: any = {
        ...createBuyerDto,
        resource: mappedResource,
        resources: mappedResource,
      };

      const buyerData = queryRunner.manager.create(
        BuyerEntity,
        newCreateBuyer,
      );
      const newCreatedBuyer = await queryRunner.manager.save(buyerData);

      await queryRunner.commitTransaction();

      const individualBuyer = await this.buyerRepository.findOne({
        where: { id: newCreatedBuyer.id },
      });
      return res.status(HttpStatus.OK).json({
        statusCode: HttpStatus.OK,
        data: individualBuyer,
        // message: resPonse,
      });
    } catch (error) {
      await queryRunner.rollbackTransaction();
      console.log("=======Error:Failed to create buyer ===========", error);
      throw new BadRequestException(error.response);
    } finally {
      await queryRunner.release();
    }
  }

  // * Find by IDs
  async findByIds(buyerIds: number[]): Promise<any> {
    return this.buyerRepository.findBy({
      id: In(buyerIds),
    });
  }

  // update buyer
  async update(
    uuid: string,
    body: BuyerUpdateDto,
    user: UserEntity,
    file: Express.Multer.File,
  ): Promise<any> {
    try {
      const buyer = await this.buyerRepository.findOne({
        where: { uuid },
      });
      if (!buyer) {
        throw new NotFoundException("buyer not found");
      }

      if (body?.TIN) {
        const is_TIN_exists = await this.buyerRepository.findOne({
          where: { TIN: body?.TIN, uuid: Not(uuid) },
        });
        if (is_TIN_exists) {
          throw new BadRequestException("another buyer TIN already exist!");
        }
      }

      if (body?.sstRegistrationNumber) {
        const is_sstRegistrationNumber_exists =
          await this.buyerRepository.findOne({
            where: {
              sstRegistrationNumber: body?.sstRegistrationNumber,
              uuid: Not(uuid),
            },
          });
        if (is_sstRegistrationNumber_exists) {
          throw new BadRequestException(
            "another buyer Sst Registration Number already exist!",
          );
        }
      }

      const updatedIndividualBuyer = await this.buyerRepository.findOne({
        where: { id: buyer.id },
      });

      return updatedIndividualBuyer;
    } catch (error) {
      console.log(error);
      throw new BadRequestException(error.response);
    }
  }

  async getBuyerFromBuyerDto(
    manager: EntityManager,
    buyerDto: BuyerDto,
    classification: ClassificationEntity,
    departmentTin: string,
    invType: string
  ) {
    const isConsolidated = CommonUtility.isConsolidatedInvoice(
      classification[0]
    )

    if (isConsolidated && [InvoiceType.INVOICE, InvoiceType.CREDITNOTE, InvoiceType.DEBITNOTE, InvoiceType.REFUND].includes(invType as InvoiceType)) {
      const buyer = await this.findByTin(buyerDto.tin)
      if (buyer) {
        return buyer
      }
    }

    if (!isConsolidated) {
      await this.validateContactNumber(
        buyerDto.contactNumber,
        buyerDto.country,
        "buyerDetails",
      );
    }

    // if (buyerDto.tin) {
    //   let isValidTin = CommonUtility.isFromBuyerTinExceptions(buyerDto.tin);
    //   if (!isValidTin) {
    //    // isValidTin = await this.isValidBuyerTin(buyerDto);

    //   }
    //   if (!isValidTin) {
    //     ErrorUtils.throwBadRequestException("buyerDetails.tin", "The buyer tin '" + buyerDto?.tin + "' is invalid");
    //   }
    // }

    if (!isConsolidated) {
      buyerDto.tin = await this.getBuyerTin(
        buyerDto.tin,
        buyerDto.country,
        buyerDto.partyIdentificationType,
      );
    }
    return await this.saveBuyer(buyerDto, isConsolidated, manager);
  }

  async saveBuyer(buyerDto: BuyerDto, isConsolidated: boolean, manager: EntityManager): Promise<BuyerEntity> {
    const setIfConsolidated = (field: string, defaultValue: string = "registrationNo") =>
      isConsolidated && !buyerDto[field] ? defaultValue : buyerDto[field];

    const newBuyerObj: any = manager.create(BuyerEntity, {
      ...new BuyerEntity(),
      TIN: setIfConsolidated("tin", this.consolidatedBuyerTin),
      registrationNo: setIfConsolidated("registrationNo"),
      mykadIdNo: setIfConsolidated("mykadIdNo"),
      passportNumber: setIfConsolidated("passportNumber"),
      sstRegistrationNumber: setIfConsolidated("sstRegistrationNumber"),
      name: setIfConsolidated("name", "General Public"),
      addressLine1: isConsolidated ? "NA" : buyerDto.addressLine1,
      addressLine2: isConsolidated ? "NA" : buyerDto.addressLine2,
      addressLine3: isConsolidated ? "NA" : buyerDto.addressLine3,
      postCode: isConsolidated ? "NA" : buyerDto.postCode,
      city: isConsolidated ? "NA" : buyerDto.city,
      email: setIfConsolidated("email"),
      contactNumber: setIfConsolidated("contactNumber"),
      partyIdentificationType: setIfConsolidated("partyIdentificationType"),
    });

    let country = null;
    if (!isConsolidated) {
      const countryName = buyerDto?.country;
      country = await this.countryService.findByCode(countryName);
    }
    newBuyerObj['country'] = country;

    const stateCode = !isConsolidated ? buyerDto?.state : "NA";
    const state = await this.stateRepository.findOne({ where: { stateCode } });
    newBuyerObj['state'] = state;

    return await manager.save(newBuyerObj);
  }
  async validateContactNumber(contactNumber: string, country: string, partyFieldName: string): Promise<boolean> {
    const countryCode2Alpha = countries.getName(country, "en");

    const alpha2CountryCode = countries.getAlpha2Code(countryCode2Alpha, "en");
    if (!alpha2CountryCode) throw new CustomValidationException(`${partyFieldName}.country`, "Country code not found", HttpStatus.NOT_FOUND);

    const isValid = await this.validatePhoneNumber(contactNumber, alpha2CountryCode);
    if (isValid) return isValid;
    else {
      throw new CustomValidationException(
        `${partyFieldName}.contactNumber`,
        "The Buyer contact number is not aligned with the standard format.",
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  async validatePhoneNumber(phoneNumber: string, countryCode: string) {
    try {

      if (phoneNumber.includes('NA')) return true;
      const parsedNumber = phoneUtil.parse(phoneNumber, countryCode);
      return true;
      // const isValid = phoneUtil.isValidNumberForRegion(parsedNumber, countryCode);
      // return isValid;

    } catch (error) {
      return false;
    }
  }

  // check foreign buyer tin
  async getBuyerTin(buyerTIN: string, country: string, buyerType: PartyIdentificationType) {
    const propertyName = "buyerDetails.tin";
    const foreignBuyerTin = invoiceFields.FOREIGN_TIN;
    const localBuyerTin = invoiceFields.LOCAL_TIN;
    country = country.toUpperCase();
    console.log("Buyer TIN check", country, buyerTIN, foreignBuyerTin)
    if (country === "MALAYSIA") country = "MYS";
    if (country !== "MYS" && country !== "NA") {
      // foreign buyer
      if (!buyerTIN) return foreignBuyerTin;
      else if (buyerTIN !== foreignBuyerTin)
        throw new CustomValidationException(
          propertyName,
          "The buyer`s TIN number is not standard.",
          HttpStatus.BAD_REQUEST,
        );
      return foreignBuyerTin;
    } else {
      // local buyer
      if (buyerType == PartyIdentificationType.MALAY_INDIVIDUAL) {
        // local individual
        if (!buyerTIN) {
          return localBuyerTin;
        } else if (buyerTIN != localBuyerTin) {
          throw new CustomValidationException(
            propertyName,
            "The buyer`s TIN number is not standard.",
            HttpStatus.BAD_REQUEST,
          );
        }
        return localBuyerTin;
      } else if (!buyerTIN) {
        // local non individual
        throw new CustomValidationException(
          propertyName,
          "The buyer`s TIN number is not standard: required",
          HttpStatus.NOT_FOUND,
        );
      }

      return buyerTIN;
    }
  }

  getSingleLineBuyerAddress(buyer: BuyerEntity): string {
    let address = "";

    if (buyer?.addressLine1 === "NA") {
      return "NA";
    }

    address += buyer?.addressLine1;

    if (buyer?.addressLine2 && buyer?.addressLine2 !== "NA") {
      address += ", " + buyer.addressLine2;
    }
    if (buyer?.addressLine3 && buyer?.addressLine3 !== "NA") {
      address += ", " + buyer.addressLine3;
    }
    if (buyer?.city && buyer?.city !== "NA") {
      address += ", " + buyer.city;
    }
    if (buyer?.state && buyer?.state?.stateName !== "NA") {
      address += ", " + buyer.state.stateName;
    }
    if (buyer?.postCode && buyer?.postCode !== "NA") {
      address += ", " + buyer?.postCode;
    }
    if (buyer?.country && buyer?.country?.countryName !== "NA") {
      address += ", " + buyer?.country?.countryName;
    }

    return address;
  }

  getBuyerResponseFromBuyer(buyer: BuyerEntity): PartyResponse {
    if (!buyer) return new PartyResponse();

    return {
      ...new PartyResponse(),
      name: buyer.name,
      email: buyer.email,
      contactNumber: buyer.contactNumber,
      tin: buyer.TIN,
      registrationNo: buyer.registrationNo,
      mykadIdNo: buyer.mykadIdNo,
      passportNumber: buyer.passportNumber,
      sstRegistrationNumber: buyer.sstRegistrationNumber,
      msicCode: buyer.msicCode ? buyer.msicCode.msicCode : "",
      address: this.getSingleLineBuyerAddress(buyer),
      partyIdentificationType: buyer.partyIdentificationType,
      addressLine1: buyer.addressLine1,
      addressLine2: buyer.addressLine2,
      addressLine3: buyer.addressLine3,
      state: buyer?.state?.stateName,
      city: buyer?.city,
      country: buyer?.country?.countryName,
    };
  }

  async getBuyerResponseFromBuyerPayload(payload: any): Promise<PartyResponse> {
    if (!payload) {
      return new PartyResponse();
    }
    
    let country = await this.countryService.getCountryByCodeOrName(payload["country"]);
    let state = await this.stateService.getStateByCodeOrName(payload["state"]);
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
      country: country?.countryName ?? "",
      state: state?.stateName ?? "",
      addressLine1: payload["addressLine1"],
      addressLine2 :payload["addressLine2"],
      addressLine3 :payload["addressLine3"],
      city:  payload["city"],
      address: [
        payload["addressLine1"],
        payload["addressLine2"],
        payload["addressLine3"],
        payload["city"],
        payload["postCode"],
        state?.stateName ?? "",
        country?.countryName ?? "",
      ].join(","),
    };
  }

  async isValidBuyerTin(buyerDto: BuyerDto, departmentTin: string): Promise<boolean> {
    let identificationType = null, identificationValue = null;
    if (buyerDto.partyIdentificationType) {
      identificationType = PartyTypeToIdType[buyerDto.partyIdentificationType].idType;

      switch (buyerDto.partyIdentificationType) {
        case PartyIdentificationType.BUSINESS:
          identificationValue = buyerDto.registrationNo;
          break;
        case PartyIdentificationType.MALAY_INDIVIDUAL:
          identificationValue = buyerDto.mykadIdNo;
          break;
        case PartyIdentificationType.NON_MALAY_INDIVIDUAL:
          identificationValue = buyerDto.passportNumber;
          break;
        case PartyIdentificationType.ARMY:
          identificationValue = buyerDto.armyNumber;
          break;
      }
    }
    if (buyerDto.tin && identificationType && identificationValue) {
      return await this.irbmService.validateTaxPayerTin(buyerDto.tin, identificationType, identificationValue, departmentTin);
    }
    return false;
  }
}
