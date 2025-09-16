import { Transform } from "class-transformer";
import { castArray, isNil, trim } from "lodash";

/**
 * @description trim spaces from start and end, replace multiple spaces with one.
 * @example
 * @ApiProperty()
 * @IsString()
 * @Trim()
 * name: string;
 * @returns PropertyDecorator
 * @constructor
 */
export function Trim(): PropertyDecorator {
  return Transform((params) => {
    const value = params.value;
    if (Array.isArray(value)) {
      return value.map((v) => trim(v).replace(/\s\s+/g, " "));
    }
    return trim(value).replace(/\s\s+/g, " ");
  });
}

export function TrimPhoneNumber(): PropertyDecorator {
  return Transform((params) => {
    const value = params.value.trim();
    if (value.length == 14) {
      const code = value.substring(0, 3);
      if (code && code === "+88") {
        return value.substring(3, value.length);
      }
    }
    return value;
  });
}

/**
 * @description convert string or number to integer
 * @example
 * @IsNumber()
 * @ToInt()
 * name: number;
 * @returns {(target: any, key: string) => void}
 * @constructor
 */
export function ToInt(): PropertyDecorator {
  return Transform(
    (params) => {
      const value = params.value;
      return Number.parseInt(value, 10);
    },
    { toClassOnly: true },
  );
}

export function ToBoolean(): PropertyDecorator {
  return Transform(
    (params) => {
      let value = params.value;
      if (typeof value === "string") {
        value = value.toLowerCase() === "true";
      }
      console.log("vlaues", value);
      console.log("Boolean(value)", Boolean(value));

      return Boolean(value);
    },
    { toClassOnly: true },
  );
}
/**
 * @description transforms to array, specially for query params
 * @example
 * @IsNumber()
 * @ToArray()
 * name: number;
 * @constructor
 */
export function ToArray(): PropertyDecorator {
  return Transform(
    (params) => {
      const value = params.value;
      if (isNil(value)) {
        return [];
      }
      return castArray(value);
    },
    { toClassOnly: true },
  );
}

// If a number string is valid with max 2 decimal places and may have '%' symbol, transform it to decimal
export function TransformValidNumStringToDecimal(): PropertyDecorator {
  return Transform(
    (params) => {
      let value = params.value;
      if (typeof value === 'string') {
        const isValidNumberFormat = /^[-+]?\d+\.?\d{0,2}%?$/.test(value);

        if(isValidNumberFormat) {
          const numberValue = parseFloat(value.replace('%', ''));
          if(!isNaN(numberValue)) {
            if(value.endsWith('%')) {
              const convertedDecimal = Number((numberValue / 100).toFixed(2));
              return convertedDecimal;
            }
            return numberValue;
          }
        }
      }
      return value;
    },
    { toClassOnly: true },
  );
}
