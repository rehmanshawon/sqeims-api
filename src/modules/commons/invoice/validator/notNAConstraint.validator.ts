import { ValidatorConstraint, ValidatorConstraintInterface, ValidationArguments } from 'class-validator';
import { Injectable } from '@nestjs/common';
import { ClassificationService } from '../../sqeims-core/services/classification.service';

@Injectable()
@ValidatorConstraint({ name: 'notNA', async: false })
export class IsNotNAConstraint implements ValidatorConstraintInterface {
  validate(value: any, args: ValidationArguments) {
    if ((value && value?.toString()?.toUpperCase() === 'NA') || value === '' || value === null || value === undefined)
      return false

    return true;
  }

  defaultMessage(args: ValidationArguments) {

    return `${args.targetName.replace('DepartmentDto', 'Entity')} ${this.dividedIntoWord(args.property)} must not be empty, null, or NA`;
  }

  dividedIntoWord(str: string): string {
    const words: string[] = str.split(/(?=[A-Z])/);
    const formattedWords: string[] = words.map((word, index) => word.toLowerCase());
    const capitalizedWords: string[] = formattedWords.map(word => word.charAt(0)?.toUpperCase() + word.slice(1));

    return capitalizedWords.join(' ');
  }
}
