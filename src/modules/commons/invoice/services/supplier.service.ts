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
import StateEntity from "src/modules/commons/sqeims-core/entities/state.entity";
import { ResourceService } from "src/modules/resource/services/resource.service";
import { CountryService } from "src/modules/commons/sqeims-core/services/country.service";
import UserEntity from "src/modules/users/entities/user.entity";
import { UtilsProvider } from "src/common/providers/utils.provider";
import MSICCodeEntity from "src/modules/commons/sqeims-core/entities/msicCode.entity";
import SupplierEntity from "../entities/supplier.entity";
import { SupplierDto } from "../dto/supplier.dto";
import PartyResponse from "../dto/party.response";
import { SupplierUpdateDto } from "../dto/supplier-update.dto";
import { IrbmService } from "../../irbm/services/irbm.service";
import { PartyIdentificationType, PartyTypeToIdType } from "src/common/constants/party-type";
import { ErrorUtils } from "../../utils/error-utils";
import { CommonUtility } from "../utils/common.utility";
import { InvoiceDetailsDto } from "../dto/invoice-details.dto";
import { TaxTypeService } from "../../sqeims-core/services/tax-type.service";
import { InvoiceType } from "../constants/invoice-type";
import { StateService } from "../../sqeims-core/services/state.service";

const phoneUtil =
  require("google-libphonenumber").PhoneNumberUtil.getInstance();
const shortMetadata = require("google-libphonenumber")
  .PhoneNumberUtil.getInstance()
  .getSupportedRegions();

const countries = require("i18n-iso-countries");

@Injectable()
export class SupplierService {

  constructor(
    @InjectRepository(SupplierEntity)
    private readonly supplierRepository: Repository<SupplierEntity>,
    @InjectRepository(StateEntity)
    private readonly stateRepository: Repository<StateEntity>,
    private readonly resourceService: ResourceService,
    private readonly taxTypeService: TaxTypeService,
    private readonly countryService: CountryService,
    private readonly stateService: StateService,
    private readonly dataSource: DataSource, // private readonly datasource,
    private readonly irbmService: IrbmService,
  ) { }

  async findAll(): Promise<SupplierEntity[]> {
    return this.supplierRepository.find();
  }

  async findOne(uuid: string): Promise<any> {
    return this.supplierRepository.findOne({
      where: { uuid: uuid },
    });
  }

  async findByTin(tin: string): Promise<any> {
    return this.supplierRepository.findOne({
      where: { TIN: tin },
    });
  }

  async create(
    createSupplierDto: SupplierDto,
    res: any,
    user: UserEntity,
    file: Express.Multer.File,
  ): Promise<SupplierEntity | UserEntity> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const supplierSstRegNo = await this.supplierRepository.findOneBy({
        sstRegistrationNumber: createSupplierDto?.registrationNo,
      });

      if (supplierSstRegNo) {
        throw new PreconditionFailedException(
          "Supplier sst registration number already exist!",
        );
      }
      const supplierEmail = await this.supplierRepository.findOneBy({
        email: createSupplierDto?.email,
      });

      if (supplierEmail) {
        throw new PreconditionFailedException("Supplier email already exist!");
      }
      const supplierTIN = await this.supplierRepository.findOneBy({
        TIN: createSupplierDto?.tin,
      });

      if (supplierTIN) {
        throw new PreconditionFailedException("Supplier TIN already exist!");
      }
      const supplierTourTaxRegNo = await this.supplierRepository.findOneBy({
        tourismTaxRegistrationNumber:
          createSupplierDto?.tourismTaxRegistrationNumber,
      });

      if (supplierTourTaxRegNo) {
        throw new PreconditionFailedException(
          "Supplier tourism tax registration number already exist!",
        );
      }
      const supplierContactNo = await this.supplierRepository.findOneBy({
        contactNumber: createSupplierDto?.contactNumber,
      });

      if (supplierContactNo) {
        throw new PreconditionFailedException(
          "Supplier contact number already exist!",
        );
      }

      // check msic code
      const msic = await queryRunner.manager.findOne(MSICCodeEntity, {
        where: { msicCode: createSupplierDto?.msicCode },
      });

      if (!msic) {
        throw new PreconditionFailedException(
          "Supplier MSIC Code not found! It should be 5 digits",
        );
      }

      let mappedResource = null;
      if (file) {
        const startDt = new Date();
        //FILE PROCESS: Move the file from /tmp to /target and SAVE into DB
        const newFileName =
          "SQeIMSP" +
          "-" +
          UtilsProvider.capitalizeAndConcat(createSupplierDto.name);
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

      const newCreateSupplier: any = {
        ...createSupplierDto,
        resource: mappedResource,
        resources: mappedResource,
        msicCode: msic
      };

      const supplierData = queryRunner.manager.create(
        SupplierEntity,
        newCreateSupplier,
      );
      const newCreatedSupplier = await queryRunner.manager.save(supplierData);

      await queryRunner.commitTransaction();

      const individualParty = await this.supplierRepository.findOne({
        where: { id: newCreatedSupplier.id },
      });
      return res.status(HttpStatus.OK).json({
        statusCode: HttpStatus.OK,
        data: individualParty,
        // message: resPonse,
      });
    } catch (error) {
      await queryRunner.rollbackTransaction();
      console.log("=======Error:Failed to create supplier ===========", error);
      throw new BadRequestException(error.response);
    } finally {
      await queryRunner.release();
    }
  }

  // * Find by IDs
  async findByIds(supplierIds: number[]): Promise<any> {
    return this.supplierRepository.findBy({
      id: In(supplierIds),
    });
  }

  // update party
  async update(
    uuid: string,
    body: SupplierUpdateDto,
    user: UserEntity,
    file: Express.Multer.File,
  ): Promise<any> {
    try {
      const supplier = await this.supplierRepository.findOne({
        where: { uuid },
      });
      if (!supplier) {
        throw new NotFoundException("supplier not found");
      }

      if (body?.TIN) {
        const is_supplierTIN_exists = await this.supplierRepository.findOne({
          where: { TIN: body?.TIN, uuid: Not(uuid) },
        });
        if (is_supplierTIN_exists) {
          throw new BadRequestException("another Supplier TIN already exist!");
        }
      }

      if (body?.sstRegistrationNumber) {
        const is_supplierSstRegistrationNumber_exists =
          await this.supplierRepository.findOne({
            where: {
              sstRegistrationNumber: body?.sstRegistrationNumber,
              uuid: Not(uuid),
            },
          });
        if (is_supplierSstRegistrationNumber_exists) {
          throw new BadRequestException(
            "another Supplier Sst Registration Number already exist!",
          );
        }
      }


      const updatedIndividualSupplier = await this.supplierRepository.findOne({
        where: { id: supplier.id },
      });

      return updatedIndividualSupplier;
    } catch (error) {
      console.log(error);
      throw new BadRequestException(error.response);
    }
  }

  async getSupplierFromSupplierDto(
    manager: EntityManager,
    supplierDto: SupplierDto,
    invoiceDetails: InvoiceDetailsDto[],
    classificationCode: string,
    msicCode: MSICCodeEntity,
    departmentTin: string,
    invType: string
  ) {

    // console.log(supplierDto)
    if (classificationCode === "004" && [InvoiceType.SElFBILLEDINVOICE, InvoiceType.SElFBILLEDCREDITNOTE, InvoiceType.SElFBILLEDDEBITNOTE, InvoiceType.SELFBILLEDREFUNDNOTE].includes(invType as InvoiceType)) {
      const supplier = await this.findByTin(supplierDto.tin)
      if (supplier) {
        return supplier
      }
    }

    let isTaxTypeNA: Boolean = false

    await this.validateContactNumber(
      supplierDto.contactNumber,
      supplierDto.country,
      "supplierDetails",
    );

    if (supplierDto.tin) {
      let isValidTin = CommonUtility.isFromSupplierTinExceptions(supplierDto.tin);
      if (!isValidTin) {
        isValidTin = await this.isValidSupplierTin(supplierDto, departmentTin);
      }
      // if (!isValidTin) {
      //   ErrorUtils.throwBadRequestException("supplierDetails.tin", "The supplier tin '" + supplierDto?.tin + "' is invalid");
      // }
    }

    invoiceDetails.map(async item => {
      if (item.taxAmountDetails != null) {
        let taxData = await this.taxTypeService.getTaxTypeEntity((item?.taxAmountDetails[0] as any)?.taxType);
        if (taxData?.taxTypeCode == '06') {
          return isTaxTypeNA = true;
        }
        return isTaxTypeNA = false;
      }
    })


    supplierDto.tin = this.getSupplierTin(
      supplierDto.tin,
      supplierDto.country,
      classificationCode,
    );

    const newSupplierObj: any = manager.create(SupplierEntity, {
      ...new SupplierEntity(),
      TIN: supplierDto.tin,
      registrationNo: supplierDto.registrationNo,
      mykadIdNo: supplierDto.mykadIdNo,
      passportNumber: supplierDto.passportNumber,
      armyNumber: supplierDto.armyNumber,
      sstRegistrationNumber: !isTaxTypeNA ? supplierDto.sstRegistrationNumber : '',
      tourismTaxRegistrationNumber: !isTaxTypeNA ? supplierDto.tourismTaxRegistrationNumber : '',
      name: supplierDto.name,
      addressLine1: supplierDto.addressLine1,
      addressLine2: supplierDto.addressLine2,
      addressLine3: supplierDto.addressLine3,
      postCode: supplierDto.postCode,
      city: supplierDto.city,
      email: supplierDto.email == "NA" ? "NA" : supplierDto.email,
      contactNumber:
        supplierDto.contactNumber == "NA" ? "NA" : supplierDto.contactNumber,
      businessActivityDescription: supplierDto.businessActivityDescription,
      msicCode,
      additionalAccountID: supplierDto.additionalAccountID,
      additionalAccountName: supplierDto.additionalAccountName,
      partyIdentificationType: supplierDto.partyIdentificationType,
    });

    const country = await this.countryService.findByCode(supplierDto.country);
    newSupplierObj['country'] = country;

    const state = await this.stateRepository.findOne({
      where: { stateCode: supplierDto.state }
    });
    newSupplierObj['state'] = state;

    return await manager.save(newSupplierObj);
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
        "The Supplier contact number is not aligned with the standard format.",
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  async validatePhoneNumber(phoneNumber: string, countryCode: string) {
    try {

      if (!phoneNumber || phoneNumber.includes('NA')) return true;
      const parsedNumber = phoneUtil.parse(phoneNumber, countryCode);
      return true;
      // const isValid = phoneUtil.isValidNumberForRegion(parsedNumber, countryCode);
      // return isValid;

    } catch (error) {
      return false;
    }
  }

  // check foreign supplier tin
  getSupplierTin(tin: string, country: string, classificationCode: string) {
    const propertyName = "supplierDetails.tin";

    const foreignClassificationCodes = ["032", "034", "035"];
    country = country?.toUpperCase();
    if (country === "MALAYSIA") country = "MYS";

    if (
      country != "MYS" &&
      foreignClassificationCodes.includes(classificationCode)
    ) {
      // local supplier
      if (!tin)
        throw new CustomValidationException(
          propertyName,
          "The supplier`s TIN number is required.",
          HttpStatus.NOT_FOUND,
        );
      return tin;
    }

    return tin;
  }

  isSSTRegistered(
    sstRegistrationNumber: string,
    toursimTaxRegNumber: string,
  ): boolean {
    return (
      (sstRegistrationNumber !== null &&
        sstRegistrationNumber !== undefined &&
        sstRegistrationNumber !== "") ||
      (toursimTaxRegNumber !== null &&
        toursimTaxRegNumber !== undefined &&
        toursimTaxRegNumber !== "")
    );
  }

  getSingleLineSupplierAddress(supplier: SupplierEntity): string {
    let address = "";

    if (supplier?.addressLine1 === "NA") {
      return "NA";
    }

    address += supplier?.addressLine1;

    if (supplier?.addressLine2 && supplier?.addressLine2 !== "NA") {
      address += ", " + supplier.addressLine2;
    }
    if (supplier?.addressLine3 && supplier?.addressLine3 !== "NA") {
      address += ", " + supplier?.addressLine3;
    }
    if (supplier?.city && supplier?.city !== "NA") {
      address += ", " + supplier.city;
    }
    if (supplier?.state && supplier?.state?.stateName !== "NA") {
      address += ", " + supplier?.state?.stateName;
    }
    if (supplier?.postCode && supplier?.postCode !== "NA") {
      address += ", " + supplier?.postCode;
    }
    if (supplier?.country && supplier?.country?.countryName !== "NA") {
      address += ", " + supplier?.country?.countryName;
    }

    return address;
  }


  getSupplierAddress(addressLine: any = ""): string {
    if (!addressLine || addressLine === "NA" || addressLine === "N/A") {
      return addressLine = "";
    }
    return addressLine;
  }

  getSupplierResponseFromSupplier(supplier: SupplierEntity): PartyResponse {
    if (!supplier) return new PartyResponse();

    return {
      ...new PartyResponse(),
      name: supplier.name,
      email: supplier.email,
      contactNumber: supplier.contactNumber,
      tin: supplier.TIN,
      registrationNo: supplier.registrationNo,
      mykadIdNo: supplier.mykadIdNo,
      passportNumber: supplier.passportNumber,
      sstRegistrationNumber: supplier.sstRegistrationNumber,
      tourismTaxRegistrationNumber: supplier.tourismTaxRegistrationNumber,
      msicCode: supplier.msicCode ? supplier.msicCode.msicCode : "",
      address: this.getSingleLineSupplierAddress(supplier),
      partyIdentificationType: supplier.partyIdentificationType,
      businessActivityDescription: supplier.businessActivityDescription,
      addressLine1: supplier.addressLine1,
      addressLine2: this.getSupplierAddress(supplier?.addressLine2),
      addressLine3: this.getSupplierAddress(supplier?.addressLine3),
      state: supplier?.state?.stateName,
      city: supplier?.city,
      country: supplier?.country?.countryName,
    };
  }

  async getSupplierResponseFromSupplierPayload(payload: any): Promise<PartyResponse> {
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
      addressLine1: payload["addressLine1"],
      addressLine2 :payload["addressLine2"],
      addressLine3 :payload["addressLine3"],
      country: country?.countryName ?? "",
      state: state?.stateName ?? "",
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

  async isValidSupplierTin(supplierDto: SupplierDto, departmentTin: string): Promise<boolean> {
    let identificationType = null, identificationValue = null;
    if (supplierDto.partyIdentificationType) {
      identificationType = PartyTypeToIdType[supplierDto.partyIdentificationType].idType;
      switch (supplierDto.partyIdentificationType) {
        case PartyIdentificationType.BUSINESS:
          identificationValue = supplierDto.registrationNo;
          break;
        case PartyIdentificationType.MALAY_INDIVIDUAL:
          identificationValue = supplierDto.mykadIdNo;
          break;
        case PartyIdentificationType.NON_MALAY_INDIVIDUAL:
          identificationValue = supplierDto.passportNumber;
          break;
        case PartyIdentificationType.ARMY:
          identificationValue = supplierDto.armyNumber;
          break;
      }
    }
    if (identificationType && identificationValue) {
      return await this.irbmService.validateTaxPayerTin(supplierDto.tin, identificationType, identificationValue, departmentTin);
    }
    return false;
  }
}
