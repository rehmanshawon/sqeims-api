export enum TemplateCodeEnum {
    PLAIN = "PLAIN",
    CLASSIC = "CLASSIC",
    BASIC = "BASIC",
}
export function allTemplateCodeEnums(): TemplateCodeEnum[] {
    return Object.keys(TemplateCodeEnum)
        .filter(key => TemplateCodeEnum.hasOwnProperty(key))
        .map(key => TemplateCodeEnum[key as keyof typeof TemplateCodeEnum]);
}
