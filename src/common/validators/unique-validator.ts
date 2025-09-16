import {
  ValidationArguments,
  ValidatorConstraintInterface,
} from "class-validator";
import {
  Connection,
  EntitySchema,
  FindOptionsWhere,
  ObjectType,
} from "typeorm";

interface UniqueValidationArguments<E> extends ValidationArguments {
  constraints: [
    ObjectType<E> | EntitySchema<E> | string,
    (
      | ((validationArguments: ValidationArguments) => FindOptionsWhere<E>)
      | keyof E
    ),
  ];
}
export abstract class UniqueValidator implements ValidatorConstraintInterface {
  protected constructor(protected readonly connection: Connection) {}

  public async validate<E>(value: string, args: UniqueValidationArguments<E>) {
 //   const [] = args.constraints;

    return true;

    //@TODO: need to check later;
    /*
		return (
			(await this.connection.getRepository(EntityClass).count({
				where:
					typeof findCondition === 'function'
						? findCondition(args)
						: {
							[findCondition || args.property]: value,
						},
			})) <= 0
		);
		*/
  }
  public defaultMessage(args: ValidationArguments) {
    const [EntityClass] = args.constraints;
    const entity = EntityClass.name || "Entity";

    return `${entity} with the same '${args.property}' already exist`;
  }
}

export const stringSplitBy = (
  str: string,
  separator: string,
  timesheetStatus?: string,
) => {
  if (str !== null) {
    const splitData = str.split(separator);
    return splitData[splitData.length - 1];
  } else if (timesheetStatus) {
    return timesheetStatus;
  } else return "";
};
