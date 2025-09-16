import {
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import dayjs from "dayjs";
import utc from 'dayjs/plugin/utc';
import ClassificationEntity from "src/modules/commons/sqeims-core/entities/classification.entity";

@Injectable()
export class CommonUtility {
  constructor() { }

  private static readonly selfBillingClassificationCodes: string[] = [
    "009",
    "032",
    "033",
    "034",
    "035",
    "036",
    "037",
    "045"
  ];

  private static readonly supplierTinExceptions: string[] = [
    "EI00000000010",
    "EI00000000020",
    "EI00000000030",
  ];

  private static readonly buyerTinExceptions: string[] = [
    "EI00000000010",
    "EI00000000040",
  ];

  public static validateSelfBillingInvoiceClassification(classification: ClassificationEntity) {
    if (!this.selfBillingClassificationCodes.includes(classification.classificationCode)) {
      throw new NotFoundException("Invoice is not self billing!");
    }
  }


  public static isSelfInvoiceByClassification(classificationCode: string): boolean {
    return this.selfBillingClassificationCodes.includes(classificationCode);
  }

  public static isConsolidatedInvoice(classification: ClassificationEntity) {
    if (classification && classification.classificationCode === "004")
      return true;
    return false;
  }

  public static isFromSupplierTinExceptions(tin: string) {
    return this.supplierTinExceptions.includes(tin)
  }

  public static isFromBuyerTinExceptions(tin: string) {
    return this.buyerTinExceptions.includes(tin)
  }

  public static getFormattedDate(date: string): Date {
    const formattedDate = dayjs(date, "DD-MM-YYYY hh:mm:ss").toDate();

    return formattedDate;
  }

  public static getFormattedOnlyDate(date: string): Date {
    const formattedDate = dayjs(date, "YYYY-MM-DD").toDate();

    return formattedDate;
  }

  public static convertToDBDateString(date: string) {
    return date.split("/").reverse().join("/");
  }

  /**
   * Rounds a given number to two decimal places if it's not an integer.
   * If the number is an integer, it returns the number as is without any modification.
   *
   * @param {number} num - The number to be rounded.
   * @returns {number} Returns the rounded number with two decimal places or the original integer if the input was an integer.
   */
  public static roundToTwoDecimalPlaces(num?: number | string) {
    if (!num) return 0
    if (Number.isInteger(num)) {
      return Number(num);
    } else if (typeof num === 'string' && Number.isFinite(Number(num))) {
      return parseFloat(Number(num).toFixed(2));
    } else {
      return parseFloat((num as number).toFixed(2));
    }
  }

  /**
   * Rounds the given number to the specified number of decimal places.
   *
   * @param num - The number to be rounded.
   * @param decimals - The number of decimal places.
   * @returns The rounded number.
   */
  public static roundToDecimals(num: number, decimals: number): number {
    // Check if the number is a whole number (no decimal places)
    if (Number.isInteger(num)) {
      return num;
    }

    // Calculate the multiplier for the specified number of decimal places
    const multiplier = Math.pow(10, decimals);

    // Round the number to the specified decimal places
    const roundedNum = Math.round(num * multiplier) / multiplier;

    return roundedNum;
  }



  public static generateQrCodeLink(dUUID: string, dLID: string): string {
    if (!dUUID || !dLID) {
      throw new Error("Both Invoice UUID and Invoice LID are required to generate the QR code link.");
    }
    const baseUrl: string = `https://${process.env.IRBM_VALIDATION_CHECK_URL}`;
    const encodedDUUID = encodeURIComponent(dUUID);
    const encodedDLID = encodeURIComponent(dLID);

    return `${baseUrl}/${encodedDUUID}/share/${encodedDLID}`;
  }

  /**
 * Formats a number or string into a two-digit string with leading zeros.
 *
 * @param input - The number or string to format.
 * @returns The formatted string with leading zeros.
 *
 * @throws An error if the input is not a number or a string that can be parsed into a number.
 */
  public static formatNumberString(input: number | string, limit = 2): string {
    return String(input).padStart(limit, '0')
    // const number = typeof input === 'string' ? parseInt(input) : input;
    // if (isNaN(number)) {
    //   throw new Error('Invalid input. Must be a number or a string that can be parsed into a number.');
    // }
    // return number.toString().padStart(2, '0');
  }

  public static convertToJSON(value: any) {
    if (Array.isArray(value)) return value.map(item => this.convertToJSON(item));
    else if (typeof value === 'object' && value !== null) {
      for (const key in value) {
        if (value.hasOwnProperty(key)) {
          const currentValue = (value as Record<string, unknown>)[key];
          if (typeof currentValue === 'string') {
            try { (value as Record<string, unknown>)[key] = JSON.parse(currentValue) }
            catch (e) { }
          } else (value as Record<string, unknown>)[key] = this.convertToJSON(currentValue);
        }
      }
    }
    return value;
  }
  /**
 * Converts a numeric input to a string with leading zero if necessary.
 *
 * @param {number|string} input - The input value to convert.
 * @returns {string} The converted string value.
 */
  public static numericStringId(input: number | string): string {
    let number = String(input)

    if (number.length <= 1 && /^\d$/.test(number)) {
      number = `0${number}`
    }
    return number
  }

  public static isWithinLast72Hours(date: Date | string): boolean {
    dayjs.extend(utc); // Enable UTC support

    const now = dayjs().utc(); // Current time in UTC
    const inputDateTime = dayjs.utc(date); // Input date converted to UTC
  
    if (!inputDateTime.isValid()) {
      throw new Error('Invalid date provided.');
    }
  
    const seventyTwoHoursAgo = now.subtract(72, 'hour'); // 72 hours ago in UTC
  
    // console.log("====================");
    // console.log("DATA:", date);
    // console.log("Input DateTime (UTC):", inputDateTime.format());
    // console.log("72 Hours Ago (UTC):", seventyTwoHoursAgo.format());
    // console.log("Now (UTC):", now.format());
    // console.log("Now :", new Date());
    // console.log(inputDateTime.isAfter(seventyTwoHoursAgo))
    // console.log(inputDateTime.isBefore(now))
  
    // Check if the date is between 72 hours ago and now in UTC
    return (inputDateTime.isAfter(seventyTwoHoursAgo) && inputDateTime.isBefore(now));
  }
  
  

  public static getGMT8Time(): string {
    const date = new Date();

    // Get the UTC time and add 8 hours to get GMT+8
    const gmt8Date = new Date(date.getTime() + 7 * 60 * 60 * 1000);

    // Custom format: YYYY-MM-DD HH:mm:ss
    const year = gmt8Date.getUTCFullYear();
    const month = String(gmt8Date.getUTCMonth() + 1).padStart(2, '0'); // Months are 0-based
    const day = String(gmt8Date.getUTCDate()).padStart(2, '0');
    const hours = String(gmt8Date.getUTCHours()).padStart(2, '0');
    const minutes = String(gmt8Date.getUTCMinutes()).padStart(2, '0');
    const seconds = String(gmt8Date.getUTCSeconds()).padStart(2, '0');

    return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}Z`;
  }



  // get leaf value from nested object
  public static getLeafPathValue(obj: any, path: string | object): any {

    if (!path) return "";
    let currentValue = obj;
    if (typeof (path) === "string") {

      // Split the path into individual keys
      const keys = path?.split('.');
      // Recursively navigate through the keys to reach the target property
      for (const key of keys) {
        if (currentValue && currentValue.hasOwnProperty(key)) {
          currentValue = currentValue[key];
        } else {
          // If a key does not exist in the object, return null
          return "";
        }
      }

    } else if (typeof (path) === "object") {

      currentValue = findValueFromObjectPath(obj, path);
    }


    return currentValue;
  }
}

// find value for add operation
function findValueForCaseAdd(objData: any, pathData: any): any {

  let sum = 0;
  const keysAddArray = pathData?.add;
  let currentValue = objData;

  // if keysAdd is not an array
  if (!Array.isArray(keysAddArray)) return 0;

  // if keyAdd is an array so if it's length less then 1 should return empty
  if (keysAddArray?.length < 1) return 0;

  // Recursively navigate through the keys to reach the target property
  for (const path of keysAddArray) {

    // Split the path into individual keys
    const keys = path?.split('.');


    // Iterate over keys array with a counter to track position
    for (let item = 0; item < keys?.length; item++) {
      const key = keys[item];

      if (currentValue && currentValue.hasOwnProperty(key)) {
        currentValue = currentValue[key];


        // Check if this is the last iteration in the loop and have current value
        if (item === keys.length - 1 && Number(currentValue)) {
          sum += Number(currentValue);
          currentValue = objData;
        }

      } else {
        currentValue = objData; // Reset currentValue if key is not found
        break;
      }
    }
  }

  // Recursively navigate through the keys to reach the target property
  // for (const key of keysAddArray) {
  //   // console.log("key", key);
  //   if (currentValue && currentValue.hasOwnProperty(key)) {
  //     sum += Number(currentValue[key]);
  //     console.log("currentValue[key]", currentValue[key]);
  //   } else {
  //     // Skip this iteration if key does not exist
  //     continue;
  //   }
  // }

  return sum;

}

function findValueForCaseOr(objData: any, pathData: any): any {
  let result = "";
  let currentValue = objData;
  const keysOrArray = pathData?.or;

  // if keysOr is not an array
  if (!Array.isArray(keysOrArray)) return "";

  // if keyOr is an array so if it's length less then 1 should return empty
  if (keysOrArray?.length < 1) return "";

  // Recursively navigate through the keys to reach the target property
  for (const path of keysOrArray) {

    // Split the path into individual keys

    const keys = path?.split('.');

    // Track if the full path is found
    let pathFound = true;

    // Recursively navigate through the keys to reach the target property

    for (const key of keys) {
      if (currentValue && currentValue.hasOwnProperty(key)) {
        currentValue = currentValue[key];
      } else {
        // Set the flag to false and break out of the inner loop
        pathFound = false;
        currentValue = objData;
        break;
      }

    }
    // If the path was fully navigated without breaking, set the result
    if (pathFound && currentValue != null && currentValue !== "") {
      result = currentValue;
      break; // Exit after finding the first valid result
    }
  }

  return result;

}


function findValueForCaseDefault(objData: any, pathData: any): any {

  let result = "";
  const objKey = Object.keys(pathData || {})[0];

  // if obj Key is empty
  if (!objKey) return "";

  // extract object from main object
  const value = pathData[objKey];

  // Split the path into individual keys
  const keys = objKey?.split('.');

  // Recursively navigate through the keys to reach the target property
  for (const key of keys) {
    if (objData && objData.hasOwnProperty(key)) {
      objData = objData[key];
    } else {
      // If a key does not exist in the object, return null
      return "";
    }
  }


  objData = Array.isArray(objData) ? objData : [objData];

  const searchKey = Object.keys(value?.searchKey || {})[0];
  const searchValue = value?.searchKey[searchKey];
  const valueKey = value?.valueKey;

  result = objData
    ?.find((val) => val?.[searchKey] === searchValue)?.[valueKey];

  return result;
}


function findValueFromObjectPath(obj: any, path: object): any {

  const pathData: any = path;
  let objData = obj;
  let result = "";
  const key = Object.keys(pathData || {})[0];

  // if obj Key is empty
  if (!key) return "";

  // as of now we are not doing "subtract" and "and" operation as we are not got this types
  // of cases. we will work on future if we will get. 

  switch (key) {
    case 'add':
      result = findValueForCaseAdd(objData, pathData);
      return result;

    case 'or':
      result = findValueForCaseOr(objData, pathData);
      return result;

    default:
      result = findValueForCaseDefault(objData, pathData);
      return result;
  }

}

