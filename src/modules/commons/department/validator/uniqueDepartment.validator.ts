import {
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from "class-validator";
import { Injectable, HttpStatus } from "@nestjs/common";
import { CustomValidationException } from "src/common/exceptions/custom-validation.exception";
import { DepartmentService } from "../services/department.service";

@ValidatorConstraint({ name: "uniqueDepartmentValidation", async: true })
@Injectable()
export class UniqueDepartmentValidation implements ValidatorConstraintInterface {
  constructor(
    protected readonly departmentService: DepartmentService,
  ) {}

  async validate(value: number, args: ValidationArguments) {
    const departmentName: string = (args.object as any)["name"];
    if (!departmentName) {
      throw new CustomValidationException(
        "name",
        "The entity name is empty",
        HttpStatus.BAD_REQUEST,
      );
    }

    if (await this.departmentService.isExist(departmentName)){
        return false;
    }
    else
      return true;
  }

  defaultMessage(args: ValidationArguments) {
    return "The Entity name is already exist";
  }
}
