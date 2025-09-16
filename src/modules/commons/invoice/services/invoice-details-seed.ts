import {
    Injectable,
    OnModuleInit,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import InvoiceDetailsEntity from "../entities/invoice-details.entity";

@Injectable()
export class InvoiceDetailsSeedService implements OnModuleInit {
    constructor(
        @InjectRepository(InvoiceDetailsEntity)
        private readonly invoiceDetailsRepository: Repository<InvoiceDetailsEntity>,
    ) { }

    async onModuleInit() {
        setTimeout(() => {
            this.seed();
        },500);
    }

    async seed() {
        try {
            const invoiceDetailsList = await this.invoiceDetailsRepository.find();

            for (const invoiceDetail of invoiceDetailsList) {
                let taxAmountDetails;
                if (invoiceDetail.taxType === null || invoiceDetail.taxRate === null) {
                    if (typeof invoiceDetail.taxAmountDetails === "string") {
                        try {
                            taxAmountDetails = JSON.parse(invoiceDetail.taxAmountDetails);
                        } catch (error) {
                            console.error(
                                `Failed to parse taxAmountDetails for InvoiceDetail ID: ${invoiceDetail.id}`,
                                error
                            );
                            continue;
                        }
                    } else {
                        taxAmountDetails = invoiceDetail.taxAmountDetails;
                    }

                    if (Array.isArray(taxAmountDetails) && taxAmountDetails.length > 0) {
                        const firstTaxDetail = taxAmountDetails[0];

                        invoiceDetail.taxType = firstTaxDetail?.taxType || null;
                        invoiceDetail.taxRate = firstTaxDetail?.rate || 0;

                    }
                }
            }

            await this.invoiceDetailsRepository.save(invoiceDetailsList);
            console.log("[InvoiceDetailsSeedService]:: Seeding completed successfully");
        } catch (error) {
            console.error("[InvoiceDetailsSeedService]:: Error during seeding", error);
        }
    }
}
