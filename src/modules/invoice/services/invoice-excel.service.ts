import {
  Injectable,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";

import { Workbook } from "exceljs";
import dayjs from "dayjs";

import { PaginateQuery } from "nestjs-paginate";
import AuditTrailEntity from "src/modules/commons/audit/entities/auditDetails.entity";
import InvoiceEntity from "src/modules/commons/invoice/entities/invoice.entity";
import { AuditTrailService } from "src/modules/commons/audit/services/audit.service";
import { CommonUtility } from "src/modules/commons/invoice/utils/common.utility";
import { ActivityType } from "src/modules/commons/invoice/constants/activity-type";
import { ValidationStatus } from "src/modules/commons/audit/constants/validation-status";
import { text } from "stream/consumers";


@Injectable()
export class InvoiceExcelService {
  eInvoiceTypeCode: string;

  constructor(
    @InjectRepository(AuditTrailEntity)
    private readonly auditTrailRepository: Repository<AuditTrailEntity>,
    @InjectRepository(InvoiceEntity)
    private readonly invoiceRepository: Repository<InvoiceEntity>, // @InjectRepository(InvoiceEntity)
    private readonly auditService: AuditTrailService
  ) { }


  async excel(query: PaginateQuery): Promise<Workbook> {
    const IRBMMyInvoiceBaseUrl: string = `https://${process.env.IRBM_VALIDATION_CHECK_URL}`;
    try {
      const yesNo = (value: boolean): 'Yes' | 'No' => value ? 'Yes' : 'No'
      // let startDate = dayjs().startOf('year')
      // let endDate = dayjs();
      // const dateRangeFilter = `$btw:${startDate.format("YYYY-DD-MM")},${endDate.format("YYYY-MM-DD")}`;
      // if (typeof query?.filter === "undefined") {
      //   query.filter = {
      //     eInvoiceDate: dateRangeFilter,
      //   };
      // } else if (typeof query?.filter?.eInvoiceDate === "undefined") {
      //   query.filter.eInvoiceDate = dateRangeFilter;
      // } else {
      //   const dates = this.auditService.getDatesFromFilter(query)
      //   startDate = dates.startDate;
      //   endDate = dates.endDate;
      // }
      const auditQuery = this.auditService.getLatestAuditLogsQuery(query);
      auditQuery
        .leftJoinAndSelect("invoice.childInvoices", "childInvoices")
        .leftJoinAndSelect("childInvoices.invoiceType", "childInvoiceType")
      const invoices = await auditQuery.getMany();
      console.log(invoices);
      let book = new Workbook();
      let sheet = book.addWorksheet('invoices');

      // sheet.addRows([
      //   [`SMARTeIS Report for ${startDate.format('DD/MM/YYYY')} to ${endDate.format('DD/MM/YYYY')}`],
      //   [`Downloaded on: ${dayjs().format('DD/MM/YYYY hh:mm:ss A')}`],
      //   [''],
      //   ['No', 'E-Invoice No.', 'Date', 'Time', 'Type', 'Consolidated', 'Status', 'Cancellation', 'UUID', 'Validation Link', 'Related e-Invoices', '', '', '', '', '', '', '', 'Validation Error', 'Company Code', 'Issuance Date', 'Issuance Time', 'Received Date', 'Received Time'],
      //   ['', '', '', '', '', '', '', '', '', '', 'invoice', 'Credit Note', 'Debit Note', 'Refund Note', 'Self-billed invoice', 'Self-billed CN', 'Self-billed DN', 'Self-billed RN', '', '', '', ''],
      //   // ['', '', '', '', '', '', '', 'Debit Note', 'Credit Note', 'Refund Note', ''],
      // ]);
      const now = dayjs();
      const currentOffset = now.utcOffset(); // Get the offset in minutes
      const malaysiaOffset = 480; // UTC+8 is +480 minutes

      let adjustedTime = now;

      if (currentOffset !== malaysiaOffset) {
        adjustedTime = now.add(malaysiaOffset - currentOffset, 'minute');
      }
      sheet.addRows([
        [`SMARTeIS E-invoice Detail Report`],
        [`Downloaded on: ${adjustedTime.format('DD/MM/YYYY hh:mm:ss A')} MYT`],
        [''],
        ['No', 'E-Invoice No.', 'Invoice Date', 'Invoice Time', 'Issuance Date', 'Issuance Time', 'Received Date', 'Received Time', 'Type', 'Consolidated', 'Status', 'Entity Name', 'Company Code', 'Cancellation', 'UUID', 'Validation Link', 'Related e-Invoices', '', '', '', '', '', '', '', 'Validation Error'],
        ['', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', 'invoice', 'Credit Note', 'Debit Note', 'Refund Note', 'Self-billed invoice', 'Self-billed credit note', 'Self-billed debit note', 'Self-billed refund note', '', '', '', ''],
        // ['', '', '', '', '', '', '', 'Debit Note', 'Credit Note', 'Refund Note', ''],
      ]);

      sheet.mergeCells("A4:A5");
      sheet.mergeCells("B4:B5");
      sheet.mergeCells("C4:C5");
      sheet.mergeCells("D4:D5");
      sheet.mergeCells("E4:E5");
      sheet.mergeCells("F4:F5");
      sheet.mergeCells("G4:G5");
      sheet.mergeCells("H4:H5");
      sheet.mergeCells("I4:I5");
      sheet.mergeCells("J4:J5");
      sheet.mergeCells("K4:K5");
      sheet.mergeCells("L4:L5");
      sheet.mergeCells("M4:M5");
      sheet.mergeCells("N4:N5");
      sheet.mergeCells("O4:O5");
      sheet.mergeCells("P4:P5");
      sheet.mergeCells("Q4:X4");
      sheet.mergeCells("Y4:Y5");
      // sheet.mergeCells("T4:T5");
      // sheet.mergeCells("U4:U5");
      // sheet.mergeCells("V4:V5");
      // sheet.mergeCells("W4:W5");
      // sheet.mergeCells("X4:X5");

      ['A4', 'B4', 'C4', 'D4', 'E4', 'F4', 'G4', 'H4', 'I4', 'J4', 'K4', 'L4', 'M4', 'N4', 'O4', 'P4', 'Q4', 'Q5', 'R5', 'L5', 'S5', 'T5', 'U5', 'V5', 'W5', 'X5', 'Y4'].forEach((cell) => {
        sheet.getCell(cell).fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFE2EFDA' },
        }
        sheet.getCell(cell).border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' },
        };
        sheet.getCell(cell).alignment = {
          vertical: 'middle',
          horizontal: 'center',
        };
        sheet.getCell(cell).font = { bold: true };
      });
      sheet.getRow(5).height = 25;
      sheet.getCell('A1').font = { bold: true };
      sheet.getCell('N5').value = 'Cancellation';
      const rows = invoices.map(

        ({ eInvoiceNo, eInvoiceDate, receivedDate, invoice, lastAuditTrailDetail, department }, index) => (
          this.eInvoiceTypeCode = lastAuditTrailDetail?.invoiceType?.invoiceTypeCode,
          [
            index + 1,
            eInvoiceNo,
            dayjs(eInvoiceDate).format('DD/MM/YYYY'),
            dayjs(eInvoiceDate).format('hh:mm:ss A'),
            invoice?.invoiceDate ? dayjs(invoice?.invoiceDate).format('DD/MM/YYYY') : '',
            invoice?.invoiceDate ? dayjs(invoice?.invoiceDate).format('hh:mm:ss A') : '',
            receivedDate ? dayjs(receivedDate).format('DD/MM/YYYY') : '',
            receivedDate ? dayjs(receivedDate).format('hh:mm:ss A') : '',
            lastAuditTrailDetail?.invoiceType?.invoiceTypeExample,
            yesNo(CommonUtility.isConsolidatedInvoice(
              invoice?.invoiceDetail[0]?.classification,
            )),
            lastAuditTrailDetail?.validationStatus,
            department?.name,
            department?.companyCode,
            yesNo(invoice?.action === ActivityType.CANCEL),
            (lastAuditTrailDetail?.validationStatus != ValidationStatus.INVALID ? invoice?.IrbmUIN : ''),
            //(invoice?.IrbmUIN && invoice?.IrbmLongID) ? `${IRBMMyInvoiceBaseUrl}/${invoice?.IrbmUIN}/share/${invoice?.IrbmLongID}` : '',
            {
              text: invoice?.IrbmUIN && invoice?.IrbmLongID ? `${IRBMMyInvoiceBaseUrl}/${invoice?.IrbmUIN}/share/${invoice?.IrbmLongID}` : '',
              hyperlink: invoice?.IrbmUIN && invoice?.IrbmLongID ? `${IRBMMyInvoiceBaseUrl}/${invoice?.IrbmUIN}/share/${invoice?.IrbmLongID}` : '',
            },
            (this.eInvoiceTypeCode === '01') ? eInvoiceNo : lastAuditTrailDetail?.originalInvRefNo,
            (this.eInvoiceTypeCode === '02') ? eInvoiceNo : " ",
            (this.eInvoiceTypeCode === '03') ? eInvoiceNo : " ",
            (this.eInvoiceTypeCode === '04') ? eInvoiceNo : " ",
            (this.eInvoiceTypeCode === '11') ? eInvoiceNo : " ",
            (this.eInvoiceTypeCode === '12') ? eInvoiceNo : " ",
            (this.eInvoiceTypeCode === '13') ? eInvoiceNo : " ",
            (this.eInvoiceTypeCode === '14') ? eInvoiceNo : " ",
            lastAuditTrailDetail.validationError,
          ])

      )

      sheet.addRows(rows);
      Array.from({ length: invoices.length }, (_, index) => {
        const start = 6;
        const row = sheet.getRow(start + index);
        row.alignment = { horizontal: 'center', vertical: 'middle' };
        const statusCell = row.getCell(7);
        switch (statusCell.value) {
          case ValidationStatus.PASSED:
            statusCell.value = 'Passed';
            statusCell.font = { color: { argb: '99CCFF' }, bold: true }
            break;
          case ValidationStatus.FAILED:
            statusCell.value = 'Failed';
            statusCell.font = { color: { argb: 'FFA500' }, bold: true }
            break;
          case ValidationStatus.SUBMITTED:
            statusCell.value = 'Submitted';
            statusCell.font = { color: { argb: 'ED7D31' }, bold: true }
            break;
          case ValidationStatus.INVALID:
            // case ValidationStatus.INVALIDFINAL:
            statusCell.value = 'Invalid';
            statusCell.font = { color: { argb: 'FF0000' }, bold: true }
            break;
          case ValidationStatus.VALIDATED:
            // case ValidationStatus.VALIDATEDFINAL:
            statusCell.value = 'Validated';
            statusCell.font = { color: { argb: 'FF00FF00' }, bold: true }
            break;
          case ValidationStatus.ACCEPTED:
            statusCell.value = 'accepted';
            statusCell.font = { color: { argb: '744299' }, bold: true }
            break;
          case ValidationStatus.REJECTED:
            statusCell.value = 'rejected';
            statusCell.font = { color: { argb: '888888' }, bold: true }
            break;

        }
      });
      sheet.getColumn(1).width = 5
      sheet.getColumn(2).width = 20
      sheet.getColumn(3).width = 25
      sheet.getColumn(4).width = 20
      sheet.getColumn(5).width = 15
      sheet.getColumn(6).width = 15
      sheet.getColumn(7).width = 15
      sheet.getColumn(8).width = 15
      sheet.getColumn(9).width = 15
      sheet.getColumn(10).width = 20
      sheet.getColumn(11).width = 20
      sheet.getColumn(12).width = 20
      sheet.getColumn(13).width = 20
      sheet.getColumn(14).width = 20
      sheet.getColumn(15).width = 40
      sheet.getColumn(16).width = 80
      sheet.getColumn(17).width = 20
      sheet.getColumn(18).width = 20
      sheet.getColumn(19).width = 20
      sheet.getColumn(20).width = 20
      sheet.getColumn(21).width = 20
      sheet.getColumn(22).width = 20
      sheet.getColumn(23).width = 20
      sheet.getColumn(24).width = 20
      sheet.getColumn(25).width = 80

      return book;
    } catch (error) {
      console.error('Error in excel method:', error);
      throw new Error('An error occurred while generating the Excel file');
    }
  }

}
