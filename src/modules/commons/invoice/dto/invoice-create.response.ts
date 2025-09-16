import AuditTrailMasterEntity from "../../audit/entities/auditMaster.entity"
import InvoiceEntity from "../entities/invoice.entity"

export class CreateInvoiceResponseDto {
    invoice: InvoiceEntity;
    auditTrailMaster: AuditTrailMasterEntity;
    originalInvoice: InvoiceEntity;
};