export enum Incoterms {
    EXW = "EXW", FCA = "FCA", FAS = "FAS", FOB = "FOB", CFR = "CFR", CIF = "CIF", CPT = "CPT", CIP = "CIP", DAP = "DAP", DPU = "DPU", DDP = "DDP", ZZ = "ZZ", FH = "FH", UN = "UN", DAT = "DAT", FC1 = "FC1", FC2 = "FC2", CLT = "CLT", PPD="PPD", C3P="C3P"
}

export function allIncoterms(): Incoterms[] {
    const allValues: Incoterms[] = Object.keys(Incoterms)
        .filter(key => Incoterms.hasOwnProperty(key))
        .map(key => Incoterms[key as keyof typeof Incoterms]);

    return allValues;
}
