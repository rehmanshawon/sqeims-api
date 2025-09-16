import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import InvoiceDetailsEntity from '../../invoice/entities/invoice-details.entity';
import TaxTypeEntity from '../../sqeims-core/entities/taxType.entity';
import { TaxSummaryInterface } from '../interfaces/tax-summary.interface';
import { TaxSummaryListInterface } from '../interfaces/tax-summary-list.interface';
import { Workbook } from 'exceljs';
import { SettingService } from '../../setting/services/setting.service';
import { jsPDF } from "jspdf";
import autoTable from 'jspdf-autotable'
import { createObjectCsvWriter } from 'csv-writer';
import fs from 'fs';

@Injectable()
export class TaxSummaryService {
    constructor(
        @InjectRepository(InvoiceDetailsEntity)
        private readonly invoiceDetailRepository: Repository<InvoiceDetailsEntity>,
        @InjectRepository(TaxTypeEntity)
        private readonly taxTypeRepository: Repository<TaxTypeEntity>,
        private readonly settingService: SettingService,

    ) { }

    async getTaxSummary(
        startDate: Date,
        endDate: Date,
        department?: string[],
        invoiceType?: string[],
        taxType?: string[]
    ): Promise<TaxSummaryInterface[]> {
        try {
            const taxationSetting = await this.settingService.get("module.settings.taxation.toggle");
            if (taxationSetting !== "1") {
                throw new BadRequestException(`Taxation module is currently disabled.`);
            }

            const parsedTaxType = Array.isArray(taxType) ? taxType : JSON.parse(taxType || '[]');
            const parsedDepartment = Array.isArray(department) ? department : JSON.parse(department || '[]');
            const parsedInvoiceType = Array.isArray(invoiceType) ? invoiceType : JSON.parse(invoiceType || '[]');
            const allTaxTypes = await this.taxTypeRepository.find();
            const filteredTaxTypes = parsedTaxType.length > 0 ? allTaxTypes.filter(tax => parsedTaxType.includes(tax.taxTypeCode)) : allTaxTypes;
            const queryBuilder = this.invoiceDetailRepository
                .createQueryBuilder('id')
                .select('taxType.taxTypeDescription', 'type')
                .addSelect('SUM(id.taxAmount)', 'taxAmount')
                .addSelect('COUNT(i.id)', 'invoices')
                .leftJoin('id.invoice', 'i')
                .leftJoin('i.department', 'd')
                .leftJoin('i.invoiceType', 'it')
                .leftJoin(TaxTypeEntity, 'taxType', 'id.taxType = taxType.taxTypeCode')
                .where('i.validatedDateTime BETWEEN :startDate AND :endDate', { startDate, endDate })
                .andWhere(`i.eInvoiceStatus IN ('validated','accepted')`)

            if (parsedTaxType.length > 0) {
                queryBuilder.andWhere('id.taxType IN (:...taxType)', { taxType: parsedTaxType });
            }

            if (parsedDepartment.length > 0) {
                queryBuilder.andWhere('i.departmentId IN (:...department)', { department: parsedDepartment });
            }

            if (parsedInvoiceType.length > 0) {
                queryBuilder.andWhere('i.invoiceTypeId IN (:...invoiceType)', { invoiceType: parsedInvoiceType });
            }

            queryBuilder.groupBy('id.taxType');
            const taxSummary = await queryBuilder.getRawMany();

            const summaryMap = new Map<string, { taxAmount: number; invoices: number }>();
            taxSummary.forEach(summary => {
                summaryMap.set(summary.type, {
                    taxAmount: Number(summary.taxAmount),
                    invoices: Number(summary.invoices),
                });
            });

            const result = filteredTaxTypes.map(taxType => {
                const summary = summaryMap.get(taxType.taxTypeDescription) || {
                    taxAmount: 0,
                    invoices: 0,
                };
                return {
                    type: taxType.taxTypeDescription,
                    "Total Value": summary.taxAmount,
                    "No. of Invoices": summary.invoices,
                };
            });
            const excludedTypes = ['Not applicable', 'Tax Exemption'];

            const filteredResult = result.filter(summary =>
                !excludedTypes.includes(summary.type)
            );
            return filteredResult;
        } catch (error) {
            throw new BadRequestException(`Error fetching tax summary: ${error.message}`);
        }
    }

    async getTaxSummaryList(
        startDate: Date,
        endDate: Date,
        department?: string[],
        invoiceType?: string[],
        taxType?: string[],
        page = 1,
        limit = 10
    ): Promise<TaxSummaryListInterface[]> {
        try {

            const taxationSetting = await this.settingService.get("module.settings.taxation.toggle");
            if (taxationSetting !== "1") {
                throw new BadRequestException(`Taxation module is currently disabled.`);
            }
    
            const offset = (page - 1) * limit;
            const parsedTaxType = Array.isArray(taxType) ? taxType : JSON.parse(taxType || '[]');
            const parsedDepartment = Array.isArray(department) ? department : JSON.parse(department || '[]');
            const parsedInvoiceType = Array.isArray(invoiceType) ? invoiceType : JSON.parse(invoiceType || '[]');
            const queryBuilder = this.invoiceDetailRepository
                .createQueryBuilder("id")
                .select([
                    "i.eInvoiceNo AS eInvoiceNo",
                    "id.taxType AS taxType",
                    "taxType.taxTypeDescription AS taxTypeDescription",
                    "d.name AS entity",
                    "it.invoiceTypeExample AS invoiceType",
                    "i.validatedDateTime AS validationDate",
                    "id.taxRate AS taxRate",
                    "id.taxAmount AS taxAmount",
                ])
                .leftJoin("id.invoice", "i")
                .leftJoin("i.department", "d")
                .leftJoin("i.invoiceType", "it")
                .leftJoin(TaxTypeEntity, 'taxType', 'id.taxType = taxType.taxTypeCode')
                .where("i.validatedDateTime BETWEEN :startDate AND :endDate", {
                    startDate,
                    endDate,
                })
                .andWhere("i.eInvoiceStatus IN ('validated','accepted')")
                .skip(offset)
                .take(limit);
    
            if (parsedTaxType.length > 0) {
                queryBuilder.andWhere('id.taxType IN (:...taxType)', { taxType: parsedTaxType });
            }
    
            if (parsedDepartment.length > 0) {
                queryBuilder.andWhere('i.departmentId IN (:...department)', { department: parsedDepartment });
            }
    
            if (parsedInvoiceType.length > 0) {
                queryBuilder.andWhere('i.invoiceTypeId IN (:...invoiceType)', { invoiceType: parsedInvoiceType });
            }
    
            const data = await queryBuilder.getRawMany();
    
            const groupedData: Record<string, TaxSummaryListInterface> = data.reduce((acc, curr) => {
                const invoiceNo = curr.eInvoiceNo;
    
                if (!curr.taxRate || parseFloat(curr.taxRate) === 0) {
                    return acc;
                }
    
                if (!acc[invoiceNo]) {
                    acc[invoiceNo] = {
                        eInvoiceNo: invoiceNo,
                        validationDate: curr.validationDate,
                        entity: curr.entity,
                        invoiceType: curr.invoiceType,
                        taxes: [],
                    };
                }
    
                const existingTax = acc[invoiceNo].taxes.find(
                    (tax) => tax.taxTypeDescription === curr.taxTypeDescription && tax.taxRate === curr.taxRate
                );
    
                if (existingTax) {
                    existingTax.taxAmount = (
                        parseFloat(existingTax.taxAmount) + parseFloat(curr.taxAmount)
                    ).toFixed(4);
                } else {
                    acc[invoiceNo].taxes.push({
                        taxRate: curr.taxRate,
                        taxAmount: curr.taxAmount,
                        taxTypeDescription: curr.taxTypeDescription,
                    });
                }
    
                return acc;
            }, {} as Record<string, TaxSummaryListInterface>);
    
            const result: TaxSummaryListInterface[] = Object.values(groupedData);

            return result;
        } catch (error) {
            throw new BadRequestException(`Error fetching tax summary: ${error.message}`);
        }
    }

    async exportTaxSummaryExcel(
        startDate: Date,
        endDate: Date,
        department?: string[],
        invoiceType?: string[],
        taxType?: string[]
    ): Promise<any> {
        try {

            const taxationSetting = await this.settingService.get("module.settings.taxation.toggle");
            if (taxationSetting !== "1") {
                throw new BadRequestException(`Taxation module is currently disabled.`);
            }

            let data = await this.getTaxSummaryData(
                startDate,
                endDate,
                department,
                invoiceType,
                taxType
            )

            const workbook = new Workbook();
            const worksheet = workbook.addWorksheet('Tax Summary');

            worksheet.addRow([
                "E-Invoice No", "Validation Date", "Invoice Type", "Total Excluding Tax", "Total Including Tax", "Product Description", "Tax Type",
                "Tax Rate", "Tax Amount"
            ]);

            worksheet.getColumn(1).width = 25;
            worksheet.getColumn(2).width = 15;
            worksheet.getColumn(3).width = 15;
            worksheet.getColumn(4).width = 20;
            worksheet.getColumn(5).width = 20;
            worksheet.getColumn(6).width = 30;
            worksheet.getColumn(7).width = 10;
            worksheet.getColumn(8).width = 10;
            worksheet.getColumn(9).width = 15;

            worksheet.getColumn(1).alignment = { horizontal: 'left', vertical: 'middle' };
            worksheet.getColumn(2).alignment = { horizontal: 'left', vertical: 'middle' };
            worksheet.getColumn(3).alignment = { horizontal: 'left', vertical: 'middle' };
            worksheet.getColumn(4).alignment = { horizontal: 'right', vertical: 'middle' };
            worksheet.getColumn(5).alignment = { horizontal: 'right', vertical: 'middle' };
            worksheet.getColumn(6).alignment = { horizontal: 'left', vertical: 'middle' };
            worksheet.getColumn(7).alignment = { horizontal: 'right', vertical: 'middle' };
            worksheet.getColumn(8).alignment = { horizontal: 'right', vertical: 'middle' };
            worksheet.getColumn(9).alignment = { horizontal: 'right', vertical: 'middle' };

            worksheet.getRow(1).font = { bold: true };
            worksheet.getRow(1).alignment = { horizontal: 'center', vertical: 'middle' };
            worksheet.getRow(1).eachCell((cell) => {
                cell.fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FFFF00' },
                };
                cell.border = {
                    top: { style: 'thin' },
                    left: { style: 'thin' },
                    bottom: { style: 'thin' },
                    right: { style: 'thin' },
                };
            });

            data.forEach((row, index) => {
                const excelRow = worksheet.addRow([
                    row.eInvoiceNo, row.validationDate, row.invoiceType, row.totalExcludingTax, row.totalIncludingTax, row.productDescription, row.taxType,
                    row.taxRate, row.taxAmount,
                ]);
                if (index === data.length - 1) {
                    excelRow.font = { bold: true };
                }
            });

            return await workbook.xlsx.writeBuffer();
        } catch (error) {
            throw new BadRequestException(`Error exporting tax summary: ${error.message}`);
        }
    }

    private async getTaxSummaryData(
        startDate: Date,
        endDate: Date,
        department?: string[],
        invoiceType?: string[],
        taxType?: string[]
    ) {
        const parsedTaxType = Array.isArray(taxType) ? taxType : JSON.parse(taxType || '[]');
        const parsedDepartment = Array.isArray(department) ? department : JSON.parse(department || '[]');
        const parsedInvoiceType = Array.isArray(invoiceType) ? invoiceType : JSON.parse(invoiceType || '[]');

        const queryBuilder = this.invoiceDetailRepository
            .createQueryBuilder("id")
            .select([
                "i.eInvoiceNo AS eInvoiceNo",
                "i.validatedDateTime AS validationDate",
                "it.invoiceTypeCode AS invoiceType",
                "id.lineTotalExcludingTax AS totalExcludingTax",
                "(id.taxAmount + id.lineTotalExcludingTax) AS totalIncludingTax",
                "id.productDescription AS productDescription",
                "taxType.taxTypeCode as taxType",
                "id.taxRate AS taxRate",
                "id.taxAmount AS taxAmount",
            ])
            .leftJoin("id.invoice", "i")
            .leftJoin("i.department", "d")
            .leftJoin("i.invoiceType", "it")
            .leftJoin(TaxTypeEntity, 'taxType', 'id.taxType = taxType.taxTypeCode')
            .where("i.validatedDateTime BETWEEN :startDate AND :endDate", { startDate, endDate })
            .andWhere("i.eInvoiceStatus IN ('validated','accepted')");

        if (parsedTaxType.length > 0) {
            queryBuilder.andWhere('id.taxType IN (:...taxType)', { taxType: parsedTaxType });
        }

        if (parsedDepartment.length > 0) {
            queryBuilder.andWhere('i.departmentId IN (:...department)', { department: parsedDepartment });
        }

        if (parsedInvoiceType.length > 0) {
            queryBuilder.andWhere('i.invoiceTypeId IN (:...invoiceType)', { invoiceType: parsedInvoiceType });
        }

        const data = await queryBuilder.getRawMany();
        if (data.length === 0) {
            throw new Error('No data found for the given parameters.');
        }

        const totalExcludingTax = data.reduce((sum, row) => sum + Number(row.totalExcludingTax || 0), 0);
        const totalIncludingTax = data.reduce((sum, row) => sum + Number(row.totalIncludingTax || 0), 0);
        const taxAmount = data.reduce((sum, row) => sum + Number(row.taxAmount || 0), 0);

        const totalsRow = {
            eInvoiceNo: "Total",
            validationDate: "",
            invoiceType: "",
            totalExcludingTax,
            totalIncludingTax,
            productDescription: "",
            taxType: "",
            taxRate: "",
            taxAmount,
        };
        data.push(totalsRow);

        return data;
    }

    async exportTaxSummaryCsv(
        startDate: Date,
        endDate: Date,
        department?: string[],
        invoiceType?: string[],
        taxType?: string[]
    ): Promise<Buffer> {
        const data = await this.getTaxSummaryData(startDate, endDate, department, invoiceType, taxType);
        const csvWriter = createObjectCsvWriter({
            path: 'temp.csv',
            header: [
                { id: 'eInvoiceNo', title: 'E-Invoice No' },
                { id: 'validationDate', title: 'Validation Date' },
                { id: 'invoiceType', title: 'Invoice Type' },
                { id: 'totalExcludingTax', title: 'Total Excluding Tax' },
                { id: 'totalIncludingTax', title: 'Total Including Tax' },
                { id: 'productDescription', title: 'Product Description' },
                { id: 'taxType', title: 'Tax Type' },
                { id: 'taxRate', title: 'Tax Rate' },
                { id: 'taxAmount', title: 'Tax Amount' },
            ],
        });

        await csvWriter.writeRecords(data);

        const file = fs.readFileSync('temp.csv');
        fs.unlinkSync('temp.csv'); 
        return file;
    }

    async exportTaxSummaryPdf(
        startDate: Date,
        endDate: Date,
        department?: string[],
        invoiceType?: string[],
        taxType?: string[]
    ): Promise<Buffer> {
        try {
            const data = await this.getTaxSummaryData(startDate, endDate, department, invoiceType, taxType);

            const tableData = data.map(row => {
                const formattedDate = row.validationDate
                    ? new Date(row.validationDate).toISOString().split('T')[0]
                    : "";
                row.taxRate = row.taxRate ? row.taxRate = `${row.taxRate}%` : ''
                row.totalExcludingTax ? row.totalExcludingTax = parseFloat(row.totalExcludingTax).toFixed(4) : ''
                row.totalIncludingTax ? row.totalIncludingTax = parseFloat(row.totalIncludingTax).toFixed(4) : ''
                row.taxAmount ? row.taxAmount = parseFloat(row.taxAmount).toFixed(4) : ''
                return [
                    row.eInvoiceNo,
                    formattedDate,
                    row.invoiceType,
                    row.totalExcludingTax,
                    row.totalIncludingTax,
                    row.productDescription,
                    row.taxType,
                    row.taxRate,
                    row.taxAmount,
                ];
            });

            const doc = new jsPDF({ orientation: 'landscape' });

            autoTable(doc, {
                head: [
                    [
                        "E-Invoice No",
                        "Validation Date",
                        "Invoice Type",
                        "Total Excluding Tax",
                        "Total Including Tax",
                        "Product Description",
                        "Tax Type",
                        "Tax Rate",
                        "Tax Amount",
                    ],
                ],
                body: tableData,
                theme: 'grid',
                styles: {
                    font: 'Arial',
                    halign: 'center',
                    valign: 'middle',
                    fontSize: 10,
                    lineWidth: 0.1,
                },
                headStyles: {
                    fillColor: [255, 255, 0],
                    textColor: [0, 0, 0],
                    fontSize: 12,
                    halign: 'center',
                },
                bodyStyles: {
                    textColor: [0, 0, 0],
                },
                columnStyles: {
                    0: { halign: 'left', cellWidth: 30 }, // E-Invoice No
                    1: { halign: 'center', cellWidth: 25 }, // Validation Date
                    2: { halign: 'center', cellWidth: 25 }, // Invoice Type
                    3: { halign: 'right', cellWidth: 25 }, // Total Excluding Tax
                    4: { halign: 'right', cellWidth: 25 }, // Total Including Tax
                    5: { halign: 'left', cellWidth: 60 }, // Product Description
                    6: { halign: 'center', cellWidth: 25 }, // Tax Type
                    7: { halign: 'right', cellWidth: 25 }, // Tax Rate
                    8: { halign: 'right', cellWidth: 20 }, // Tax Amount
                }
            });

            const arrayBuffer = doc.output('arraybuffer');
            const pdfBuffer = Buffer.from(arrayBuffer);

            return pdfBuffer;
        } catch (error) {
            throw new BadRequestException(`Error exporting tax summary: ${error.message}`);
        }
    }
}
