import { Processor } from "../interfaces/processor.interface";
import { ErrorUtils } from "../../utils/error-utils";
import { DTORegExp } from "src/common/validators/dtoValidator";
import { InvoiceType, isNote } from "../constants/invoice-type";
import { DataSource, EntityManager, In, Repository } from "typeorm";
import dayjs from "dayjs";
import { InvoiceDetailsUtility } from "../utils/invoice-details.utility";
import { AuditTrailService } from "../../audit/services/audit.service";
import { BadRequestException, forwardRef, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { MasterDataService } from "../services/master-data.service";
import { CommonUtility } from "../utils/common.utility";
import { InvoiceDetailsService } from "../services/invoice-details.service";
import { BuyerService } from "../services/buyer.service";
import { SupplierService } from "../services/supplier.service";
import { ShippingService } from "../services/shipping.service";
import { InvoiceService } from "../services/invoice.service";
import { CreateInvoiceDto } from "../dto/invoice.dto";
import { InvoiceUtility } from "../utils/invoice.utility";
import { InvoiceDetailsDto } from "../dto/invoice-details.dto";
import InvoiceDetailsEntity from "../entities/invoice-details.entity";
import { EInvoiceStatus } from "../constants/e-invoice-status";
import { ActivityType } from "../constants/activity-type";
import InvoiceEntity from "../entities/invoice.entity";
import AuditTrailMasterEntity from "../../audit/entities/auditMaster.entity";
import { ValidationStatus } from "../../audit/constants/validation-status";
import { CommTypes } from "../../audit/constants/comm-types";
import { ResType } from "../../audit/constants/res-type";
import { ActionType } from "../../audit/constants/action-type";
import { IrbmService } from "../../irbm/services/irbm.service";
import { InvoiceTransformer } from "../../irbm/services/json.transformer";
import { SettingService } from "../../setting/services/setting.service";
import { CreateInvoiceResponseDto } from "../dto/invoice-create.response";
import { InjectRepository } from "@nestjs/typeorm";
import { CancelDto } from "../dto/cancel.dto";
import FreqOfBillTypeEntity from "../../sqeims-core/entities/freqOfBill.entity";
import { LoggerService } from "../../../../shared/services/logger.service";
import { ExtraFieldsService } from "../services/invoice-extra-fields.service";
import { DataMappingService } from "src/modules/data_mapping/services/data_mapping.service";
import jsonminify = require('jsonminify');
import { LOCK_RESOURCE } from "../constants/lock.constants";

@Injectable()
export class InvoiceProcessor implements Processor {

  constructor(
    private readonly dataSource: DataSource,
    private readonly masterDataService: MasterDataService,
    private readonly dataMappingService: DataMappingService,
    private readonly invoiceDetailsService: InvoiceDetailsService,
    private readonly buyerService: BuyerService,
    private readonly supplierService: SupplierService,
    private readonly shippingService: ShippingService,
    private readonly auditTrailService: AuditTrailService,
    private readonly irbmService: IrbmService,
    private readonly transformerService: InvoiceTransformer,
    @Inject(forwardRef(() => InvoiceService))
    private readonly invoiceService: InvoiceService,
    @InjectRepository(AuditTrailMasterEntity)
    private readonly auditTrailMasterRepository: Repository<AuditTrailMasterEntity>,
    @InjectRepository(InvoiceEntity)
    private readonly invoiceRepository: Repository<InvoiceEntity>,
    private readonly settingService: SettingService,
    private readonly loggerService: LoggerService,
    @InjectRepository(InvoiceDetailsEntity)
    private readonly invoiceDetailsRepository: Repository<InvoiceDetailsEntity>,
    private readonly extraFieldsService: ExtraFieldsService,
  ) { }

  async validate(dto: CreateInvoiceDto): Promise<any> {

    const preBuildData: any = {};

    // Invoice details in request

    if (!dto?.invoiceDetails && dto?.invoiceDetails?.length <= 0) {
      ErrorUtils.throwNotFoundException("invoiceDetails", "Invoice details not found!");
      return    
    }else if(dto?.invoiceDetails && dto?.invoiceDetails?.length >= 1 && dto?.invoiceDetails?.length <= 350){
      const payloadLength = jsonminify(JSON.stringify(dto)).length;
      // 90000 is set as payload length, which is suffutient and less than 300kb when transform to ubl payload for IRBM request
      if(payloadLength > 90000){
        ErrorUtils.throwBadRequestException("invoiceDetails", "Invoice payload max allow 90000 charecters!");
      }
      //350 is set as line items benchmark, Reason : IRBM accepting only 300kb upl payload
    }else if(dto?.invoiceDetails?.length > 350){ 
      ErrorUtils.throwBadRequestException("invoiceDetails", "Invoice details Max allow 350 line items!");
    }

    //Invoice Type

    const invoiceType = await this.masterDataService.getInvoiceTypeByCode(dto?.invoiceType);
    if (invoiceType?.invoiceTypeCode !== dto?.invoiceType) {
      ErrorUtils.throwBadRequestException("invoiceType", "Invoice Type should be valid.");
    }
    preBuildData.invoiceType = invoiceType;

    //Department

    const department = await this.masterDataService.getDepartmentBySource(dto.companyCode);
    if (!department) {
      ErrorUtils.throwNotFoundException("companyCode", "Company Code should be valid.");
    }    
    if (department && !department['status']) {
      ErrorUtils.throwNotFoundException("companyCode", "Company Code should be active");
    }
    preBuildData.department = department;

    //Payment Mode

    let paymentMode;
    //check the payment mode is code with two digit lenght
    if (dto?.paymentMode) {
      dto.paymentMode = CommonUtility.numericStringId(dto?.paymentMode)
      if (dto?.paymentMode?.length === 2 && DTORegExp.ONLY_NUMBER.regex.test(dto?.paymentMode)) {
        paymentMode = await this.masterDataService.getPaymentModeByCode(dto?.paymentMode);
      }
      //check the payment mode is description or not
      else if (DTORegExp.ONLY_LETTERS_WHITESPACE_DASH_FRONTSLASH.regex.test(dto?.paymentMode)) {
        paymentMode = await this.masterDataService.getPaymentModeByDescription(dto?.paymentMode);
      } else {
        ErrorUtils.throwBadRequestException("paymentMode", "The payment mode '" + dto?.paymentMode + "' is not in standard format");
      }
    }
    preBuildData.paymentMode = paymentMode;

    //Currency

    const currency = await this.masterDataService.getCurrencyByCode(dto?.invoiceCurrencyCode);
    if (!currency) {
      ErrorUtils.throwNotFoundException("invoiceCurrencyCode", "The currency code is not aligned with the standard.");
    }
    preBuildData.currency = currency;

    //freq of billing
    preBuildData.freqOfBill = await this.getFrequencyOfBill(dto);


    //msic Code
    const msic = await this.masterDataService.getMsicCodeByCode(dto?.supplierDetails?.msicCode);
    if (!msic) {
      ErrorUtils.throwNotFoundException("msicCode", "The msicCode is not aligned with the standard.");
    }
    preBuildData.msic = msic;


    const classifications = await this.masterDataService.getClassificationEntities(dto.invoiceDetails)

    preBuildData.classification = classifications;

    // invoice detail validations
    const invoiceDetails = await this.invoiceDetailsService.validateAndPrepareEnityFromDto(dto?.invoiceDetails, classifications);

    preBuildData.invoiceDetails = invoiceDetails;

    //Check for Notes
    if (dto?.originalInvRefNo && isNote(dto?.invoiceType)) {
      await this.handleNotes(dto, preBuildData);
    }
    return preBuildData;
  }

  async getFrequencyOfBill(dto: CreateInvoiceDto): Promise<FreqOfBillTypeEntity> {
    let freqOfBill = null;
    if (dto?.freqOfBill) {
      if (dto?.freqOfBill?.length === 2 && DTORegExp.ONLY_NUMBER.regex.test(dto?.freqOfBill)) {
        freqOfBill = await this.masterDataService.getFreqOfBillTypeByCode(dto?.freqOfBill);
      } else {
        freqOfBill = await this.masterDataService.getFreqOfBillTypeByDescription(dto?.freqOfBill)
      }
    }
    return freqOfBill
  }

  async handleNotes(dto: CreateInvoiceDto, preBuildData: any) {
    if (isNote(dto?.invoiceType)) {
      // cn, dn, rn
      // let originalInvoice: any;

      if (dto?.originalInvRefNo === 'NA') {
        preBuildData.originalInvoices = 'NA';
      } else {

        // Process the originalInvRefNo and ensure it's an array
        const originalInvRefNoArray = Array.isArray(dto.originalInvRefNo)
          ? dto.originalInvRefNo
          : [dto.originalInvRefNo];

        // Validate that all provided IDs exist
        preBuildData.originalInvoices = await this.validateInvoicesExist(originalInvRefNoArray);

      }

      // cn dn rn
      const isSupplierSstRegistered = this.supplierService.isSSTRegistered(
        dto.supplierDetails.sstRegistrationNumber,
        dto.supplierDetails.tourismTaxRegistrationNumber,
      );
      preBuildData.isSupplierSstRegistered = isSupplierSstRegistered;
    }
  }

  private async validateInvoicesExist(invoiceRefs: string[]): Promise<InvoiceEntity[]> {

    if (invoiceRefs.length > 20) {
      throw new BadRequestException("The maximum number of invoice references allowed is 20.");
    }
    const invoices = await this.invoiceRepository.find({
      where: { IrbmUIN: In(invoiceRefs) },
    });

    const uniqueInvoices = Array.from(new Map(invoices.map(invoice => [invoice.IrbmUIN, invoice])).values());

    const foundIds = uniqueInvoices.map(invoice => invoice.IrbmUIN.toString());
    const missingIds = invoiceRefs.filter(id => !foundIds.includes(id));

    if (missingIds.length > 0) {
      throw new NotFoundException(`The following IDs were not found: ${missingIds.join(', ')}`);
    }

    return uniqueInvoices;
  }

  async create(dto: CreateInvoiceDto): Promise<CreateInvoiceResponseDto | any> {

    const preBuildData = await this.validate(dto);
    const subTotal = InvoiceUtility.getSubtotal(dto);

    let refundReason: string | null = null;
    if (dto.invoiceType === InvoiceType.REFUND || dto.invoiceType === InvoiceType.SELFBILLEDREFUNDNOTE) {
      refundReason = dto.refundNoteReason || 'Unspecified';
    }

    const invoiceData = {
      ...dto,
      invoiceDate: new Date(),
      eInvoiceDate: CommonUtility.getFormattedOnlyDate(
        dto.eInvoiceDate,
      ),
      eInvoiceTime: dto.eInvoiceTime,
      eInvoiceNoYear: `${dto.eInvoiceNo}-${dayjs(
        dto.eInvoiceDate,
        "YYYY",
      ).year()}-${dto.companyCode}`,
      eInvoiceNo: dto.eInvoiceNo,
      isSelfInvoice: CommonUtility.isSelfInvoiceByClassification(
        preBuildData.classification.classificationCode,
      ),
      eInvoiceStatus: EInvoiceStatus.PASSED,
      paymentMode: preBuildData.paymentMode,
      invoiceType: preBuildData.invoiceType,
      classification: preBuildData.classification,
      invoiceCurrencyCode: preBuildData.currency,
      isSST: preBuildData?.isSupplierSstRegistered,
      subTotal,
      freqOfBilling: preBuildData?.freqOfBill,
      country: preBuildData.country,
      action: ActivityType.ISSUE,
      invoiceDetail: preBuildData.invoiceDetails,
      department: preBuildData.department,
      totalFeeChargeAmount: dto.totalFeeChargeAmount,
      feeChargeDetails: JSON.stringify(dto.feeChargeDetails),
      totalAdditionalDiscountAmount: dto.totalAdditionalDiscountAmount,
      totalAdditionalDiscountDetails: JSON.stringify(dto.totalAdditionalDiscountDetails),
      refNoOfCustomForm_1_9_etc: JSON.stringify(dto.refNoOfCustomForm_1_9_etc),
      freeTradeAgreement: JSON.stringify(dto.freeTradeAgreement),
      refNoOfCustomForm_2: JSON.stringify(dto.refNoOfCustomForm_2),
      refundNoteReason: refundReason,
    };



    if (isNote(dto.invoiceType)) {
      if (preBuildData?.originalInvoices === 'NA') {
        invoiceData['origIrbmUIN'] = "NA";
      } else {
        invoiceData['origIrbmUIN'] = preBuildData?.originalInvoice?.IrbmUIN;
        // invoiceData['originaleInvoiceNo'] = preBuildData?.originalInvoice?.eInvoiceNo;
        // invoiceData['originaleInvoiceNo'] = dto.originalInvRefNo;
        // invoiceData['parentInvoice'] = preBuildData?.originalInvoice;
        invoiceData['action'] = ActivityType.MODIFY;

        // console.log('prebuild data', preBuildData.originalInvoices)

        invoiceData['originalInvoices'] = preBuildData.originalInvoices;
      }

    }


    // if (dto.supplierDetails.state) {
    //   dto.supplierDetails.state = await this.dataMappingService.findIRBMCode(dto.supplierDetails.state, 'core_state') || dto.supplierDetails.state;
    // }

    // if (dto.buyerDetails.state) {
    //   dto.buyerDetails.state = await this.dataMappingService.findIRBMCode(dto.buyerDetails.state, 'core_state') || dto.buyerDetails.state;
    // }

    return await this.dataSource.transaction(async (manager: EntityManager) => {
      const supplier = await this.supplierService.getSupplierFromSupplierDto(
        manager,
        dto.supplierDetails,
        preBuildData.invoiceDetails,
        preBuildData.classification[0].classificationCode,
        preBuildData.msic,
        preBuildData.department.TIN,
        dto.invoiceType
      );

      const buyer = await this.buyerService.getBuyerFromBuyerDto(
        manager,
        dto.buyerDetails,
        preBuildData.classification,
        preBuildData.department.TIN,
        dto.invoiceType
      );

      let shippingDetails = null;
      if (dto.shippingDetails) {
        shippingDetails = await this.shippingService.getShippingDetailsFromShippingDto(
          manager,
          dto.shippingDetails,
          preBuildData.department.TIN
        );
      }

      let extraFields = null;
      if (dto.extraFields) {
        extraFields = await this.extraFieldsService.getkExtraFieldsFromExtraFieldDto(manager, dto.extraFields)
      }

      const newInvoiceObj = { ...invoiceData, supplier, buyer, shippingDetails, extraFields };
      if (!newInvoiceObj?.prepaymentDate || newInvoiceObj.prepaymentDate == '') {
        newInvoiceObj.prepaymentDate = null
      }
      if (!newInvoiceObj?.billingStartDate || newInvoiceObj.billingStartDate == '') {
        newInvoiceObj.billingStartDate = null
      }
      if (!newInvoiceObj?.billingEndDate || newInvoiceObj.billingEndDate == '') {
        newInvoiceObj.billingEndDate = null
      }
      newInvoiceObj.incoterms

      if (!newInvoiceObj?.incoterms || !newInvoiceObj.incoterms) {
        newInvoiceObj.incoterms = null
      }

      // console.log('new invoice object', JSON.stringify(newInvoiceObj) )
      if (dto?.isSaved) return newInvoiceObj;

      if (dto?.prepaymentDate) {
        console.log(dto?.prepaymentDate)
        newInvoiceObj.prepaymentDate =
          CommonUtility.convertToDBDateString(
            dto?.prepaymentDate,
          );
      }

      // Discount in whole invoice
      newInvoiceObj.invoiceDetail = newInvoiceObj.invoiceDetail.map(
        (detail) => {
          const {
            lineTotalExcludingTax,
            lineTotalIncludingTax,
            calculatedTaxAmount,
          } = InvoiceDetailsUtility.getLineAmounts(detail);

          return {
            ...detail,
            lineTotalIncludingTax,
            lineTotalExcludingTax,
            taxAmount: calculatedTaxAmount,
          };
        },
      );
      const existingInvoice = await this.invoiceService.findOneByDto(dto);
      let newCreatedInvoice;
      if (existingInvoice) {
        if ([EInvoiceStatus.INVALID, EInvoiceStatus.REJECTED].includes(existingInvoice.eInvoiceStatus)) {
          await existingInvoice.invoiceDetail.reduce(async (promise, details) => {
            await promise;
            await this.invoiceDetailsRepository.delete(details.id)
          }, Promise.resolve());
          const invoice = manager.create(InvoiceEntity, {
            ...existingInvoice,
            ...newInvoiceObj,
            eInvoiceStatus: EInvoiceStatus.PASSED,
          });
          newCreatedInvoice = await manager.save(invoice);
        } else {
          ErrorUtils.throwBadRequestException("eInvoiceNo", "Invoice is already exist");
        }
      } else {
        const invoice = manager.create(InvoiceEntity, newInvoiceObj);
        newCreatedInvoice = await manager.save(invoice);
      }

      const auditTrailMaster = await this.auditTrailService.saveAuditData(
        manager,
        ValidationStatus.RECEIVED,
        CommTypes.REQ_RES_SUPPLIER_SQEIMS,
        ResType.REQUEST,
        JSON.stringify(dto),
        newCreatedInvoice,
        ActionType.ISSUE,
        null,
        preBuildData.department,
        preBuildData.invoiceType,
        dto.originalInvoiceId
      );

      const createResponse: CreateInvoiceResponseDto = {
        invoice: newCreatedInvoice,
        auditTrailMaster: auditTrailMaster,
        originalInvoice: preBuildData?.originalInvoice
      };

      // setTimeout(async () => {
      //   try {
      //     await this.prepareAndSubmit(newCreatedInvoice.id);
      //   } catch (error) {
      //     console.log('Error from IRBM retry:: ', error);
      //   }
      // }, 500);
      return createResponse;
    });
  }

  async prepareAndSubmit(invoiceId: number) {
    console.log(`[${LOCK_RESOURCE.RETRY}] Submission process for invoiceId :: `, invoiceId);
    const invoice = await this.invoiceRepository.findOne({
      where: { id: invoiceId },
      relations: [
        'invoiceCurrencyCode',
        'freqOfBilling',
        'shippingDetails',
        'paymentMode',
        'invoiceCurrencyCode',
        'invoiceType',
        'invoiceDetail',
        'invoiceDetail.classification',
        'invoiceDetail.originCountry',
        'invoiceDetail.measurement',
        'buyer',
        'department',
        'originalInvoices',
        'buyer.msicCode',
        'buyer.state',
        'buyer.country',
        'supplier',
        'supplier.msicCode',
        'supplier.state',
        'supplier.country',
        'shippingDetails',
        'shippingDetails.msicCode',
        'shippingDetails.state',
        'shippingDetails.country',
      ]
    });
    const auditTrailMaster = await this.auditTrailMasterRepository.findOne({
      where: { invoice: { id: invoice.id } },
      relations: ['invoice', 'lastAuditTrailDetail']
    })
    const originalInvoice = await this.invoiceRepository.findOne({
      where: { IrbmUIN: invoice?.origIrbmUIN },
      relations: [
        'invoiceCurrencyCode',
        'freqOfBilling',
        'shippingDetails',
        'paymentMode',
        'invoiceType',
        'invoiceDetail',
        'buyer',
        'supplier',
        'originalInvoices'
      ]
    });

    // const originalInvoice = await this.invoiceRepository
    // .createQueryBuilder('invoice') // 'invoice' is the alias for the main entity
    // .leftJoinAndSelect('invoice.invoiceCurrencyCode', 'invoiceCurrencyCode')
    // .leftJoinAndSelect('invoice.freqOfBilling', 'freqOfBilling')
    // .leftJoinAndSelect('invoice.shippingDetails', 'shippingDetails')
    // .leftJoinAndSelect('invoice.paymentMode', 'paymentMode')
    // .leftJoinAndSelect('invoice.invoiceType', 'invoiceType')
    // .leftJoinAndSelect('invoice.invoiceDetail', 'invoiceDetail')
    // .leftJoinAndSelect('invoice.buyer', 'buyer')
    // .leftJoinAndSelect('invoice.supplier', 'supplier')
    // .leftJoinAndSelect('invoice.originalInvoices', 'originalInvoices') // Joining the originalInvoices relation
    // .where('invoice.IrbmUIN = :origIrbmUIN', { origIrbmUIN: invoice.origIrbmUIN }) // Applying your filter condition
    // .getOne();

    // To prevent Duplicate submission again check status is still in pass state or not. 
    if (invoice?.id && auditTrailMaster?.id && auditTrailMaster?.lastAuditTrailDetail?.validationStatus == ValidationStatus.PASSED && invoice.eInvoiceStatus == EInvoiceStatus.PASSED) {
      await this.submit({
        invoice,
        originalInvoice,
        auditTrailMaster
      });
    }
  }

  async submit(createResponse: CreateInvoiceResponseDto): Promise<any> {
    const invoice = createResponse.invoice;
    const irbmData = await this.getInvoiceValidatedFromIrbm(invoice, createResponse.auditTrailMaster, ActionType.ISSUE);
    console.info(`[IRBM][SUBMIT]`, irbmData)
    if (!irbmData?.data) return

    //update invoice status at invoice table
    const newIrbmData: Partial<InvoiceEntity> = {
      validatedDateTime: dayjs(irbmData.data.validatedDateTime).toDate(),
      IrbmUIN: irbmData.data.IrbmUID,
      IrbmSubmissionUID: irbmData.data?.IrbmSUID,
      irbmStatus: irbmData.data.eInvoiceStatus,
      eInvoiceStatus: irbmData.data.eInvoiceStatus,
      action: ActivityType.ISSUE,
    };

    if (isNote(invoice?.invoiceType?.invoiceTypeCode)) {
      newIrbmData.origIrbmUIN = createResponse?.originalInvoice?.IrbmUIN;
      newIrbmData.origIrbmStatus = createResponse?.originalInvoice?.irbmStatus;
      newIrbmData.origValidatedDateTime = createResponse?.originalInvoice?.validatedDateTime;
      newIrbmData.origAction = createResponse?.originalInvoice?.action;
      newIrbmData.action = ActivityType.MODIFY;
    }

    // save irbm data in invoice table
    await this.dataSource.transaction(async (manager: EntityManager) => {
      manager.update(
        InvoiceEntity,
        invoice.id,
        newIrbmData,
      );
    })
  }

  public async getInvoiceValidatedFromIrbm(
    invoice: InvoiceEntity,
    auditTrailMaster: AuditTrailMasterEntity,
    actionType: ActionType) {
    if (!invoice || (Array.isArray(invoice) && invoice?.length === 0) || (typeof invoice === 'object' && Object.keys(invoice)?.length === 0)) {
      throw new Error("Invoice data is empty, undefined, or null.");
    }
    // console.log(dayjs(invoice.invoiceDate).format('HH:mm:ss'), 'issue time')
    const payload = await this.transformerService.transformToUblJson([invoice]);
    let responseFromIRBM;
    let irbmuid = "";
    let submissionUid = "";
    let eInvStatus: EInvoiceStatus;
    let irbmStatus = "";
    let qrCodeLink = "";
    let validationStatus: ValidationStatus;
    let success;
    let exception = [];

    await this.auditTrailService.saveAuditData(
      null,
      ValidationStatus.REQUESTED,
      CommTypes.REQ_RES_SQIMS_IRBM,
      ResType.REQUEST,
      JSON.stringify(payload),
      invoice,
      actionType,
      auditTrailMaster,
      invoice.department,
      invoice.invoiceType
    );
    try {
      let onbehalfofTin = invoice?.department?.TIN || "";
      responseFromIRBM = await this.irbmService.sendInvoiceToIrbmAndValidate(payload, onbehalfofTin);
      if (responseFromIRBM?.error) {
        this.loggerService.logError(`e-InvoiceNo: ${payload.Invoice[0].ID[0]._} - ${JSON.stringify(responseFromIRBM)}`, { irbm: true })
      }

      // let dTin = invoice?.department?.TIN || "";
      // responseFromIRBM = await this.irbmService.sendInvoiceToIrbmAndValidate({ ...payload, dTin: dTin });
    } catch (error) {
      console.error(error?.message);
      if (error?.response?.status === 400 && error?.response?.data?.error?.details) {
        exception = error?.response?.data?.error?.details;
        const validationError = [{ "property": "400:BadRequest", "errors": [error?.response?.data?.error?.details[0]?.message] }]
        return await this.handleException(invoice, exception, irbmStatus, error?.response?.data, auditTrailMaster, invoice.department, validationError)
      } else if (error?.status === 400 && error?.validationErrors) {
        exception = error?.validationErrors;
        const validationError = [{ "property": "400:BadRequest", "errors": [error?.validationErrors[0].errors] }]
        return await this.handleException(invoice, exception, irbmStatus, error, auditTrailMaster, invoice.department, validationError)
      } else {
        throw error;
      }
    }
    if (responseFromIRBM?.rejectedDocuments?.length > 0) {

      exception = responseFromIRBM.rejectedDocuments[0]?.error?.details;

      const validationError = [{ "property": "403:IncorrectSubmitter", "errors": [responseFromIRBM.rejectedDocuments[0]?.error?.details[0]?.message] }]
      return await this.handleException(invoice, exception, irbmStatus, responseFromIRBM, auditTrailMaster, invoice.department, validationError)
    } else if (responseFromIRBM?.error) {

      const validationError = [{ "property": "400:BadStructure", "errors": [responseFromIRBM?.error?.details[0]?.message] }]
      return await this.handleException(invoice, exception, irbmStatus, responseFromIRBM, auditTrailMaster, invoice.department, validationError)
    } else if (responseFromIRBM?.acceptedDocuments?.length > 0) {

      // console.log(responseFromIRBM,'acceptedDocuments')

      irbmuid = responseFromIRBM?.acceptedDocuments[0]?.uuid;
      submissionUid = responseFromIRBM?.submissionUid;
      eInvStatus = EInvoiceStatus.SUBMITTED;
      irbmStatus = ValidationStatus.SUBMITTED;
      validationStatus = ValidationStatus.SUBMITTED;
      success = true;

      let irbmData = {
        success,
        eInvoiceStatus: eInvStatus,
        data: {
          validatedDateTime: "",
          IrbmSUID: submissionUid,
          IrbmUID: irbmuid,
          irbmStatus: irbmStatus,
          qrCodeLink: qrCodeLink,
          eInvoiceStatus: eInvStatus,
        },
      };

      await this.auditTrailService.saveAuditData(
        null,
        validationStatus,
        CommTypes.REQ_RES_IRBM_SQIMS,
        ResType.RESPONSE,
        JSON.stringify(responseFromIRBM),
        invoice,
        actionType,
        auditTrailMaster,
        invoice.department,
        invoice.invoiceType
      );

      await this.invoiceRepository.update(invoice?.id, { eInvoiceStatus: EInvoiceStatus.SUBMITTED });

      return irbmData
    }
  }

  async handleException(invoice, exception, irbmStatus, responseFromIRBM, auditTrailMaster, department, validationError) {

    await this.auditTrailService.saveRejectResponseLogInAuditTable(invoice, ValidationStatus.REJECTED, responseFromIRBM, validationError, department, auditTrailMaster)

    await this.invoiceRepository.update(invoice?.id, { eInvoiceStatus: EInvoiceStatus.REJECTED });

    let irbmData = {
      exception,
      data: {
        validatedDateTime: "",
        IrbmSUID: "",
        IrbmUID: "",
        irbmStatus: irbmStatus,
        eInvoiceStatus: EInvoiceStatus.REJECTED,
      },
    };
    return irbmData;
  }

  /*
    private validateQuantity(
      received: InvoiceDetailsDto[],
      original: InvoiceDetailsEntity[],
    ) {
      if (received.length !== original.length) {
        ErrorUtils.throwBadRequestException("invoiceDetails.length", "The Credit Note line items should be equal to original e-invoice.");
      }

      for (let i = 0; i < received.length; i++) {
        const lineItemReceived = { ...received[i] };
        const lineItemOriginal = { ...original[i] };

        if (lineItemReceived.quantity >= lineItemOriginal.quantity) {
          ErrorUtils.throwBadRequestException(`invoiceDetails.${i}.quantity`, "The Credit Note quantity should be less than the same item quantity in the original e-invoice.");
        }
      }
    }

    // private async checkValidCreditAmount(
    //   creditNoteDto: CreateInvoiceDto,
    //   originalInvoice: InvoiceEntity
    // ) {
    //   const childInvoices: InvoiceEntity[] =
    //     await this.invoiceService.findAllByoriginalInvRefNo(
    //       creditNoteDto.originalInvRefNo,
    //     );
    //   if (childInvoices.length == 0) {
    //     // for first credit note
    //     // if (creditNoteDto.totalIncludingTax > originalInvoice.totalIncludingTax)
    //     //   console.log(creditNoteDto.subTotal, "creditNoteDto.subTotal");
    //     // console.log(originalInvoice.subTotal, "originalInvoice.subTotal");
    //     const subTotal = InvoiceUtility.getSubtotal(creditNoteDto)

    //     if (subTotal >= originalInvoice.subTotal)
    //       ErrorUtils.throwBadRequestException("subTotal", "The Credit Note subtotal should be less than the subtotal in the original e-invoice");
    //   }

    }*/

  private async checkModification(validatedDateTime) {
    const currentTime = new Date();
    let validationTime = new Date(validatedDateTime);

    const modificationValidationTime = await this.settingService.get(
      "basicSettingsInvCancelTime",
    );
    console.log(
      currentTime.getHours(),
      validationTime.getHours(),
      Number(modificationValidationTime),
    );
    if (
      currentTime.getHours() - validationTime.getHours() >
      Number(modificationValidationTime)
    ) {
      ErrorUtils.throwBadRequestException("unknown", "This invoice modification request time is over");
    }
  }

  async getInvoiceFromIrbm(invoice: InvoiceEntity) {
    if (invoice.IrbmUIN) {
      const response = await this.irbmService.getDetailsFromIrbm(invoice.IrbmUIN, invoice?.department?.TIN);
      return response.data;
    }
    return { status: 'Invalid' };
  }

  async cancelInvoice(cancelDto: CancelDto, invoice: InvoiceEntity, isE2e = false): Promise<any> {

    let auditTrailMaster: AuditTrailMasterEntity | null;
    let responseFromIRBM: any
    try {
      let payload = {
        status: ValidationStatus.CANCELLED,
        reason: cancelDto.reason,
      }

      if (isE2e) {
        responseFromIRBM = { data: {} }
      } else {
        responseFromIRBM = await this.irbmService.cancelReqToIRBM(payload, invoice.IrbmUIN, invoice.department.TIN);
      }

      if (responseFromIRBM) {
        await this.auditTrailService.saveAuditData(
          null,
          ValidationStatus.CANCELLED,
          CommTypes.REQ_RES_IRBM_SQIMS,
          ResType.RESPONSE,
          JSON.stringify(responseFromIRBM.data),
          invoice,
          ActionType.CANCEL,
          auditTrailMaster,
          invoice.department,
          invoice.invoiceType
        );

        return responseFromIRBM;
      } else {
        console.log(responseFromIRBM, 'error')
      }

      return responseFromIRBM
    } catch (error) {
      console.log(error, 'details')
      console.error('error form IRBM', error.response.data);

    }
  }


}

