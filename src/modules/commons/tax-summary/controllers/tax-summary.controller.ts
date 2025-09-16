import { BadRequestException, Controller, Get, Header, Query, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiSecurity } from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/modules/auth/guards/jwt-auth.guard';
import { PermissionControlGuard } from 'src/modules/auth/guards/permission-control.guard';
import { TaxSummaryService } from '../services/tax-summary.service';
import { ApiTags } from 'src/common/constants/api-tags';
import { UseRoles } from 'nest-access-control';
import { PermissionAction, PermissionPossession, PermissionResource } from 'src/modules/role/entities/permission.entity';
import { TaxSummaryInterface } from '../interfaces/tax-summary.interface';
import { TaxSummaryListInterface } from '../interfaces/tax-summary-list.interface';
import { Response } from 'express';

@Controller('tax-summary')
@ApiSecurity('bearer')
@ApiBearerAuth('token')
@UseGuards(JwtAuthGuard, PermissionControlGuard)
export class TaxSummaryController {
    constructor(private readonly taxSummaryService: TaxSummaryService) { }

    @Get()
    @ApiOperation({ tags: [ApiTags.TAX_SUMMARY], summary: 'Find summary of taxes for graph' })
    @UseRoles({
        resource: PermissionResource.TAXATION,
        action: PermissionAction.READ,
        possession: PermissionPossession.ANY,
    })
    async getGraphSummary(
        @Query('startDate') startDateString: string,
        @Query('endDate') endDateString: string,
        @Query('department') department?: string[],
        @Query('invoiceType') invoiceType?: string[],
        @Query('taxType') taxType?: string[],
    ): Promise<TaxSummaryInterface[]> {
        if (!startDateString || !endDateString) {
            throw new BadRequestException('Start date and end date are required.');
        }


        const startDate = new Date(startDateString);
        const endDate = new Date(endDateString);

        if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
            throw new BadRequestException('Invalid date format. Expected a valid ISO date string.');
        }

        if (startDate > endDate) {
            throw new BadRequestException('Start date cannot be after end date.');
        }

        return this.taxSummaryService.getTaxSummary(startDate, endDate, department, invoiceType, taxType);
    }

    @Get('list')
    @ApiOperation({ tags: [ApiTags.TAX_SUMMARY], summary: 'Find summary of taxes for list' })
    @UseRoles({
        resource: PermissionResource.TAXATION,
        action: PermissionAction.READ,
        possession: PermissionPossession.ANY,
    })
    async getSummaryList(
        @Query('startDate') startDateString: string,
        @Query('endDate') endDateString: string,
        @Query('department') department?: string[],
        @Query('invoiceType') invoiceType?: string[],
        @Query('taxType') taxType?: string[],
        @Query('page') page = 1,
        @Query('limit') limit = 10,
    ): Promise<TaxSummaryListInterface[]> {
        if (!startDateString || !endDateString) {
            throw new BadRequestException('Start date and end date are required.');
        }

        const startDate = new Date(startDateString);
        const endDate = new Date(endDateString);

        if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
            throw new BadRequestException('Invalid date format. Expected a valid ISO date string.');
        }

        if (startDate > endDate) {
            throw new BadRequestException('Start date cannot be after end date.');
        }

        return this.taxSummaryService.getTaxSummaryList(startDate, endDate, department, invoiceType, taxType, page, limit);
    }

    @Get("export")
    @ApiOperation({ tags: [ApiTags.TAX_SUMMARY], summary: "Export tax summary in various formats" })
    @UseRoles({
        resource: PermissionResource.TAXATION,
        action: PermissionAction.READ,
        possession: PermissionPossession.ANY,
    })
    async export(
        @Res() res: Response,
        @Query('format') format: string = 'csv',
        @Query('startDate') startDateString: string,
        @Query('endDate') endDateString: string,
        @Query('department') department?: string[],
        @Query('invoiceType') invoiceType?: string[],
        @Query('taxType') taxType?: string[],
    ) {
        if (!startDateString || !endDateString) {
            throw new BadRequestException('Start date and end date are required.');
        }


        const startDate = new Date(startDateString);
        const endDate = new Date(endDateString);

        if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
            throw new BadRequestException('Invalid date format. Expected a valid ISO date string.');
        }

        if (startDate > endDate) {
            throw new BadRequestException('Start date cannot be after end date.');
        }

        let file: Buffer;
        let contentType: string;
        let filename: string;

        switch (format.toLowerCase()) {
            case 'csv':
                file = await this.taxSummaryService.exportTaxSummaryCsv(startDate, endDate, department, invoiceType, taxType);
                contentType = 'text/csv';
                filename = 'taxSummary.csv';
                break;
            case 'pdf':
                file = await this.taxSummaryService.exportTaxSummaryPdf(startDate, endDate, department, invoiceType, taxType);
                contentType = 'application/pdf';
                filename = 'taxSummary.pdf';
                break;
            case 'xls':
            default:
                file = await this.taxSummaryService.exportTaxSummaryExcel(startDate, endDate, department, invoiceType, taxType);
                contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
                filename = 'taxSummary.xlsx';
                break;
        }
        res.setHeader('Content-Type', contentType);
        res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
        res.send(file);
    }
}
