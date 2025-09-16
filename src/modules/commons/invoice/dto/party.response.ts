import { PartyIdentificationType } from "src/common/constants/party-type";

export default class PartyResponse {

    name: string;
    email: string;
    contactNumber: string;
    tin: string;
    registrationNo: string;
    mykadIdNo: string;
    passportNumber: string;
    sstRegistrationNumber: string;
    tourismTaxRegistrationNumber: string;
    msicCode: string;
    address: string;
    partyIdentificationType: PartyIdentificationType;
    businessActivityDescription: string;
    addressLine1: string;
    addressLine2: string;
    addressLine3: string;
    state: any;
    city: string;
    country: any;
}