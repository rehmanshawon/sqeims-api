import { ValidatorConstraint, ValidatorConstraintInterface, ValidationArguments,registerDecorator, ValidationOptions } from 'class-validator';
import { Injectable } from '@nestjs/common';
import { EntityTarget, EntityManager } from 'typeorm';


@Injectable()
@ValidatorConstraint({ async: true })
export class IsUniqueConstraint implements ValidatorConstraintInterface {
    constructor(private readonly entityManager: EntityManager) {}

    async validate(value: any, args: ValidationArguments): Promise<boolean> {
        const [EntityClass, findCondition = args.property] = args.constraints;
        const repository = this.entityManager.getRepository(EntityClass);
        const entity = await repository.findOne({ where: { [findCondition]: value } });
        return !entity; // Validation passes if no entity found
    }

    defaultMessage(args: ValidationArguments): string {
        return `${args.property} is already in use.`;
    }
}


export function IsUnique(entity: EntityTarget<any>, property?: string, validationOptions?: ValidationOptions) {
    return function (object: Object, propertyName: string) {
        registerDecorator({
            target: object.constructor,
            propertyName: propertyName,
            options: validationOptions,
            constraints: [entity, property || propertyName],
            validator: IsUniqueConstraint,
        });
    };
}

