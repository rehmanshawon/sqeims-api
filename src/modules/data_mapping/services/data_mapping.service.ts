import { BadRequestException, HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import DataMappingEntity from '../entities/data-mapping.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import {
    FilterOperator,
    PaginateQuery,
    Paginated,
    paginate,
} from "nestjs-paginate";
import { DataMappingDto } from '../dto/data-mapping.dto';
import { v4 as uuidv4 } from "uuid";
import { UpdateDataMappingDto } from '../dto/data-mapping-update.dto';
import { COUNTRY_DATA } from '../data/country';
import { ErrorUtils } from 'src/modules/commons/utils/error-utils';

const phoneUtil = require("google-libphonenumber").PhoneNumberUtil.getInstance();
const countries = require("i18n-iso-countries");
@Injectable()
export class DataMappingService {

    constructor(
        @InjectRepository(DataMappingEntity)
        private readonly dataMappingRepository: Repository<DataMappingEntity>,

        private readonly dataSource: DataSource,
    ) { }

    public findAll(query: PaginateQuery): Promise<Paginated<DataMappingEntity>> {
        return paginate(query, this.dataMappingRepository, {
            relations: ["dataMappingType"],
            sortableColumns: ["id", "clientCode", "irbmCode"],
            searchableColumns: ["clientCode", "irbmCode", "dataMappingType.tableName"],
            defaultSortBy: [["id", "DESC"]],
            filterableColumns: {
                'clientCode': [FilterOperator.ILIKE],
                'irbmCode': [FilterOperator.ILIKE],
                'dataMappingType.tableName': [FilterOperator.ILIKE],
            },
        });
    }

    async findOne(id: number): Promise<DataMappingEntity> {
        return await this.getDataMappingInfo(id, true);
    }

    async create(
        createDataMapping: DataMappingDto,
        res: any,
    ): Promise<DataMappingEntity> {
        try {
            const dataMappingObj = await this.dataMappingRepository.save({
                ...createDataMapping,
                uuid: uuidv4(),
                status: true
            });

            return res.status(HttpStatus.OK).json({
                statusCode: HttpStatus.OK,
                data: await this.getDataMappingInfo(dataMappingObj.id, true),
            });

        } catch (error) {
            console.log(
                "=======Error:Failed to create data mapping===========",
                error,
            );
            throw new BadRequestException(error.response);
        }
    }

    async update(id: number, body: UpdateDataMappingDto)
        : Promise<DataMappingEntity> {
        try {
            const dataMappingObj = await this.getDataMappingInfo(id);
            if (!dataMappingObj) {
                throw new NotFoundException("Data Mapping Obj not found!");
            }


            await this.dataMappingRepository.save({
                ...body,
                id,
            });

            return await this.getDataMappingInfo(id, true)

        } catch (error) {
            console.log(
                "=======Error:Failed to update data mapping===========",
                error,
            );
            throw new BadRequestException(error.response);
        }
    }

    async bulkUpload() {

        try {
            return "Turn off for safety";
            // const country = COUNTRY_DATA;
            // const countries: DataMappingEntity[] = []
            // for (let i = 0; i < country.length; i++) {
            //     countries.push(this.dataMappingRepository.create({
            //         clientCode: country[i].Danone_SAP_Code,
            //         irbmCode: country[i].IRBM_Code,
            //         dataMappingType: {
            //             id: 5
            //         },
            //         uuid: uuidv4(),
            //         status: true
            //     }))
            // };
            // return await this.dataSource.manager.save(countries)
            // console.log(countries)
        } catch (error) {
            console.log(
                "=======Error:Failed to create data mapping BULK UPload===========",
                error,
            );
            throw new BadRequestException(error.response);
        }
    }

    public async getDataMappingInfo(id: number, rel: boolean = false): Promise<DataMappingEntity> {
        let relation = [];
        if (rel) {
            relation = ["dataMappingType", "department"];
        }

        const dataMappingObj: DataMappingEntity = await this.dataMappingRepository.findOne({
            where: {
                id: id,
            },
            relations: relation,
        });

        if (dataMappingObj) {
            return dataMappingObj;
        }

        throw new NotFoundException("Data Mapping not found");
    }

    public async findIRBMCode(code: string, tableName: string = null, companyCode:string): Promise<string> {
        try {
            if (code) {
                const trimCode = code.toString().trim();
                let where = `clientCode = "${trimCode}" `;
                if (tableName) {
                    where += ` AND dataMappingType.tableName = "${tableName}"`
                }
                if (companyCode) where += ` AND department.companyCode = "${companyCode}"`

                let dataMappingObj = await this.dataMappingRepository.query(`
                    select
                        dataMapping.clientCode as clientCode,
                        dataMapping.irbmCode as irbmCode,
                        dataMappingType.tableName as tableName
                    from
                        data_mapping as dataMapping
                    left join data_mapping_type as dataMappingType on
                        dataMappingType.id = dataMapping.dataMappingTypeId
                    left join department as department on
                            department.id = dataMapping.departmentId
                    where
                         ${where}
                    limit 1
                    `)

                if (dataMappingObj.length) {

                    return dataMappingObj[0].irbmCode;
                    // return {
                    //     "clientCode": dataMappingObj.clientCode,
                    //     "irbmCode": dataMappingObj.irbmCode,
                    //     "tableName": dataMappingObj?.dataMappingType?.tableName,
                    // };
                } else {
                    return '';
                }
            } else {
                return '';
            }


            // throw new NotFoundException("Data Mapping not found");

        } catch (error) {
            console.log(
                "=======Error:Failed to Find data mapping by client Code ===========",
                error,
            );
            throw new NotFoundException("Client Code Not found");
        }
    }

    async findClientCode(irbmCode: string, tableName: string, companyCode:string) {
        try {
            const qB = this.dataMappingRepository
                .createQueryBuilder("dataMapping")
                .select("dataMapping.clientCode", 'clientCode')
                .addSelect("dataMapping.irbmCode", 'irbmCode')
                .addSelect("dataMappingType.tableName", "tableName")
                .addSelect("department.companyCode", "companyCode")
                .leftJoin("dataMapping.dataMappingType", "dataMappingType")
                .leftJoin("dataMapping.department", "department")
                .andWhere("department.companyCode = :companyCode", { companyCode: companyCode })
                .andWhere("dataMapping.irbmCode = :irbmCode", { irbmCode: irbmCode })

            if (tableName) {
                qB
                    .andWhere("dataMappingType.tableName = :tableName", { tableName: tableName })
            } else {
                qB
                    .andWhere('dataMappingType.tableName IS NULL')
            }
            return await qB.getRawMany();

        } catch (error) {
            console.log(
                "=======Error:Failed to Find data mapping by client Code ===========",
                error,
            );
            throw new NotFoundException("Client Code Not found");
        }
    }

    public async dataMappingObjects(obj) {
        // console.log("Data Mapping  object ",obj);
        try {
            if (obj?.invoiceType) {
                obj.invoiceType = await this.findIRBMCode(obj.invoiceType, 'core_invoice_type', obj.companyCode) || obj.invoiceType;
            }
            if (obj?.invoiceCurrencyCode) {
                obj.invoiceCurrencyCode = await this.findIRBMCode(obj.invoiceCurrencyCode, 'core_currency', obj.companyCode) || obj.invoiceCurrencyCode;
            }

            if (obj?.supplierDetails?.state) {
                obj.supplierDetails.state = await this.findIRBMCode(obj.supplierDetails.state, 'core_state', obj.companyCode) || obj.supplierDetails.state;
            }
            if (obj?.buyerDetails?.state) {
                obj.buyerDetails.state = await this.findIRBMCode(obj.buyerDetails.state, 'core_state', obj.companyCode) || obj.buyerDetails.state;
            }
            if (obj?.shippingDetails?.state) {
                obj.shippingDetails.state = await this.findIRBMCode(obj.shippingDetails.state, 'core_state', obj.companyCode) || obj.shippingDetails.state;
            }

            if (obj?.classification) {
                obj.classification = await this.findIRBMCode(obj.classification, 'core_classification', obj.companyCode) || obj.classification;
            }
            if ('taxType' in obj) {
                obj.taxType = await this.findIRBMCode(obj.taxType, 'core_tax_type', obj.companyCode) || (obj.taxType ? obj.taxType : '06');
            }

            if (obj?.invoiceDetails.length) {
                for (const element of obj.invoiceDetails) {
                    element.taxType = await this.findIRBMCode(element.taxType, 'core_tax_type', obj.companyCode) || (element.taxType ? element.taxType : '06');

                    if (element?.classification) {
                        element.classification = await this.findIRBMCode(element.classification, 'core_classification', obj.companyCode) || element.classification;
                    }

                    if (element?.taxAmountDetails?.length) {
                        for (const taxElement of element.taxAmountDetails) {
                            if ('taxType' in taxElement) {
                                taxElement.taxType = await this.findIRBMCode(taxElement.taxType, 'core_tax_type', obj.companyCode) || (taxElement.taxType ? taxElement.taxType : '06');
                            }
                        }
                    }

                    if (element?.measurement) {
                        element.measurement = await this.findIRBMCode(element.measurement, 'core_measurement', obj.companyCode) || element.measurement;
                    }

                }
            }

            if (obj?.countryCode) {
                obj.countryCode = await this.findIRBMCode(obj.countryCode, 'core_country', obj.companyCode) || obj.countryCode;
            }

            if (obj?.supplierDetails?.country) {
                obj.supplierDetails.country = await this.findIRBMCode(obj.supplierDetails.country, 'core_country', obj.companyCode) || obj.supplierDetails.country;
            }

            if (obj?.buyerDetails?.country) {
                obj.buyerDetails.country = await this.findIRBMCode(obj.buyerDetails.country, 'core_country', obj.companyCode) || obj.buyerDetails.country;
            }

            if (obj?.shippingDetails?.country) {
                obj.shippingDetails.country = await this.findIRBMCode(obj.shippingDetails.country, 'core_country', obj.companyCode) || obj.shippingDetails.country;
            }

            // console.log("obj",obj);

            return obj
        } catch (error) {
            console.log(
                "=======Error:Failed to Find data mapping by client Code ===========\n",
                error,
                "\n==================\n",
            );
            throw new NotFoundException("Find data mapping by client Code Not Working");
        }
    }

    public async dataManipulation(obj) {
        obj.invoiceVersion = obj.invoiceVersion?.toString();
        obj.companyCode = obj.companyCode?.toString();

        if (!("billRefNumber" in obj) || ("billRefNumber" in obj && obj?.billRefNumber?.length === 0)) {
            obj["billRefNumber"] = "";
        }
        const numberFieldinInvoiceDetails = ['unitPrice', 'totalDiscountAmount', 'taxAmount', 'discountAmount', 'feeChargeAmount']
        for await (const iterator of obj.invoiceDetails) {
            for (const [key, value] of Object.entries(iterator)) {
                if (numberFieldinInvoiceDetails.includes(key)) {
                    iterator[key] = value ? Number(Number(value).toFixed(4)) : 0.00;
                }
            }
            if(!("taxAmountDetails" in iterator) || !iterator["taxAmountDetails"].length){
                iterator["taxAmountDetails"] = [];
                iterator["taxAmountDetails"].push({
                    "taxType": iterator.taxType,
                    "amount": iterator.taxAmount || 0,
                    "rate": iterator.taxRate || 0
                });
            }
            if(!("feeChargeDetails" in iterator) || !iterator["feeChargeDetails"].length){
                iterator["feeChargeDetails"] = [];
                iterator["feeChargeDetails"].push({
                    "amount": iterator.feeChargeAmount || 0,
                    "rate": iterator.feeChargeRate || 0
                });
            }
            if(!("totalDiscountDetails" in iterator) || !iterator["totalDiscountDetails"].length){
                iterator["totalDiscountDetails"] = [];
                iterator["totalDiscountDetails"].push({
                    "discountAmount": iterator.discountAmount || 0,
                    "discountRate": iterator.discountRate || 0
                });
            }
            iterator["subTotal"] = "subtotal" in iterator ? iterator["subtotal"] : iterator["subTotal"]
        }


        if (obj?.companyCode) {
            // console.log(obj.companyCode)
            const data = await this.dataSource.query("select * from department where companyCode = '" + obj.companyCode + "'");
            // console.log(data)
            if (data.length) {
                if (obj?.supplierDetails?.name) {
                    // obj.supplierDetails.msicCode = obj.supplierDetails.msicCode || data[0].miscCode
                    obj.supplierDetails.businessActivityDescription = obj.supplierDetails.businessActivityDescription || data[0].bizActivityDes
                }
            }
        }

        // console.log("Obj fromdata mapping",obj);

        if (obj?.supplierDetails?.name) {
            // console.log(obj?.supplierDetails?.name);
            const supplierCountry = await this.findIRBMCode(obj.supplierDetails.country, 'core_country', obj.companyCode) || obj.supplierDetails.country;
            if ((supplierCountry != 'MYS') && (obj?.invoiceType == '11' || obj?.invoiceType == '12')) {
                obj.supplierDetails.msicCode = '00000'
                obj.supplierDetails.tin = 'EI00000000030'
                obj.supplierDetails.partyIdentificationType = "registrationNo"
                obj.supplierDetails.registrationNo = "NA"
                obj.supplierDetails.businessActivityDescription = "Not Applicable"
                obj.supplierDetails.state = "17"
            }
            if (supplierCountry != 'MYS' && obj?.supplierDetails?.contactNumber == "") {
                obj.supplierDetails.contactNumber = "NA";
            }
        }

        obj.supplierDetails.registrationNo = obj?.supplierDetails?.registrationNo?.toString();
        obj.supplierDetails.msicCode = obj?.supplierDetails?.msicCode?.toString();
        obj.supplierDetails.postCode = obj?.supplierDetails?.postCode?.toString();
        obj.supplierDetails.state = obj?.supplierDetails?.state?.toString();


        // if (obj?.invoiceType == "11" && obj?.orginalInvoiceNo != "") {
        //     obj.invoiceType = "12"
        // }


        if (obj?.buyerDetails?.name) {
            // console.log(obj?.buyerDetails?.name);
            const buyerCountry = await this.findIRBMCode(obj.buyerDetails.country, 'core_country', obj.companyCode) || obj.buyerDetails.country;
            if ((buyerCountry != 'MYS') && (obj?.invoiceType == '01' || obj?.invoiceType == '02' || obj?.invoiceType == "03")) {
                obj.buyerDetails.msicCode = '00000'
                obj.buyerDetails.tin = 'EI00000000020'
                obj.buyerDetails.partyIdentificationType = "registrationNo"
                obj.buyerDetails.registrationNo = "NA"
                obj.buyerDetails.businessActivityDescription = "Not Applicable"
                obj.buyerDetails.state = "17"
            }
            if (buyerCountry != 'MYS' && obj?.buyerDetails?.contactNumber == "") {
                obj.buyerDetails.contactNumber = "NA";
            }

        }

        obj.buyerDetails.registrationNo = obj?.buyerDetails?.registrationNo?.toString();
        obj.buyerDetails.msicCode = obj?.buyerDetails?.msicCode?.toString();
        obj.buyerDetails.postCode = obj?.buyerDetails?.postCode?.toString();
        obj.buyerDetails.state = obj?.buyerDetails?.state?.toString();
        
        if (obj?.incoterms == "ZZ" || obj?.incoterms == "FH" || obj?.incoterms == "UN") {
            obj.incoterms = "";
        }

        // ErrorUtils.throwBadRequestException("unknown", "MISC code ERROR");
        // obj.invoiceDetails[0]["taxAmountDetails"] = [];
        // obj.invoiceDetails[0]["taxAmountDetails"].push({
        //     "taxType": "06",
        //     "amount": 0,
        //     "rate": 0,
        //     "reason": "",
        //     "taxScheme": "",
        //     "taxSchemeID": "",
        //     "taxSchemeAgencyID": ""
        // })
        const numberField = ['totalExcludingTax', 'totalIncludingTax', 'subTotal', 'amountExemptedTax', 'taxAmount', 'totalAdditionalDiscountAmount', 'roundingAmount', 'totalPayableAmount', 'totalNetAmount']
        for (const [key, value] of Object.entries(obj)) {
            if (numberField.includes(key)) {
                // console.log(`${key}: ${value}`);
                obj[key] = value ? Number(value).toFixed(4) : 0.00;
            }
        }

        //Adopt Danone Payload 
        obj.originalInvRefNo = "orginalInvoiceNo" in obj ? obj.orginalInvoiceNo : obj.originalInvRefNo;
        if(!obj.originalInvRefNo){
            obj.originalInvRefNo = null;
        }
        return obj;
    }

    public async customChecking(obj) {
        let check = false;
        if (obj?.invoiceDetails.length) {
            for (const element of obj.invoiceDetails) {
                if (element?.classification == 34) {
                    check = true;
                    break;
                }
            }
        }
        if (check) {
            if (!("refNoOfCustomForm_1_9_etc" in obj) || !obj.refNoOfCustomForm_1_9_etc) {
                ErrorUtils.throwBadRequestException("refNoOfCustomForm_1_9_etc", "refNoOfCustomForm_1_9_etc cannot be null or undefine for classification type 34");
            }
            if (!("incoterms" in obj) || !obj.incoterms) {
                ErrorUtils.throwBadRequestException("incoterms", "incoterms cannot be null or undefine for classification type 34");
            }
        }
        return obj;
    }

    async validatePhoneNumber(phoneNumber: string, countryCode: string) {
        try {

            if (phoneNumber.includes('NA')) return true;
            const parsedNumber = phoneUtil.parse(phoneNumber, countryCode);
            const isValid = phoneUtil.isValidNumberForRegion(parsedNumber, countryCode);
            return isValid;

        } catch (error) {
            return false;
        }
    }
}
