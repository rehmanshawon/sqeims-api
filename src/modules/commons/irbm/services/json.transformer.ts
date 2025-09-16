import { BadRequestException, Injectable } from "@nestjs/common";
import { PartyIdentificationType } from "src/common/constants/party-type";
import dayjs from "dayjs";
import InvoiceEntity from "src/modules/commons/invoice/entities/invoice.entity";
import { ChargeDto, TotalAdditionalDiscountDto } from "src/modules/commons/invoice/dto/invoice.dto";
import { LineChargeDto, LineTaxDto, TotalDiscountDto } from "src/modules/commons/invoice/dto/invoice-details.dto";
import InvoiceDetailsEntity from "src/modules/commons/invoice/entities/invoice-details.entity";
import SupplierEntity from "src/modules/commons/invoice/entities/supplier.entity";
import BuyerEntity from "src/modules/commons/invoice/entities/buyer.entity";
import ShippingEntity from "src/modules/commons/invoice/entities/shipping.entity";
import { FreeTradeAgreementDto, RefNoOfCustomForm1To9Dto, RefNoOfCustomForm2Dto } from "../../invoice/dto/invoice-additional.dto";
import { HelperConfigService } from "../../shared/services/helper-config.service";
import * as forge from 'node-forge';
import jsonminify = require('jsonminify');
import { InvoiceType } from "../../invoice/constants/invoice-type";
import { CommonUtility } from "../../invoice/utils/common.utility";

@Injectable()
export class InvoiceTransformer {

  private certificatePem: any;
  private privateKeyPem: any;
  invoiceRepository: any;
  fPrivateKey: any;
  fCertificate: any;

  constructor(
    private readonly helperConfigService: HelperConfigService
  ) {
    this.privateKeyPem = Buffer.from(this.helperConfigService.irbmConfig.privateKey, 'base64').toString('utf-8');
    this.certificatePem = Buffer.from(this.helperConfigService.irbmConfig.certificate, 'base64').toString('utf-8');
  }

  async transformToUblJson(invoices: InvoiceEntity[]): Promise<any> {
    try {
      if (!invoices) {
        return undefined;
      }
      const transformedInvoices = invoices.map(invoice => this.transformInvoice(invoice));
      //Step 1
      const ublJson = {
        "_D": "urn:oasis:names:specification:ubl:schema:xsd:Invoice-2",
        "_A": "urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2",
        "_B": "urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2",
        "Invoice": transformedInvoices
      };

      return this.signUblJsonDocument(ublJson, invoices);
    } catch (error) {
      console.log(error)
      throw new BadRequestException(error.message);
    }

  }

  private transformInvoice(invoice: InvoiceEntity): any {
    const currency = invoice.invoiceCurrencyCode?.currencyCode ?? "";
    const exchangeRate = invoice?.exchangeRate ? parseFloat(invoice?.exchangeRate)  : 1.0000;
    const dateTime = this.getIssuerDateTime(invoice);
    return {
      "ID": this.transformID(invoice),
      "IssueDate": dateTime.date,
      "IssueTime": dateTime.time,
      "InvoiceTypeCode": this.transformInvoiceTypeCode(invoice),
      "DocumentCurrencyCode": this.transformDocumentCurrencyCode(invoice),
      "TaxCurrencyCode": this.transformTaxCurrencyCode(invoice),
      ...(invoice.freqOfBilling && { "InvoicePeriod": this.transformInvoicePeriod(invoice) }),
      "BillingReference": this.transformBillingReference(invoice),
      "AdditionalDocumentReference": this.transformAdditionalDocumentReference(invoice),
      "AccountingSupplierParty": this.transformAccountingSupplierParty(invoice),
      "AccountingCustomerParty": this.transformAccountingCustomerParty(invoice),
      ...(invoice.shippingDetails && { "Delivery": this.transformDelivery(invoice) }),
      "PaymentMeans": this.transformPaymentMeans(invoice),
      ...(invoice.paymentTerms && { "PaymentTerms": this.transformPaymentTerms(invoice) }),
      "PrepaidPayment": this.transformPrepaidPayment(invoice),
      "AllowanceCharge": this.transformAllowanceCharge(invoice),
      "TaxTotal": this.transformTaxTotal(invoice),
      "LegalMonetaryTotal": this.transformLegalMonetaryTotal(invoice),
      "InvoiceLine": this.transformInvoiceLine(invoice),
      "TaxExchangeRate": this.transformTaxExchangeRate(currency, exchangeRate)
    };
  }

  private transformID(invoice: InvoiceEntity): any {
    return [{ "_": invoice.eInvoiceNo }];
  }

  private transformIssueDate(invoice: InvoiceEntity): any {
    const dd = new Date();
    const eInvoiceDate = dayjs(dd.setDate(dd.getDate() - 1)).format('YYYY-MM-DD')
    // const eInvoiceDate = dayjs(invoice.invoiceDate).format('YYYY-MM-DD');
    return [{ "_": eInvoiceDate }];
  }

  private transformIssueTime(invoice: InvoiceEntity): any {
    const eInvoiceTime = dayjs(new Date()).format('HH:mm:ss') + 'Z'
    // const eInvoiceTime = dayjs(invoice.invoiceDate).format('HH:mm:ss')+'Z'
    return [{ "_": eInvoiceTime }];
  }

  private transformInvoiceTypeCode(invoice: InvoiceEntity): any {
    return [{ "_": invoice?.invoiceType?.invoiceTypeCode.toString(), "listVersionID": "1.1" }];
  }

  private transformDocumentCurrencyCode(invoice: InvoiceEntity): any {
    // console.log('invoice.invoiceCurrencyCode.currencyCode', invoice)
    return [{ "_": invoice.invoiceCurrencyCode.currencyCode }];
  }

  private transformTaxCurrencyCode(invoice: InvoiceEntity): any {
    // console.log('invoice.invoiceCurrencyCode.currencyCode', invoice)
    return [{ "_": invoice.invoiceCurrencyCode.currencyCode }];
  }

  private transformInvoicePeriod(invoice: InvoiceEntity): any {
    return [{
      "StartDate": [{ "_": dayjs(invoice.billingStartDate).format("YYYY-MM-DD") }],
      "EndDate": [{ "_": dayjs(invoice.billingEndDate).format("YYYY-MM-DD") }],
      "Description": [{ "_": invoice.freqOfBilling.freqOfBillTypeDescription }]
    }];
  }

  private transformBillingReference(invoice: InvoiceEntity): any {
    try {
      let invoiceBillingReference: any = [];
      let originalInvoices: any = invoice.originalInvoices || [];
      let origIrbmUIN = invoice.origIrbmUIN;

      // Cast string to enum
      const invoiceTypeCode = invoice.invoiceType.invoiceTypeCode as InvoiceType;

      // Define the condition to check invoice types
      const isSpecialInvoiceType = [
        InvoiceType.CREDITNOTE,
        InvoiceType.DEBITNOTE,
        InvoiceType.REFUND,
        InvoiceType.SELFBILLEDREFUNDNOTE,
        InvoiceType.SElFBILLEDCREDITNOTE,
        InvoiceType.SElFBILLEDDEBITNOTE
      ].includes(invoiceTypeCode);

      // Handle special invoice types
      if (isSpecialInvoiceType) {
        // Loop through originalInvoices if available
        if (origIrbmUIN == 'NA') {
          originalInvoices = [{ "eInvoiceNo": "NA", "IrbmUIN": "NA" }];
        }

        let invoiceDocumentReferences = originalInvoices.map((origInvoice) => ({
          "InvoiceDocumentReference": [
            {
              "ID": [
                {
                  "_": origInvoice.eInvoiceNo || undefined,
                },
              ],
              "UUID": [
                {
                  "_": origInvoice.IrbmUIN || undefined,
                },
              ],
            },
          ],
        }));

        // Combine with AdditionalDocumentReference
        invoiceBillingReference = [
          ...invoiceDocumentReferences,
          {
            "AdditionalDocumentReference": [
              { "ID": [{ "_": invoice.billRefNumber ?? '' }] },
            ],
          },
        ];
      } else {
        // Handle other invoice types
        invoiceBillingReference = [
          {
            "AdditionalDocumentReference": [
              { "ID": [{ "_": invoice.billRefNumber ?? '' }] },
            ],
          },
        ];
      }

      return invoiceBillingReference;
    } catch (error) {
      console.error('Error transforming billing reference:', error);
      return undefined;
    }
  }


  private transformAdditionalDocumentReference(invoice: InvoiceEntity): any {
    const result = [];

    try {
      const refNoOfCustomForm_1_9_etc = (invoice.refNoOfCustomForm_1_9_etc ?? {}) as RefNoOfCustomForm1To9Dto;
      result.push({
        "ID": [{ "_": refNoOfCustomForm_1_9_etc?.id ?? "" }],
        "DocumentType": [{ "_": refNoOfCustomForm_1_9_etc?.documentType ?? "" }],
      })
      const freeTradeAgreement = (invoice.freeTradeAgreement ?? {}) as FreeTradeAgreementDto;
      result.push({
        "ID": [{ "_": freeTradeAgreement?.id ?? "" }],
        "DocumentType": [{ "_": freeTradeAgreement?.documentType ?? "" }],
        "DocumentDescription": [{ "_": freeTradeAgreement?.documentDescription ?? "" }]
      })
      const refNoOfCustomForm_2 = (invoice.refNoOfCustomForm_2 ?? {}) as RefNoOfCustomForm2Dto;
      result.push({
        "ID": [{ "_": refNoOfCustomForm_2?.id ?? "" }],
        "DocumentType": [{ "_": refNoOfCustomForm_2?.documentType ?? "" }],
      })
    } catch (error) {
      console.error('Error parsing additionalDocRef JSON:', error);
      return undefined;
    }

    return result;
  }


  private transformAccountingSupplierParty(invoice: InvoiceEntity): any {
    return [{
      "AdditionalAccountID": [
        {
          "_": invoice?.supplier?.additionalAccountID ?? "",
          "schemeAgencyName": invoice?.supplier?.additionalAccountName ?? ""
        }
      ],
      "Party": this.transformSupplierParty(invoice.supplier)
    }];
  }

  private transformAccountingCustomerParty(invoice: any): any {
    return [{
      "Party": this.transformCustomerParty(invoice.buyer)
    }];
  }

  private transformDelivery(invoice: InvoiceEntity): any {
    return [{
      "DeliveryParty": [{
        "PartyLegalEntity": [{ "RegistrationName": [{ "_": invoice.shippingDetails?.name ?? "" }] }],
        "PostalAddress": this.transformPostalAddress(invoice.shippingDetails),
        "PartyIdentification": this.transformPartyIdentificationForSupplier(invoice?.shippingDetails)
      }],
      "Shipment": [{
        "ID": [{ "_": invoice.shippingDetails?.shipmentId ?? "" }],
        "FreightAllowanceCharge": this.transformFreightAllowanceCharge(invoice)
      }]
    }];
  }

  private transformPaymentMeans(invoice: InvoiceEntity): any {
    const transformField = (value: any) => value ?? "";

    return [{
      "PaymentMeansCode": [{ "_": transformField(invoice.paymentMode?.paymentMethodCode?.toString()) }],
      "PayeeFinancialAccount": [{ "ID": [{ "_": transformField(invoice?.bankAccountNumber?.toString()) }] }]
    }];
  }

  private transformPaymentTerms(invoice: InvoiceEntity): any {
    return [{
      "Note": [{ "_": invoice.paymentTerms }]
    }];
  }

  private transformPrepaidPayment(invoice: InvoiceEntity) {
    if (!invoice.prepaymentReferenceNumber || !invoice.prepaymentDate || !invoice.prepaymentTime || !invoice.prepaymentAmount) {
      return undefined;
    }
    return [
      {
        "ID": [
          { "_": invoice.prepaymentReferenceNumber }
        ],
        "PaidAmount": [
          {
            "_": Number(invoice?.prepaymentAmount),
            "currencyID": invoice.invoiceCurrencyCode.currencyCode
          }
        ],
        "PaidDate": [
          { "_": invoice.prepaymentDate }
        ],
        "PaidTime": [
          { "_": invoice.prepaymentTime }
        ]
      }
    ];
  }

  private transformLLAllowanceCharge(item: InvoiceDetailsEntity, currency: string) {

    const totalDiscountInfo: TotalDiscountDto[] = ((item.totalDiscountDetails) ?? []) as TotalDiscountDto[];
    const feeChargeInfo: LineChargeDto[] = ((item.feeChargeDetails) ?? []) as LineChargeDto[];

    const discounts = (totalDiscountInfo || []).filter((discount) => discount?.discountAmount > 0).map((discount) => ({
      "ChargeIndicator": [{ "_": false }],
      "AllowanceChargeReason": [{ "_": discount?.discountReason ?? "" }],
      "MultiplierFactorNumeric": [{ "_": discount?.discountRate ?? 0 }],
      "Amount": [{ "_": discount?.discountAmount ?? 0, "currencyID": currency }]
    }));

    const charges = feeChargeInfo.filter((charge) => charge.amount > 0).map((charge) => ({
      "ChargeIndicator": [{ "_": true }],
      "AllowanceChargeReason": [{ "_": charge?.reason ?? "" }],
      "MultiplierFactorNumeric": [{ "_": charge?.rate ?? 0 }],
      "Amount": [{ "_": charge?.amount ?? 0, "currencyID": currency }]
    }));

    const allowanceCharge = [...discounts, ...charges].filter(item => item?.Amount['_'] > 0);
    return allowanceCharge.length > 0 ? allowanceCharge : undefined;

  }



  private transformAllowanceCharge(invoice: any): any {
    const currency = invoice.invoiceCurrencyCode.currencyCode;
    let totalDiscountInfo: TotalAdditionalDiscountDto[] = [];
    let feeChargeInfo: ChargeDto[] = [];
    if (invoice?.totalAdditionalDiscountDetails) {
      try {
        totalDiscountInfo = (invoice.totalAdditionalDiscountDetails) as TotalAdditionalDiscountDto[];
      } catch (error) {
        console.error('Error parsing totalAdditionalDiscountDetails JSON:', error);
      }
    }
    if (invoice?.feeChargeDetails) {
      try {
        feeChargeInfo = (invoice.feeChargeDetails) as ChargeDto[];
      } catch (error) {
        console.error('Error parsing feeChargeDetails JSON:', error);
      }
    }
    if (totalDiscountInfo.length === 0 && feeChargeInfo.length === 0) {
      return undefined;
    }
    const transformedCharges = feeChargeInfo.map((charge) => ({
      ChargeIndicator: [{ "_": true }],
      AllowanceChargeReason: [{ "_": charge?.reason ?? "" }],
      Amount: [{ "_": Number(charge?.amount ?? 0), "currencyID": currency }]
    }));
    const transformedDiscounts = totalDiscountInfo.map((discount) => ({
      ChargeIndicator: [{ "_": false }],
      AllowanceChargeReason: [{ "_": discount?.additionalDiscountReason ?? "" }],
      Amount: [{ "_": Number(discount?.additionalDiscountAmount ?? 0), "currencyID": currency }]
    }));

    return [...transformedCharges, ...transformedDiscounts];
  }


  private transformTaxTotal(invoice: InvoiceEntity): any {
    const currency = invoice.invoiceCurrencyCode.currencyCode
    return [{
      "TaxAmount": [{ "_": Number(invoice.taxAmount ?? 0), "currencyID": currency }],
      "TaxSubtotal": this.transformILTaxSubtotal(invoice, currency)
    }];
  }

  private transformLLTaxTotal(item: InvoiceDetailsEntity, currency: string): any {
    return [{
      "TaxAmount": [{ "_": Number(item.taxAmount ?? 0), "currencyID": currency }],
      "TaxSubtotal": this.transformLLTaxSubtotal(item, currency)
    }];
  }

  private transformLegalMonetaryTotal(invoice: InvoiceEntity): any {
    const currencyID = invoice.invoiceCurrencyCode?.currencyCode ?? null;
    return [{
      "LineExtensionAmount": [{ "_": Number(invoice.subTotal ?? 0), "currencyID": currencyID }],
      "TaxExclusiveAmount": [{ "_": Number(invoice.totalExcludingTax ?? 0), "currencyID": currencyID }],
      "TaxInclusiveAmount": [{ "_": Number(invoice.totalIncludingTax ?? 0), "currencyID": currencyID }],
      "AllowanceTotalAmount": [{ "_": Number(invoice.totalAdditionalDiscountAmount ?? 0), "currencyID": currencyID }],
      "ChargeTotalAmount": [{ "_": Number(invoice.totalFeeChargeAmount ?? 0), "currencyID": currencyID }],
      "PayableRoundingAmount": [{ "_": Number(invoice.roundingAmount ?? 0), "currencyID": currencyID }],
      "PayableAmount": [{ "_": Number(invoice.totalPayableAmount ?? 0), "currencyID": currencyID }]
    }];
  }

  ///// Line Item 
  private transformInvoiceLine(invoice: InvoiceEntity): any {

    if (!invoice?.invoiceDetail) {
      return undefined;
    }

    const currency = invoice.invoiceCurrencyCode?.currencyCode ?? "";

    return invoice.invoiceDetail.map((lineItem: InvoiceDetailsEntity) => {
      const lineItemId = lineItem.id?.toString() ?? "";
      const quantity = Number(lineItem.quantity ?? 0);
      const unitCode = lineItem?.measurement?.measurementCode ?? "";
      const lineExtensionAmount = Number(invoice?.totalExcludingTax ?? 0);

      return {
        "ID": [{ "_": lineItemId }],
        "InvoicedQuantity": [{ "_": quantity, "unitCode": unitCode }],
        "LineExtensionAmount": [{ "_": lineExtensionAmount, "currencyID": currency }],
        "AllowanceCharge": this.transformLLAllowanceCharge(lineItem, currency),
        "TaxTotal": this.transformLLTaxTotal(lineItem, currency),
        "Item": this.transformItem(lineItem),
        "Price": this.transformPrice(lineItem, currency),
        "ItemPriceExtension": this.transformItemPriceExtension(lineItem, currency),
      };
    });

  }

  private transformSupplierParty(supplier: SupplierEntity): any {
    return [{
      "IndustryClassificationCode": [
        {
          "_": supplier?.msicCode?.msicCode?.toString(),
          "name": supplier?.businessActivityDescription
        }
      ],
      "PartyIdentification": this.transformPartyIdentification(supplier),
      "PostalAddress": [
        {
          "CityName": [
            {
              "_": supplier?.city ?? ""
            }
          ],
          "PostalZone": [
            {
              "_": supplier?.postCode?.toString() ?? ""
            }
          ],
          "CountrySubentityCode": [
            {
              "_": supplier?.state?.stateCode?.toString() ?? ""
            }
          ],
          "AddressLine": [
            {
              "Line": [
                {
                  "_": supplier?.addressLine1 ?? ""
                }
              ]
            },
            {
              "Line": [
                {
                  "_": supplier?.addressLine2 ?? ""
                }
              ]
            },
            {
              "Line": [
                {
                  "_": supplier?.addressLine3 ?? ""
                }
              ]
            }
          ],
          "Country": [
            {
              "IdentificationCode": [
                {
                  "_": supplier?.country?.countryCode ?? "",
                  "listID": "ISO3166-1",
                  "listAgencyID": "6"
                }
              ]
            }
          ]
        }
      ],
      "PartyLegalEntity": [
        {
          "RegistrationName": [
            { "_": supplier?.name ?? "" }
          ]
        }
      ],
      "Contact": [
        {
          "Telephone": [
            {
              "_": supplier?.contactNumber ?? ""
            }
          ],
          "ElectronicMail": [
            {
              "_": supplier?.email ?? ""
            }
          ]
        }
      ]
    }]
  }

  private transformCustomerParty(buyer: BuyerEntity): any {
    return [{
      "PostalAddress": [
        {
          "CityName": [
            {
              "_": buyer?.city ?? ""
            }
          ],
          "PostalZone": [
            {
              "_": buyer?.postCode ?? ""
            }
          ],
          "CountrySubentityCode": [
            {
              "_": buyer?.state?.stateCode ?? ""
            }
          ],
          "AddressLine": [
            {
              "Line": [
                {
                  "_": buyer?.addressLine1 ?? ""
                }
              ]
            },
            {
              "Line": [
                {
                  "_": buyer?.addressLine2 ?? ""
                }
              ]
            },
            {
              "Line": [
                {
                  "_": buyer?.addressLine3 ?? ""
                }
              ]
            }
          ],
          "Country": [
            {
              "IdentificationCode": [
                {
                  "_": buyer?.country?.countryCode ?? "",
                  "listID": "ISO3166-1",
                  "listAgencyID": "6"
                }
              ]
            }
          ]
        }
      ],
      "PartyLegalEntity": [
        {
          "RegistrationName": [
            { "_": buyer?.name }
          ]
        }
      ],
      "PartyIdentification": this.transformPartyIdentification(buyer),
      "Contact": [
        {
          "Telephone": [
            {
              "_": buyer?.contactNumber ?? ""
            }
          ],
          "ElectronicMail": [
            {
              "_": buyer?.email ?? ""
            }
          ]
        }
      ]
    }]
  }

  private transformPostalAddress(address: ShippingEntity): any {
    return [{
      "CityName": [{ "_": address?.city ?? "" }],
      "PostalZone": [{ "_": address?.postCode?.toString() ?? "" }],
      "CountrySubentityCode": [{ "_": address?.state?.stateCode?.toString() ?? "" }],
      "AddressLine": [{ "Line": [{ "_": address?.addressLine1 ?? "" }] }, { "Line": [{ "_": address?.addressLine2 ?? "" }] }, { "Line": [{ "_": address?.addressLine3 ?? "" }] }],
      "Country": [{
        "IdentificationCode": [{ "_": address?.country?.countryCode ?? "", "listID": "ISO3166-1", "listAgencyID": "6" }]
      }]
    }];
  }

  private transformPartyIdentification(partyIdentificationDetails: SupplierEntity | BuyerEntity): any {

    let identificationType: any = {}
    if (partyIdentificationDetails?.partyIdentificationType == PartyIdentificationType.MALAY_INDIVIDUAL) {
      identificationType = {
        "_": partyIdentificationDetails.mykadIdNo?.toString(),
        "schemeID": "NRIC"
      }
    }
    else if (partyIdentificationDetails?.partyIdentificationType == PartyIdentificationType.NON_MALAY_INDIVIDUAL) {
      identificationType = {
        "_": partyIdentificationDetails.passportNumber?.toString(),
        "schemeID": "PASSPORT"
      }
    }
    else if (partyIdentificationDetails?.partyIdentificationType == PartyIdentificationType.ARMY){
      identificationType = {
        "_": partyIdentificationDetails?.armyNumber?.toString(),
        "schemeID": "ARMY"
      }
    } else {
      identificationType = {
        "_": partyIdentificationDetails.registrationNo?.toString(),
        "schemeID": "BRN"
      }
    }
    return [
      {
        "ID": [
          {
            "_": partyIdentificationDetails?.TIN ?? "C24350227030",
            "schemeID": "TIN"
          }
        ]
      },
      {
        "ID": [
          identificationType
        ]
      },
      {
        "ID": [
          {
            "_": "NA",
            "schemeID": "SST"
          }
        ]
      },
      {
        "ID": [
          {
            "_": "NA",
            "schemeID": "TTX"
          }
        ]
      }
    ];

  }

  private transformPartyIdentificationForSupplier(partyIdentificationDetails: ShippingEntity): any {
    let identificationType: any = {}
    if (partyIdentificationDetails?.partyIdentificationType == PartyIdentificationType.BUSINESS) {
      identificationType = {
        "_": partyIdentificationDetails.registrationNo,
        "schemeID": "BRN"
      }
    }
    else if (partyIdentificationDetails?.partyIdentificationType == PartyIdentificationType.MALAY_INDIVIDUAL) {
      identificationType = {
        "_": partyIdentificationDetails.mykadIdNo,
        "schemeID": "NRIC"
      }
    }
    else if (partyIdentificationDetails?.partyIdentificationType == PartyIdentificationType.NON_MALAY_INDIVIDUAL) {
      identificationType = {
        "_": partyIdentificationDetails.passportNumber,
        "schemeID": "PASSPORT"
      }
    }
    else {
      identificationType = {
        "_": partyIdentificationDetails?.armyNumber,
        "schemeID": "ARMY"
      }
    }
    return [
      {
        "ID": [
          {
            "_": partyIdentificationDetails?.TIN ?? "C24350227030",
            "schemeID": "TIN"
          }
        ]
      },
      {
        "ID": [
          identificationType
        ]
      },
    ];

  }

  private transformFreightAllowanceCharge(invoice: InvoiceEntity): any {
    return [{
      "ChargeIndicator": [{ "_": invoice.shippingDetails.shipmentFreightAllowanceChargeIndicator ?? true }],
      "AllowanceChargeReason": [{ "_": invoice.shippingDetails.shipmentAllowanceChargeReason ?? "" }],
      "Amount": [{ "_": Number(invoice.shippingDetails.shipmentAllowanceChargeAmount ?? 0), "currencyID": invoice.invoiceCurrencyCode.currencyCode }]
    }];
  }


  private transformILTaxSubtotal(invoice: InvoiceEntity, currency: string): any {
    return [{
      "TaxableAmount": [{ "_": Number(invoice.totalExcludingTax ?? 0), "currencyID": currency }],
      "TaxAmount": [{ "_": Number(invoice.taxAmount ?? 0), "currencyID": currency }],
      "TaxCategory": [{
        "ID": [{ "_": "E" }],
        "TaxScheme": [{ "ID": [{ "_": "OTH", "schemeID": "UN/ECE 5153", "schemeAgencyID": "6" }] }],
      }]
    }]

  }

  private transformLLTaxSubtotal(item: InvoiceDetailsEntity, currency: string) {
    const taxInfo: LineTaxDto[] = ((item.taxAmountDetails ?? [])) as LineTaxDto[];
    return [{
      "TaxableAmount": [{ "_": Number(item?.lineTotalExcludingTax ?? 0), "currencyID": currency }],
      "TaxAmount": [{ "_": Number(item.taxAmount ?? 0), "currencyID": currency }],
      "TaxCategory": taxInfo && Array.isArray(taxInfo) ? taxInfo.map((info) => {
        const obj: any = {
          "ID": [{ "_": CommonUtility.formatNumberString(info?.taxType) }],
          "Percent": [{ "_": Number(info?.rate ?? 0) }],
          "TaxScheme": [{ "ID": [{ "_": "OTH", "schemeID": "UN/ECE 5153", "schemeAgencyID": "6" }] }],
        };

        if (info?.taxType === "E") {
          obj.TaxExemptionReason = [{ "_": info?.reason ?? "" }];
        }

        return obj;
      }) : undefined
    }];

  }

  private transformItem(item: InvoiceDetailsEntity): any {
    const commodityClassification = [
      { "ItemClassificationCode": [{ "_": item?.classification?.classificationCode?.toString() ?? "", "listID": 'CLASS' }] },
    ];
    if (item.productTariffCode) {
      commodityClassification.push({ "ItemClassificationCode": [{ "_": item.productTariffCode?.toString() ?? "", "listID": 'PTC' }] })
    }
    return [{
      "CommodityClassification": commodityClassification,
      "Description": [{ "_": item.productDescription ?? "" }],
      "OriginCountry": [{ "IdentificationCode": [{ "_": item?.originCountry?.countryCode ?? "" }] }]
    }];
  }

  private transformPrice(lineItem: InvoiceDetailsEntity, currency: string): any {
    return [{
      "PriceAmount": [{ "_": Number(lineItem.unitPrice ?? 0), "currencyID": currency }]
    }];
  }

  private transformItemPriceExtension(lineItem: InvoiceDetailsEntity, currency: string) {
    return [{
      "Amount": [{ "_": Number(lineItem.subTotal ?? 0), "currencyID": currency }]
    }];
  }

  private transformTaxExchangeRate(currency: string, exchangeRate: number) {
    return [{
      "SourceCurrencyCode": [
        {
          "_": currency
        }
      ],
      "TargetCurrencyCode": [
        {
          "_": "MYR"
        }
      ],
      "CalculationRate": [
        {
          "_": exchangeRate
        }
      ]
    }];
  }

  private async signUblJsonDocument(ublJson: any, invoices: any) {

    //as we discuss with @ashraf we need this feature so i comment that one 
    // this.fPrivateKey = invoices[0]?.department?.issuerPrivateKey ? invoices[0]?.department?.issuerPrivateKey : this.helperConfigService.irbmConfig.privateKey;
    // this.fCertificate = invoices[0]?.department?.issuerDigitalSignature ? invoices[0]?.department?.issuerDigitalSignature : this.helperConfigService.irbmConfig.certificate;

    // console.log(" this.privateKeyPem", this.fPrivateKey);
    // console.log(" this.certificatePem ", this.fCertificate);
    // // 
    // // this.certificatePem = Buffer.from(this.helperConfigService.irbmConfig.certificate, 'base64').toString('utf-8');

    // this.privateKeyPem = Buffer.from(this.fPrivateKey, 'base64').toString('utf-8');
    // this.certificatePem = Buffer.from(this.fCertificate, 'base64').toString('utf-8');


    //LOAD THE PRIVATE CERTIFICATE > EXTRACT THE PRIVATE KEY >
    const privateKey = forge.pki.privateKeyFromPem(this.privateKeyPem);
    const certificate = forge.pki.certificateFromPem(this.certificatePem);
    // Extract the issuer name
    const x509IssuerName = this.getIssuerName(certificate.issuer.attributes);

    //Step 2
    //MINIFY THE JSON > CREATE SHA256 HASH > CONVERT HASH TO BASE64
    let jsonString = this.transformDocument(ublJson);
    const documentDigestMd = forge.md.sha256.create();
    documentDigestMd.update(jsonString, 'utf8');
    const documentDigestValue = forge.util.encode64(documentDigestMd.digest().getBytes());

    //Step 3
    //CREATE RSA SIGNATURE FORMATTER > SIGN THE HASH > CONVERT HASH TO BASE64
    const signature = privateKey.sign(documentDigestMd);
    const signatureBase64 = forge.util.encode64(signature);

    //Step 4
    //COMPUTE THE HASH OF THE CERTIFICATE > CONVERT THE HASH TO BASE64
    const derBytes = forge.asn1.toDer(forge.pki.certificateToAsn1(certificate)).getBytes();
    const sha256 = forge.md.sha256.create();
    sha256.update(derBytes, 'raw');
    const certDigestValue = forge.util.encode64(sha256.digest().getBytes());

    //Step 5
    //RETRIEVE AND CONVERT THE SERIAL NUMBER
    const serialNumberHex = certificate.serialNumber;
    const serialNumberDecimal = BigInt(`0x${serialNumberHex}`).toString();

    //Step 6
    //EXTRACT THE RAW DATA from CERTIFICATE  > CONVERT IT TO A BASE64
    const base64509Certificate = forge.util.encode64(derBytes);

    //Step 7
    //OBTAIN QUALIFYINGPROPERTIES STRING > MINIFY THE STRING > COMPUTE THE HASH OF THE SIGNED PROPERTIES > CONVERT IT TO A BASE64
    const qualifyingProperties = {
      "QualifyingProperties": [
        {
          "Target": "signature",
          "SignedProperties": this.buildSignedProperties(certDigestValue, serialNumberDecimal, x509IssuerName, ).SignedProperties
        }
      ]
    };

    const qualifyingPropertiesDigestValue = this.obtainQualifyingPropertiesDigestValue(qualifyingProperties);

    const signatureElement = {
      "Signature": [
        {
          "Id": "signature",
          "Object": [
            {
              "QualifyingProperties": qualifyingProperties.QualifyingProperties
            }
          ],
          "KeyInfo": [
            {
              "X509Data": [
                {
                  "X509Certificate": [
                    {
                      "_": base64509Certificate
                    }
                  ],
                  "X509SubjectName": [
                    {
                      "_": x509IssuerName
                    }
                  ],
                  "X509IssuerSerial": [
                    {
                      "X509IssuerName": [
                        {
                          "_": x509IssuerName
                        }
                      ],
                      "X509SerialNumber": [
                        {
                          "_": serialNumberDecimal
                        }
                      ]
                    }
                  ]
                }
              ]
            }
          ],
          "SignatureValue": [
            {
              "_": signatureBase64
            }
          ],
          "SignedInfo": [
            {
              "CanonicalizationMethod": [
                {
                  "Algorithm": "https://www.w3.org/TR/xml-c14n11/#"
                }
              ],
              "SignatureMethod": [
                {
                  "_": "",
                  "Algorithm": "http://www.w3.org/2001/04/xmldsig-more#rsa-sha256"
                }
              ],
              "Reference": [
                {
                  "Type": "http://uri.etsi.org/01903/v1.3.2#SignedProperties",
                  "URI": "#id-xades-signed-props",
                  "DigestMethod": [
                    {
                      "_": "",
                      "Algorithm": "http://www.w3.org/2001/04/xmlenc#sha256"
                    }
                  ],
                  "DigestValue": [
                    {
                      "_": qualifyingPropertiesDigestValue
                    }
                  ]
                },
                {
                  "Type": "",
                  "URI": "",
                  "DigestMethod": [
                    {
                      "_": "",
                      "Algorithm": "http://www.w3.org/2001/04/xmlenc#sha256"
                    }
                  ],
                  "DigestValue": [
                    {
                      "_": documentDigestValue
                    }
                  ]
                }
              ]
            }
          ]
        }
      ]
    };

    const ublExtensions = this.buildUblExtensions(signatureElement);
    const signatureTag = this.buildSignature();

    // Attach UBLExtensions to the Invoice
    ublJson.Invoice[0].UBLExtensions = ublExtensions.UBLExtensions;

    // Attach Signature to the Invoice
    ublJson.Invoice[0].Signature = signatureTag.Signature;

    return ublJson;
  }

  private transformDocument(jsonObj) {
    // Minify the JSON object
    const jsonString = JSON.stringify(jsonObj);
    const minifiedJsonString = jsonminify(jsonString);
    return minifiedJsonString;
  }

  private obtainQualifyingPropertiesDigestValue(qualifyingProperties: any) {
    const signedPropertiesString = this.transformDocument(qualifyingProperties.QualifyingProperties[0]);
    // Generate the digest value for the XAdES Signed Properties
    const xadesDigestMd = forge.md.sha256.create();
    xadesDigestMd.update(signedPropertiesString, 'utf8');
    const xadesDigestValue = forge.util.encode64(xadesDigestMd.digest().getBytes());
    return xadesDigestValue;
  }

  private buildUblExtensions(signatureElement: any) {
    const ublExtensions = {
      "UBLExtensions": [
        {
          "UBLExtension": [
            {
              "ExtensionURI": [
                {
                  "_": "urn:oasis:names:specification:ubl:dsig:enveloped:xades"
                }
              ],
              "ExtensionContent": [
                {
                  "UBLDocumentSignatures": [
                    {
                      "SignatureInformation": [
                        {
                          "ID": [
                            {
                              "_": "urn:oasis:names:specification:ubl:signature:1"
                            }
                          ],
                          "ReferencedSignatureID": [
                            {
                              "_": "urn:oasis:names:specification:ubl:signature:Invoice"
                            }
                          ],
                          "Signature": signatureElement.Signature
                        }
                      ]
                    }
                  ]
                }
              ]
            }
          ]
        }
      ]
    };
    return ublExtensions;
  }

  private buildSignature() {
    return {
      "Signature": [
        {
          "ID": [
            {
              "_": "urn:oasis:names:specification:ubl:signature:Invoice"
            }
          ],
          "SignatureMethod": [
            {
              "_": "urn:oasis:names:specification:ubl:dsig:enveloped:xades"
            }
          ]
        }
      ]
    }
  }

  private buildSignedProperties(certDigestValue: string, serialNumberDecimal: any, x509IssuerName: string) {
    // dayjs(dd.setDate(dd.getDate() - 1)).format('YYYY-MM-DD')
    // new Date().toISOString().replace(/\.\d{3}Z$/, 'Z')
    // const dd =new Date();
    // const date = dayjs(dd.setDate(dd.getDate() - 1)).format('YYYY-MM-DD');
    // const time = dayjs(new Date()).format('HH:mm:ss') + 'Z';
    // const dateTime=date+'T'+time;
    return {
      "SignedProperties": [
        {
          "Id": "id-xades-signed-props",
          "SignedSignatureProperties": [
            {
              "SigningTime": [
                {
                  "_": new Date().toISOString().replace(/\.\d{3}Z$/, 'Z')
                }
              ],
              "SigningCertificate": [
                {
                  "Cert": [
                    {
                      "CertDigest": [
                        {
                          "DigestMethod": [
                            {
                              "_": "",
                              "Algorithm": "http://www.w3.org/2001/04/xmlenc#sha256"
                            }
                          ],
                          "DigestValue": [
                            {
                              "_": certDigestValue
                            }
                          ]
                        }
                      ],
                      "IssuerSerial": [
                        {
                          "X509IssuerName": [
                            {
                              "_": x509IssuerName
                            }
                          ],
                          "X509SerialNumber": [
                            {
                              "_": serialNumberDecimal
                            }
                          ]
                        }
                      ]
                    }
                  ]
                }
              ]
            }
          ]
        }
      ]
    };
  }

  private getIssuerName(attributes: any) {
    const attributeOrder = ['CN', 'OU', 'O', 'L', 'ST', 'C'];

    const orderedAttributes = attributeOrder.map(shortName => {
      const attr = attributes.find(a => a.shortName === shortName);
      return attr ? `${shortName}=${attr.value}` : null;
    }).filter(attr => attr !== null);

    return orderedAttributes.join(', ');
  }

  private getIssuerDateTime(invoice: InvoiceEntity) {
    const currentTime = new Date(); // Current GMT time
    const createdAt = new Date(invoice.createdAt);
    
    // Default result: 1 day before the invoice creation date
    let result = {
      date: dayjs.utc(createdAt).subtract(1, 'day').format('YYYY-MM-DD'),
      time: dayjs.utc(createdAt).format('HH:mm:ss') + 'Z'
    };
  
    // Parse and combine eInvoiceDate and eInvoiceTime into a Date object
    const eInvoiceDateTime = new Date(`${invoice.eInvoiceDate}T${invoice.eInvoiceTime}`);
    const invoiceDate = new Date(invoice.invoiceDate);

    // Check conditions for eInvoiceDateTime
    if (
      CommonUtility.isWithinLast72Hours(eInvoiceDateTime) &&
      eInvoiceDateTime.getTime() < currentTime.getTime()
    ) {
      result = {
        date: dayjs(eInvoiceDateTime).format('YYYY-MM-DD'),
        time: dayjs(eInvoiceDateTime).format('HH:mm:ss') + 'Z'
      };
    } 
    // Check conditions for invoiceDate
    else if (
      CommonUtility.isWithinLast72Hours(invoiceDate) &&
      invoiceDate.getTime() < currentTime.getTime()
    ) {
      result = {
        date: dayjs.utc(invoiceDate).format('YYYY-MM-DD'),
        time: dayjs.utc(invoiceDate).format('HH:mm:ss') + 'Z'
      };
    }
  
    // Return final computed values
    return {
      date: [{ "_": result.date }],
      time: [{ "_": result.time }],
      dateTime: `${result.date}T${result.time}`
    };
  }

  
  // private getIssuerDateTime(invoice: InvoiceEntity) {
  //   const dd = new Date();
  //   const invoiceCreateAtDate = new Date(invoice.createdAt);
  //   let result = {
  //     "date": dayjs(invoiceCreateAtDate.setDate(invoiceCreateAtDate.getDate() - 1)).format('YYYY-MM-DD'),
  //     "time": dayjs(invoiceCreateAtDate).format('HH:mm:ss') + 'Z'
  //   }

  //   console.log(result)
  //   const date = new Date(invoice.eInvoiceDate + 'T' + invoice.eInvoiceTime);
  //   const invoiceDate = new Date(invoice.invoiceDate);

  //   if (CommonUtility.isWithinLast72Hours(date) && date.getTime() < dd.getTime()) {
  //     result = {
  //       "date": dayjs(date).format('YYYY-MM-DD'),
  //       "time": dayjs(date).format('HH:mm:ss') + 'Z'
  //     }
      
  //   console.log("eInvoiceDate")
  //   console.log(result)
  //   } else if (CommonUtility.isWithinLast72Hours(invoiceDate) && invoiceDate.getTime() < dd.getTime()) {
  //     result = {
  //       "date": dayjs(invoiceDate).format('YYYY-MM-DD'),
  //       "time": dayjs(invoiceDate).format('HH:mm:ss') + 'Z'
  //     }
      
  //   console.log("invoiceDate")
  //   console.log(invoiceDate.getTime(), dd.getTime())
  //   console.log(result)
  //   }

  //   return {
  //     date: [{ "_": result.date }],
  //     time: [{ "_": result.time }],
  //     dateTime: result.date + 'T' + result.time + 'Z'
  //   };

  // }  
}
