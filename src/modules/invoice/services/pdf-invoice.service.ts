import {
  BadRequestException,
  Inject,
  Injectable,
  forwardRef,
} from "@nestjs/common";
import hbs from "handlebars";
import QrCode from "qrcode";
import dayjs from "dayjs";
import { InvoiceService } from "src/modules/commons/invoice/services/invoice.service";
import { BuyerService } from "src/modules/commons/invoice/services/buyer.service";
import { SupplierService } from "src/modules/commons/invoice/services/supplier.service";
import SupplierEntity from "src/modules/commons/invoice/entities/supplier.entity";
import BuyerEntity from "src/modules/commons/invoice/entities/buyer.entity";
import ShippingEntity from "../../commons/invoice/entities/shipping.entity";
import { CommonUtility } from "src/modules/commons/invoice/utils/common.utility";
import { TemplateCodeEnum } from "../../commons/department/entities/enum/template-code.enum";
import * as fs from "fs";
import { invoiceFields } from "../../../common/constants/invoice-default-field";
import { InvoicePayloadService } from "../../commons/invoice/services/invoice-payload.service";
import { UtilsService } from "../../../shared/services/utils.service";
import { join } from "path";
import { DepartmentService } from "../../commons/department/services/department.service";
import DepartmentEntity from "../../commons/department/entities/department.entity";
import { TaxTypeService } from "../../commons/sqeims-core/services/tax-type.service";
import { PDFOptions } from "puppeteer";
import { basicTemplate } from "../../../common/pdf-templates/basic.template";
import { plainTemplate } from "../../../common/pdf-templates/plain.template";
import { classicTemplate } from "../../../common/pdf-templates/classic.template";
import { fileNameByInvoiceTypeAndEInvoiceNo, taxByInvoiceTypeAndEInvoiceNo } from "../../commons/invoice/constants/invoice-type";
type PDF_USAGE_TYPE = "SERVICE" | "GENERATOR";
export interface InvoiceDetail {
  id: number;
  uuid: string;
  status: boolean;
  productTariffCode: string;
  productDescription: string;
  quantity: number;
  measurement: string;
  unitPrice: number;
  discountRate: number;
  discountAmount: number;
  taxType: string;
  taxAmount: string;
  taxRate: string;
  amountExemptedTax: string;
  detailsOfTaxExemtion: string;
  subTotal: string;
  totalAmount: string;
  currency: string;
}

export interface IMarkupPayload {
  uuid: string;
  qrCode: string;
  issuerDigitalSignature: string;
  supplierName: string;
  supplierAddress: string;
  supplierSplittedAddress?: string[];
  buyerSplittedAddress?: string[];
  supplierContact: string;
  supplierEmail: string;
  supplierTIN: string;
  supplierRegistrationNo: string | null;
  supplierMykadIdNo: string | null;
  supplierPassportNumber: string | null;
  supplierSstRegistrationNumber: string;
  supplierWebsite?: string;
  businessActivityDescription: string;
  invoiceVersion: string | null;
  invoiceType: string | null;
  supplierMsicCode: string;
  eInvoiceCode: string;
  invoiceTitle: string;
  eInvoiceVersion: string;
  totalPayableAmount: number | string;
  originalIrbmUIN?: string;
  eInvoiceDate: Date | string;
  eInvoiceTime: string;
  buyerTIN: string;
  buyerName: string;
  businessIdentificationNumber?: string;
  buyerAddress: string;
  buyerEmail: string;
  buyerContactNumber: string;
  buyerUuid: string;
  paymentMode: string;
  totalExcludingTax: number | string;
  totalIncludingTax: number | string;
  totalTaxAmount: string;
  validatedDateTime: Date | string;
  invoiceCurrencyCode: string;
  invoiceDetails: InvoiceDetail[];
  documentCode: string;
  isConsolidatedNormalInvoice: boolean;
  isConsolidatedSelfInvoice: boolean;
  shippingDetailsName?: string;
  buyerSstRegistrationNumber?: string;
  incoterms?: string;
  bankAccountNumber?: string;
  exchangeRate?: number;
  subTotal?: number;
  subTotalUSD?: number;
  totalTaxAmountUSD?: string;
  totalPayableAmountUSD?: string;
  eInvoiceNo?: string,
  shippingDetailsEmail?: string,
  productsDescription?: string,
  logoUrl: string,
  supplier?: SupplierEntity,
  buyer?: BuyerEntity,
  invoiceDefaultFields: typeof invoiceFields,
  extraFields?: any;
  departmentAddress?: string;
  invoiceTypeCode?: any;
  departmentTemplate?: any;
  departmentName?: string;
  departmentEmail?: string;
  departmentPhone?: string;
  companyCode?: string;
}

interface PdfTemplateConfigEntry {
  templatePath: string;
  PDFOptions: PDFOptions; // Optional PDF options for Puppeteer
  buildPdf?: (payload: IMarkupPayload) => Buffer;
}

type PdfTemplateConfig = {
  [key in TemplateCodeEnum]: PdfTemplateConfigEntry;
};
// 1. Company Logo -> either abstract or supplier logo
// 2. Company Name -> supplier name
// 3. Adderss -> supplier address
// 4. Contact No. --> supplier contact
// 5. Email --> supplier email
// 6. Supplier TIN -> supplier
// 7. Supplier Registration Number: supplier reg no. / MyKad No. / Passport No.
// 8. Supplier SST ID: supplier sst reg. no.
// 9. Supplier MSIC Code: invoice table (discussion required)
// 10. Document Code: supplier invoice no.
// 11. Unique Identifier No: IRB Unique no.
// 12. Original Invoice Ref No: IRB Unique no. or N/A
// 13. Invoice Date and Time: party request date



@Injectable()
export class PdfInvoiceService {
  constructor(
    @Inject(forwardRef(() => InvoiceService))
    private readonly invoiceService: InvoiceService,
    private readonly buyerService: BuyerService,
    private readonly supplierService: SupplierService,
    private readonly invoicePayloadService: InvoicePayloadService,
    private readonly utilsService: UtilsService,
    private readonly departmentService: DepartmentService,
    private readonly taxTypeService: TaxTypeService,

  ) {
    // private readonly notification2Service: Notification2Service,
  }
  async generateQRCode(data: string) {
    return await QrCode.toDataURL(data);
  }
  formatNumberWithThousandSeparator(number: number | string): string {
    const numberValue =
      typeof number === "string" ? parseFloat(number) : number;
    const numberString = numberValue.toLocaleString();
    return numberString.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  splitAddressIntoParts(address: string, totalSegments = 5, maxSegmentLength = 45, separator = ',') {
    const segments = [];
    const parts = address.split(separator);
    let maxParts = Math.ceil(parts.length / totalSegments);
    // if((parts[0]+parts[1]).length > maxSegmentLength) maxParts = Math.ceil(parts.length-1 / totalSegments-1);
    let currentSegment = '', partCount = 0;
    const finalSeparator = separator + (separator === ' ' ? '' : ' ');
    for (const part of parts) {
      const trimmedPart = part.trim();
      if (((currentSegment + finalSeparator + trimmedPart).length > maxSegmentLength) || partCount >= maxParts) {
        segments.push(currentSegment.trim());
        currentSegment = trimmedPart;
        partCount = 1;
      } else {
        partCount++;
        currentSegment += (currentSegment ? finalSeparator : '') + trimmedPart;
      }
    }
    if (currentSegment) segments.push(currentSegment.trim());
    while (segments.length < totalSegments) segments.push('');
    return segments.slice(0, totalSegments);
  }
  pdfTemplateConfig: PdfTemplateConfig = {
    [TemplateCodeEnum.PLAIN]: {
      templatePath: 'plain.template.hbs',
      PDFOptions: { format: 'A3', printBackground: true, landscape: true },
      buildPdf: plainTemplate,
    },
    [TemplateCodeEnum.CLASSIC]: {
      templatePath: 'classic.template.hbs',
      PDFOptions: { format: 'A4', printBackground: true },
      buildPdf: classicTemplate,
    },
    [TemplateCodeEnum.BASIC]: {
      templatePath: 'basic.template.hbs',
      PDFOptions: { format: 'A4', printBackground: true },
      buildPdf: basicTemplate,
    },
  }
  getTemplatePath(key: TemplateCodeEnum) {
    const templateFileName = (key in this.pdfTemplateConfig) ? this.pdfTemplateConfig[key]?.templatePath : 'plain.template.hbs';
    return join(__dirname, '../../../common/pdf-templates', templateFileName);
  }
  getPDFOptions(key: TemplateCodeEnum) {
    return (key in this.pdfTemplateConfig) ? this.pdfTemplateConfig[key]?.PDFOptions : {};
  }


  async buildPdfBuffer(uuid: string): Promise<Buffer> {
    const invoice = await this.invoiceService.getDataForPdf(uuid);
    const payload = await this.buildTemplatePayload(invoice);
    const templateCode = invoice?.department?.templateCode
    const buildPdf = (templateCode in this.pdfTemplateConfig) ? this.pdfTemplateConfig[templateCode]?.buildPdf : plainTemplate;
    return buildPdf(payload);
  }
  async generateMarkup(uuid: string, usage: PDF_USAGE_TYPE = "SERVICE") {
    try {
      const invoice = await this.invoiceService.getDataForPdf(uuid);
      const payload = await this.buildTemplatePayload(invoice);
      const templateContent = fs.readFileSync(this.getTemplatePath(invoice?.department?.templateCode), 'utf-8');
      const template = hbs.compile(templateContent);
      return template(payload);
    } catch (err: any) {
      console.error(err);
      throw new BadRequestException(err.response);
    }
  }
  async buildTemplatePayload(invoice: any) {
    const invoiceOriginalPayload = await this.invoicePayloadService.findLast({ eInvoiceNo: invoice.eInvoiceNo });
    const taxTypeDescriptionMap = await this.taxTypeService.getTaxTypeDescriptionMap();
    const totalTaxAmount = Number(invoice.totalIncludingTax) - Number(invoice.totalExcludingTax);
    let supplier: SupplierEntity = invoice.supplier;
    let buyer: BuyerEntity = invoice.buyer;
    let department: DepartmentEntity = invoice?.department;
    let shippingDetails: ShippingEntity = invoice.shippingDetails;
    let businessIdentificationNumber = buyer?.registrationNo ?? buyer?.passportNumber ?? buyer?.mykadIdNo;
    const qrCode = (invoice && invoice?.IrbmUIN && invoice?.IrbmLongID) ? await this.generateQRCode(CommonUtility.generateQrCodeLink(invoice?.IrbmUIN, invoice?.IrbmLongID)) : '';
    let consolidatedClassification = invoice?.invoiceDetail[0]?.classification?.classificationCode;
    let isConsolidatedNormalInvoice = false;
    let isConsolidatedSelfInvoice = false;

    if (consolidatedClassification === '004') {
      let invoiceType = invoice?.invoiceType?.invoiceTypeCode;
      if (['01', '02', '03', '04'].includes(invoiceType)) {
        isConsolidatedNormalInvoice = true;
        isConsolidatedSelfInvoice = false;
      } else {
        isConsolidatedNormalInvoice = false;
        isConsolidatedSelfInvoice = true;
      }
    }

    //* Prepare payload
    const payload: IMarkupPayload = {
      uuid: invoice?.IrbmUIN,
      exchangeRate: invoice?.exchangeRate,
      incoterms: invoice?.incoterms,
      bankAccountNumber: invoice?.bankAccountNumber,
      shippingDetailsName: shippingDetails?.name,
      shippingDetailsEmail: shippingDetails?.email,
      subTotal: invoice?.subTotal,
      subTotalUSD: (invoice.subTotal * invoice.exchangeRate),
      logoUrl: invoice?.department?.logoUrl,
      qrCode,
      supplier,
      buyer,
      companyCode: department?.companyCode,
      departmentAddress: this.departmentService.getSingleLineDepartmentAddress(department),
      departmentName: department?.name,
      departmentEmail: department?.email,
      departmentPhone: department?.phone,
      departmentTemplate: department?.templateCode,
      supplierName: supplier?.name,
      supplierAddress: this.supplierService.getSingleLineSupplierAddress(supplier),
      supplierSplittedAddress: this.splitAddressIntoParts(this.supplierService.getSingleLineSupplierAddress(supplier), 5),
      supplierContact: supplier?.contactNumber,
      supplierEmail: supplier?.email,
      // supplierWebsite: supplier?.website,
      supplierMykadIdNo: supplier?.mykadIdNo,
      supplierPassportNumber: supplier?.passportNumber,
      supplierRegistrationNo: supplier?.registrationNo,
      supplierSstRegistrationNumber: supplier?.sstRegistrationNumber,
      supplierTIN: supplier?.TIN,
      supplierMsicCode: supplier?.msicCode?.msicCode,
      businessActivityDescription: supplier?.businessActivityDescription,
      invoiceVersion: invoice?.invoiceVersion,
      invoiceType: `${invoice?.invoiceType?.invoiceTypeCode} - ${invoice?.invoiceType?.invoiceTypeExample}`,
      invoiceTypeCode: `${invoice?.invoiceType?.invoiceTypeCode}`,
      documentCode: invoice?.partyReqInvoiceId,
      eInvoiceCode: invoice?.eInvoiceNo,
      invoiceTitle: fileNameByInvoiceTypeAndEInvoiceNo(invoice?.eInvoiceNo, invoice?.invoiceType?.invoiceTypeCode),
      eInvoiceVersion: invoice?.invoiceVersion,
      originalIrbmUIN: invoice?.originalIrbmUIN,
      eInvoiceDate: invoice?.eInvoiceDate,
      eInvoiceTime: invoice?.eInvoiceTime,
      validatedDateTime: invoice?.validatedDateTime ? dayjs(invoice?.validatedDateTime).format(
        "DD MMM YYYY, HH:mm:ss",
      ) : "N/A",
      buyerTIN: buyer?.TIN,
      buyerName: buyer?.name,
      businessIdentificationNumber: businessIdentificationNumber,
      buyerAddress: this.buyerService.getSingleLineBuyerAddress(buyer),
      buyerSplittedAddress: this.splitAddressIntoParts(this.buyerService.getSingleLineBuyerAddress(buyer), 3, 45, " "),
      buyerContactNumber: buyer?.contactNumber,
      buyerEmail: buyer?.email,
      buyerUuid: buyer?.uuid,
      buyerSstRegistrationNumber: buyer?.sstRegistrationNumber,
      paymentMode: invoice?.paymentMode?.paymentMethodDescription,
      totalExcludingTax: this.formatNumberWithThousandSeparator(
        invoice?.totalExcludingTax,
      ),
      totalIncludingTax: this.formatNumberWithThousandSeparator(
        invoice?.totalIncludingTax,
      ),
      totalTaxAmount: this.formatNumberWithThousandSeparator(totalTaxAmount),
      totalTaxAmountUSD: this.formatNumberWithThousandSeparator(totalTaxAmount * invoice?.exchangeRate),
      totalPayableAmount: this.formatNumberWithThousandSeparator(invoice?.totalPayableAmount,),
      totalPayableAmountUSD: this.formatNumberWithThousandSeparator(invoice?.totalPayableAmount * invoice?.exchangeRate,),
      issuerDigitalSignature: invoice?.issuerDigitalSignature,
      isConsolidatedNormalInvoice,
      isConsolidatedSelfInvoice,
      productsDescription: invoice?.invoiceDetail.map(d => d.productDescription).join('   '),
      invoiceDetails: invoice?.invoiceDetail.map((detail, i) => {
        // console.log(detail)
        return {
          ...detail,
          no: i + 1,
          unitPrice: this.formatNumberWithThousandSeparator(detail.unitPrice),
          totalAmount: this.formatNumberWithThousandSeparator(
            detail.unitPrice * detail.quantity,
          ),
          discountAmount: (detail?.totalDiscountDetails?.length && detail?.totalDiscountDetails[0]?.discountAmount) ?
            this.formatNumberWithThousandSeparator(detail?.totalDiscountDetails[0].discountAmount) : 0,
          discountRate: (detail?.totalDiscountDetails?.length && detail?.totalDiscountDetails[0]?.discountAmount) ?
            this.formatNumberWithThousandSeparator(detail?.totalDiscountDetails[0]?.discountAmount) : 0,
          taxAmount: this.formatNumberWithThousandSeparator(Number(detail?.taxAmount)),
          subTotal: this.formatNumberWithThousandSeparator(Number(detail?.subTotal)),
          taxRate: (detail?.taxAmountDetails != null && detail?.taxAmountDetails[0] as any).rate,
          // currency: detail.currency.currencyCode,
          taxType: (detail?.taxAmountDetails != null && detail?.taxAmountDetails[0] as any).type,
          taxTypeDescription: taxTypeDescriptionMap[(detail?.taxAmountDetails != null && detail?.taxAmountDetails[0] as any).taxType] ?? "",
          productTariffCode: detail?.classification?.classificationCode,
          classification: detail?.classification?.classificationCode,
        }
      }
      ),
      invoiceCurrencyCode: invoice?.invoiceCurrencyCode?.currencyCode,
      invoiceDefaultFields: invoiceFields,
      extraFields: this.utilsService.isJsonParsable(invoiceOriginalPayload?.originalPayload) ? JSON.parse(invoiceOriginalPayload?.originalPayload)?.extraFields : {}
    };
    return payload;
  }
}
