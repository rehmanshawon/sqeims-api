set foreign_key_checks=0;
START TRANSACTION;
SELECT id INTO @invoiceId FROM invoice WHERE eInvoiceNo = 'xxxxx';
DELETE FROM invoice_details WHERE invoiceId = @invoiceId;
DELETE FROM invoice WHERE id = @invoiceId;
COMMIT;