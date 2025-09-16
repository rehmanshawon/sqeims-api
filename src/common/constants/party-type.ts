export enum PartyType {
  BUSINESS = "business",
  MALAY_INDIVIDUAL = "malay-individual",
  NON_MALAY_INDIVIDUAL = "non-malay-individual",
  ARMY = "army",
}

export enum PartyIdentificationType {
  BUSINESS = "registrationNo",
  MALAY_INDIVIDUAL = "mykadIdNo",
  NON_MALAY_INDIVIDUAL = "passportNumber",
  ARMY = "armyNumber",
  NA=""
}

export const PartyTypeToIdType: { [key in PartyIdentificationType]: { idType: string } } = {
[PartyIdentificationType.BUSINESS]: { idType: "BRN" },
[PartyIdentificationType.MALAY_INDIVIDUAL]: { idType: "NRIC" },
[PartyIdentificationType.NON_MALAY_INDIVIDUAL]: { idType: "PASSPORT" },
[PartyIdentificationType.ARMY]: { idType: "ARMY" },
[PartyIdentificationType.NA]: { idType: "" }
};


//partyIdentificationType