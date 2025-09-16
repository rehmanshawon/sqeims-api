import { BadRequestException, Injectable } from "@nestjs/common";
import {
  WorkBook,
  WorkSheet,
  read as readXlsx,
  utils as xlsxUtils,
} from "xlsx";
import {
  columnNamesOfSheets,
  expectedSheetNames,
} from "./sqeims-core.constants";
import { InjectRepository } from "@nestjs/typeorm";
import CountryEntity from "../entities/country.entity";
import { Repository, DataSource } from "typeorm";
import crypto from "crypto";
import CurrencyEntity from "../entities/currency.entity";
import { Country, State, City } from 'country-state-city';
// import HSCodeEntity from "../entities/HSCode.entity";
import InvoiceTypeEntity from "../entities/invoiceType.entity";
import TaxTypeEntity from "../entities/taxType.entity";
import FreqOfBillTypeEntity from "../entities/freqOfBill.entity";
import PaymentMethodEntity from "../entities/paymentMethod.entity";
import ClassificationEntity from "../entities/classification.entity";
import MSICCodeEntity from "../entities/msicCode.entity";
import MsicCategoryEntity from "../entities/msicCategory.entity";
import StateEntity from "../entities/state.entity";
import CityEntity from "../entities/city.entity";
import { TaxTypeRepository } from "../repositories/tax-type.repository.service";
import { ClassificationRepository } from "../repositories/classification.repository.service";
import { InvoiceTypeRepository } from "../repositories/invoice-type.repository.service";
import MeasurementEntity from "../entities/measurement.entity";
import { MeasurementRepository } from "../repositories/measurement.repository.service";

interface IState {
  Code: string;
  State: string;
}
interface ICountry {

  Code: string;
  State: string;
}

@Injectable()
export class SqeimsCoreService {
  constructor(
    private dataSource: DataSource,
    @InjectRepository(CountryEntity)
    private readonly countryRepository: Repository<CountryEntity>,
    @InjectRepository(CurrencyEntity)
    private readonly currencyRepository: Repository<CurrencyEntity>,

    private readonly taxTypeRepository: TaxTypeRepository,
    private readonly classificationRepository: ClassificationRepository,
    private readonly measurementRepository: MeasurementRepository,
    private readonly invoiceTypeRepository: InvoiceTypeRepository

    // @InjectRepository(HSCodeEntity)
    // private readonly hsCodeRepository: Repository<HSCodeEntity>,
  ) { }

  getHeaderColumnNames(worksheet: WorkSheet): string[] {
    const headers = [];
    const range = xlsxUtils.decode_range(worksheet["!ref"]);
    const R = range.s.r; /* start in the first row */

    /* walk every column in the range */
    for (let C = range.s.c; C <= range.e.c; ++C) {
      const cell =
        worksheet[
        xlsxUtils.encode_cell({ c: C, r: R })
        ]; /* find the cell in the first row */
      let hdr = "UNKNOWN " + C; // <-- replace with your desired default
      if (cell && cell.t) {
        hdr = xlsxUtils.format_cell(cell);
      }
      headers.push(hdr);
    }

    return headers;
  }

  matchAllElements(arr1: any[], arr2: any[]): any[] {
    const unmatchedElements: any[] = [];
    for (const element of arr1) {
      if (!arr2.includes(element)) {
        unmatchedElements.push(element);
      }
    }

    return unmatchedElements;
  }

  getMissingColumnNames(workBook: WorkBook): string[] {
    const missingColumns: string[] = [];
    for (const key in columnNamesOfSheets) {
      const colNames = (this.getHeaderColumnNames(workBook.Sheets[key])).map((col) => col.trim());

      const unmatched = this.matchAllElements(
        columnNamesOfSheets[key],
        colNames,
      );

      if (unmatched.length > 0) {
        missingColumns.push(
          `${key} sheet has these columns missing: ${unmatched.join(", ")}`,
        );
      }
    }
    return missingColumns;
  }

  getSheetsWithoutContent(workBook: WorkBook): string[] {
    const missingColumns: string[] = [];
    for (const key in columnNamesOfSheets) {
      const range = xlsxUtils.decode_range(workBook.Sheets[key]["!ref"]);

      if (range.e.r <= 1) {
        missingColumns.push(
          `${key} sheet does not have any content besides the headers`,
        );
      }
    }
    return missingColumns;
  }

  getSheetsWithDuplicateValues(
    worksheet: WorkSheet,
    columnName: string,
  ): string[] {
    const columnValues = [] as string[];

    const range = xlsxUtils.decode_range(worksheet["!ref"]);
    for (let row = range.s.r + 1; row <= range.e.r; row++) {
      const cell = worksheet[xlsxUtils.encode_cell({ c: range.s.c, r: row })];
      const value = cell && cell.t ? xlsxUtils.format_cell(cell) : "";

      columnValues.push(value);
    }

    return columnValues;
  }

  getColumnValues(worksheet: WorkSheet, columnName: string): string[] {
    const columnValues = [] as string[];

    const range = xlsxUtils.decode_range(worksheet["!ref"]);
    for (let row = range.s.r + 1; row <= range.e.r; row++) {
      const cell = worksheet[xlsxUtils.encode_cell({ c: range.s.c, r: row })];
      const value = cell && cell.t ? xlsxUtils.format_cell(cell) : "";

      columnValues.push(value);
    }

    return columnValues;
  }

  checkDuplicates(workBook: WorkBook): string[] {
    const duplicates: string[] = [];

    for (const key in columnNamesOfSheets) {
      // if (key === 'Invoice-Currency-Code') {
      //   const sheet = workBook.Sheets['Invoice-Currency-Code']

      //   const obj = xlsxUtils.sheet_to_json(sheet).map((row: any) => ({ Code: row.Code, Country: row.Country }))
      //   const uniqueVals = obj.reduce((accumulator, el) => {
      //     // Check if the object is not already in the uniqueObjects array
      //     if (!accumulator.some((uniqueObj) => JSON.stringify(el) == JSON.stringify(uniqueObj))) {
      //       accumulator.push(el);
      //     }
      //     return accumulator;
      //   }, []);
      //   if (uniqueVals.length !== obj.length) {
      //     duplicates.push(
      //       `${key} sheet has ${obj.length - uniqueVals.length
      //       } duplicate values in columns: Code and Country Combined`,
      //     );

      //   }

      // }
      const arr = this.getColumnValues(workBook.Sheets[key], "Code").filter((val) => val.length > 0);

      const uniqueArr = [...new Set(arr)];

      if ((arr.length !== uniqueArr.length) && key !== 'Invoice-Currency-Code') {
        duplicates.push(
          `${key} sheet has ${arr.length - uniqueArr.length
          } duplicate values in column: Code`,
        );
      }
    }

    return duplicates;
  }

  async seedCore(spreadsheet: Express.Multer.File): Promise<any> {
    this.cleanPreloadCoreDataFromCache();

    // * Checking basics: file types and extensions
    const acceptedMimeType =
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    const extension = spreadsheet.originalname.split(".").pop();

    if (spreadsheet.mimetype !== acceptedMimeType || extension !== "xlsx") {
      throw new BadRequestException(
        "Invalid spreadsheet type! Only .xlsx files are allowed.",
      );
    }

    // * Checking desired sheet names
    const workBook = readXlsx(spreadsheet.buffer);

    // TODO: MSIC Code sheet will be imported after the discussion
    const paymentMethodWorkSheet = workBook.Sheets["Payment-Method"];
    const supplierClassificationWorkSheet = workBook.Sheets["Classification"];

    // * Check if all the sheets are present
    const missingSheetNames = expectedSheetNames.filter(
      (sheetName) => workBook.Sheets[sheetName] === undefined,
    );

    if (missingSheetNames.length > 0) {
      throw new BadRequestException(
        `Missing Sheets: ${missingSheetNames.join(", ")}`,
      );
    }

    // * Check if all sheets have appropriate column names
    const missingHeaders = this.getMissingColumnNames(workBook);

    if (missingHeaders.length > 0) {
      throw new BadRequestException(missingHeaders.toString());
    }

    // * Check if all sheets have at least TWO rows
    const missingContents = this.getSheetsWithoutContent(workBook);

    if (missingContents.length > 0) {
      throw new BadRequestException(
        `Missing Contents: ${missingContents.join(", ")}`,
      );
    }

    // * Check if necessary columns have duplicate values
    const duplicates = this.checkDuplicates(workBook);

    if (duplicates.length > 0) {
      throw new BadRequestException(
        `Duplicate Contents: ${duplicates.join(", ")}`,
      );
    }

    // * Write To DB
    // * Write to country

    const countries = (
      xlsxUtils.sheet_to_json(workBook.Sheets["Country-of-Origin"]) as any[]
    ).map((country) => ({
      countryCode: country?.Code?.trim(),
      countryName: country?.Country?.trim(),
      uuid: crypto.randomUUID(),
    }));

    const currenciesArr = (
      xlsxUtils.sheet_to_json(workBook.Sheets["Invoice-Currency-Code"]) as any[]
    ).map((currency) => ({
      currencyCode: currency?.Code?.trim(),
      currencyName: currency?.Currency?.trim(),
      uuid: crypto.randomUUID(),
      // country: currency.Country,
    }));

    const invoices = (
      xlsxUtils.sheet_to_json(workBook.Sheets["e-Invoice-Type"], { rawNumbers: false }) as any[]
    ).map((invoice_type) => ({
      invoiceTypeCode: invoice_type?.Code?.trim(),
      uuid: crypto.randomUUID(),
      invoiceTypeExample: invoice_type?.Examples?.trim(),
    }));

    const taxTypes = (
      xlsxUtils.sheet_to_json(workBook.Sheets["Tax-Type"], { rawNumbers: false }) as any[]
    ).map((tax_type) => ({
      taxTypeCode: tax_type?.Code?.trim(),
      uuid: crypto.randomUUID(),
      taxTypeDescription: tax_type?.Description?.trim(),
    }));

    const freqOfBillTypes = (
      xlsxUtils.sheet_to_json(workBook.Sheets["Frequency-of-Billing"], { rawNumbers: false }) as any[]
    ).map((freq_type) => ({
      freqOfBillTypeCode: freq_type.Code.trim(),
      uuid: crypto.randomUUID(),
      freqOfBillTypeDescription: freq_type?.Description?.trim(),
    }));

    const msicCategories = (
      xlsxUtils.sheet_to_json(workBook.Sheets["MSIC-Category"]) as any[]
    ).map((msicCat) => ({
      description: msicCat?.Description?.trim(),
      uuid: crypto.randomUUID(),
      group: msicCat?.Group?.trim(),
      parent: msicCat?.Parent?.trim()
    }));

    const msicCodes = (
      xlsxUtils.sheet_to_json(workBook.Sheets["MSIC-Code"], { rawNumbers: false }) as any[]
    ).map((msicCode) => ({
      code: msicCode.Code,
      description: msicCode?.Description?.trim(),
      uuid: crypto.randomUUID(),
      category: msicCode?.Category?.trim()
    }));

    const paymentMethodTypes = (
      xlsxUtils.sheet_to_json(workBook.Sheets["Payment-Mode"], { rawNumbers: false }) as any[]
    ).map((payment_type) => ({
      paymentMethodCode: payment_type.Code,
      uuid: crypto.randomUUID(),
      paymentMethodDescription: payment_type["Payment Method"]?.trim(),
    }));

    const classificationTypes = (
      xlsxUtils.sheet_to_json(workBook.Sheets["Classification"], { rawNumbers: false }) as any[]
    ).map((classification) => {
      const obj = {
        classificationCode: classification.Code,
        uuid: crypto.randomUUID(),
        classificationDescription: classification?.Description?.trim(),
      }
      if (classification?.ExtraAllowedTexts?.trim() != "") {
        obj['extraAllowedTexts'] = classification.ExtraAllowedTexts?.trim();
      }
      return obj
    });

    const states = xlsxUtils
      .sheet_to_json<IState>(workBook.Sheets["State-Code"])
      .map((state) => ({
        stateCode: state.Code,
        stateName: state.State.trim(),
        // country:
      }));


    // Measurement
    const measurementTypes = (
      xlsxUtils.sheet_to_json(workBook.Sheets["Measurement"], { rawNumbers: false }) as any[]
    ).map((measurement) => {
      const obj = {
        uuid: crypto.randomUUID(),
        measurementCode: measurement.Code,
        measurementName: measurement.Name,
        measurementDescription: measurement?.Description?.trim(),
      }
      return obj
    });


    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    let queryRunnerReleased = false;

    try {
      // * Truncate all tables;
      // await queryRunner.query("SET FOREIGN_KEY_CHECKS = 0;");

      // const tableNames = [
      //   "core_currency",
      //   "core_country",
      //   // "core_hs_code",
      //   "core_invoice_type",
      //   // "core_buyer_type",
      //   "core_tax_type",
      //   "core_msic_code",
      //   "core_freq_of_bill_type",
      //   "core_payment_method",
      //   "core_msic_category"
      //   // "supplier_classification",
      // ];

      // for (const tableName of tableNames) {
      //   const doesTableExist = await queryRunner.query(
      //     `SHOW TABLES LIKE '${tableName}'`,
      //   );
      //   if (doesTableExist.length > 0) {
      //     await queryRunner.query(`TRUNCATE TABLE \`${tableName}\`;`);
      //   }
      // }

      // await queryRunner.query("SET FOREIGN_KEY_CHECKS = 1;");


      const mappedCountries = countries.map((country) => {
        const allCountriesFromNPM: any = Country.getAllCountries().find((cntry) => cntry.name.toLowerCase() == country.countryName.toLowerCase());
        return { ...country, isoCode: allCountriesFromNPM?.isoCode }
      });


      await queryRunner.manager.upsert(
        CountryEntity,
        mappedCountries,
        ['countryCode']
      );

      // * Get Countries
      const allCountries = await queryRunner.manager.find(CountryEntity, {})
      const mappedStates =
        states.map((state) => {
          const allStatesFromNPM: any = State.getAllStates().find((stat) => stat.countryCode == 'MY');
          const country = allCountries.find(
            (ctr) => ctr.countryCode === 'MYS',
          );
          return { ...state, isoCode: state?.stateCode, countryCode: allStatesFromNPM?.countryCode, country: country };
        })
      await queryRunner.manager.upsert(
        StateEntity,
        mappedStates,
        ['stateCode']
      );
      let mappedStatesWithoutMys = []
      const getallCountries = await queryRunner.manager.find(CountryEntity, {})
      const countriesSortedByAlpha = getallCountries.filter(crt => crt.isoCode !== 'MY' || crt.countryCode !== 'MYS')
        .map(crt => { return { isoCode: crt.isoCode, id: crt.id } }).sort();
      const countriesSortedByAlphaWithoutNull = countriesSortedByAlpha.filter(cntry => cntry != null);
      countriesSortedByAlphaWithoutNull.map((cntry) => {
        const allStatesFromNPM: any = State.getAllStates().filter(stat => stat.countryCode == cntry.isoCode)

        for (let i = 0; i < allStatesFromNPM.length; i++) {
          mappedStatesWithoutMys.push({
            stateCode: allStatesFromNPM[i].isoCode ?? '',
            stateName: allStatesFromNPM[i].name?.trim() ?? '',
            isoCode: allStatesFromNPM[i].isoCode ?? '',
            countryCode: allStatesFromNPM[i].countryCode ?? '',
            country: cntry.id,
          })
        }
      });

      await queryRunner.manager.upsert(
        StateEntity,
        mappedStatesWithoutMys,
        ['id']
      );


      // * Get States
      let mappedCities = []
      const getAllStates = await queryRunner.manager.find(StateEntity, {})
      getAllStates.map(state => {
        const allMappedCities = City.getAllCities().filter(city => (city.stateCode == state.isoCode && city.countryCode == state.countryCode))
        for (let i = 0; i < allMappedCities.length; i++) {
          mappedCities.push({
            cityCode: allMappedCities[i].stateCode ?? '',
            cityName: allMappedCities[i].name?.trim() ?? '',
            stateCode: allMappedCities[i].stateCode ?? '',
            countryCode: allMappedCities[i].countryCode ?? '',
            state: state.id
          })
        }
      });

      await queryRunner.manager.upsert(
        CityEntity,
        mappedCities,
        ['id']
      );
      
      
      // const allCountries = await this.countryRepository.find();

      // const mappedCurrencies = currenciesArr.map((curr) => {
      //   const country = allCountries.find(
      //     (ctr) => ctr.countryName === curr.currencyName,
      //   );

      //   return { ...curr, country: { ...country } };
      // });

      const savedCurrencies = await queryRunner.manager.upsert(
        CurrencyEntity,
        currenciesArr,
        ['currencyCode']
      );

      // const savedHsCodes = await queryRunner.manager.insert(
      //   HSCodeEntity,
      //   hsCodes,
      // );
      const saveInvoiceTypes = await queryRunner.manager.upsert(
        InvoiceTypeEntity,
        invoices,
        ['invoiceTypeCode']
      );
      // const saveBuyerTypes = await queryRunner.manager.insert(
      //   BuyerTypeEntity,
      //   buyerTypes,
      // );
      const saveTaxTypes = await queryRunner.manager.upsert(
        TaxTypeEntity,
        taxTypes,
        ['taxTypeCode']
      );
      const saveFreqTypes = await queryRunner.manager.upsert(
        FreqOfBillTypeEntity,
        freqOfBillTypes,
        ['freqOfBillTypeCode']
      );
      const savePaymentTypes = await queryRunner.manager.upsert(
        PaymentMethodEntity,
        paymentMethodTypes,
        ['paymentMethodCode']
      );
      const saveClassificationTypes = await queryRunner.manager.upsert(
        ClassificationEntity,
        classificationTypes,
        ['classificationCode']
      );

      const saveMeasurementTypess = await queryRunner.manager.upsert(
        MeasurementEntity,
        measurementTypes,
        ['measurementCode']
      );



      // * MSIC Category
      const msicCats = await queryRunner.manager.find(MsicCategoryEntity, {})
      // * Table is empty: Insert everything without parent
      const mappedForFirst = msicCategories.map((cat) => ({ ...cat, parent: undefined }))
      const saveMsicCategories = await queryRunner.manager.upsert(
        MsicCategoryEntity,
        mappedForFirst,
        ['description']
      )
      // * Updating the parents
      const parents = [...(new Set(msicCategories.map((category) => {
        if (category.parent) return { description: category.parent }
      })))].filter((parent) => typeof parent !== 'undefined')

      const parentIds = await queryRunner.manager.find(MsicCategoryEntity, { where: parents })

      const toUpdateMsicCat = msicCategories.map((category) => {
        const res = { ...category }
        parentIds.forEach((parent) => {
          if (category.parent === parent.description) {
            res.parent = parent
          }
        })
        return res
      })

      toUpdateMsicCat.forEach(async (payload) => {
        await queryRunner.manager.update(MsicCategoryEntity, { description: payload.description }, payload)
      })

      // * MISC Category End **********************

      // * MISC Codes
      const msicCodeCategories = [...new Set(msicCodes.map((cat) => cat.category))].map((cat) => ({ description: cat }))
      const msicCodeCategoryIds = await queryRunner.manager.find(MsicCategoryEntity, { where: msicCodeCategories })

      const msicCodesFound = await queryRunner.manager.find(MSICCodeEntity, {})


      const createMsicCodePayload = msicCodes.map((code) => {
        const found = msicCodeCategoryIds.filter((codeId) => codeId.description === code.category)
        return { ...code, msicCode: code.code, msicDescription: code.description, category: found[0] }
      })

      const savedMsicCodes = await queryRunner.manager.upsert(MSICCodeEntity, createMsicCodePayload, ['msicCode'])

      // * MISC Codes End *************************

      await queryRunner.commitTransaction();
    } catch (error: any) {
      console.error(error);
      queryRunner.rollbackTransaction();

      queryRunnerReleased = true;

      const errorMsg = error?.response?.message
        ? error?.response?.message
        : error?.sqlMessage
          ? error.sqlMessage
          : "Internal Error";

      throw new BadRequestException(errorMsg, {
        cause: new Error(),
        description: "Bad Request",
      });
    } finally {
      if (!queryRunnerReleased) {
        await queryRunner.release();
      }
    }

    return { success: true };
  }

  private cleanPreloadCoreDataFromCache() {
    this.classificationRepository.clearData();
    this.measurementRepository.clearData();
    this.taxTypeRepository.clearData();
    this.invoiceTypeRepository.clearData();
  }
}
