import {
    ValidatorConstraint,
    ValidatorConstraintInterface,
    ValidationArguments,
  } from 'class-validator';
  
  @ValidatorConstraint({ async: false })
  export class IsEndDateAfterStartDateConstraint implements ValidatorConstraintInterface {
    validate(billingEndDate: any, args: ValidationArguments): boolean {
      const { object } = args;
      const billingStartDate = (object as any).billingStartDate;
  
      if (!billingStartDate || !billingEndDate)  return true; 
      else return !(new Date(billingEndDate).getTime() < new Date(billingStartDate).getTime());
    }
  
    defaultMessage(args: ValidationArguments): string {
      return 'Billing end date should be after the billing start date';
    }
  }
  