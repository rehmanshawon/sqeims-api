set foreign_key_checks=0;
START TRANSACTION;
SELECT id INTO @auditTrailMasterId FROM audit_trail_master WHERE audit_trail_master.eInvoiceNo = 'xxxxx';
DELETE FROM audit_trail_details WHERE audit_trail_details.auditTrailMasterId = @auditTrailMasterId;
DELETE FROM audit_trail_master WHERE id = @auditTrailMasterId;
COMMIT;