export enum ValidationStatus {
    // supplier to smarteis
    RECEIVED = "received",
    FAILED = "failed",
    PASSED = "passed",

    // smarteis to IRBM
    REQUESTED = "requested",
    REJECTED = "rejected",
    SUBMITTED = "submitted",

    // smarteis to IRBM
    INVALID = "invalid",
    VALIDATED = "validated",

    // automatically add new audit trail detail for only validated invoice
    ACCEPTED = "accepted",
    CANCELLED = "cancelled",

    // //leagacy status, will be removed later
    // IN_PROGRESS = "in-progress",
    // VALIDATED_FINAL = "validated-final",
    // INVALID_FINAL = "invalid-final",
    // SUBMITTED_FINAL = "submitted-final",
    // REJECTED_FINAL = "rejected-final"
} 
// enum('received','failed','passed','requestforsubmission','rejected','submitted','invalid','validated','accepted','cancelled')