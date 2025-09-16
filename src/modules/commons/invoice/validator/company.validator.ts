import { ValidationArguments, ValidationOptions, ValidatorConstraint, ValidatorConstraintInterface, registerDecorator } from "class-validator";
import { DepartmentService } from "../../department/services/department.service";

@ValidatorConstraint({ name: "IsCompanyValid", async: true })
export class CompanyValidator
    implements ValidatorConstraintInterface {
    constructor(
        private readonly departmentService: DepartmentService,
    ) {
    }
    async validate(companyCode: string, validationArguments?: ValidationArguments) {
        const validCompany = await this.departmentService.isExist(companyCode);
        if (!validCompany) {
            return false
        }
        return true;
    }

    defaultMessage(validationArguments?: ValidationArguments) {

        return "The eInvoice company code didn't match.";
    }
}

export function IsCompanyValid(
    validationOptions?: ValidationOptions,
) {
    return function (object: Object, propertyName: string) {
        registerDecorator({
            name: "IsCompanyValid",
            target: object.constructor,
            propertyName: propertyName,
            constraints: [],
            options: validationOptions,
            validator: CompanyValidator,
        });
    };
}
