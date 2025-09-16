import { BadRequestException } from "@nestjs/common/exceptions/bad-request.exception";
import * as bcrypt from "bcrypt";

export class UtilsProvider {
  /**
   * validate text with hash
   * @param {string} password
   * @param {string} hash
   * @returns {Promise<boolean>}
   */
  static async validateHash(password: string, hash: string): Promise<boolean> {
    try {
      if (!password || !hash) {

        return Promise.resolve(false);
      }
      const result = await bcrypt.compare(password, hash);
      return result;
    } catch (e) {
      throw new BadRequestException("wrong password!");
    }
  }

  static validatePhone = (phone: string): boolean => {
    const regex = /^(?:\+88|88)?(01[3-9]\d{8})$/;
    return regex.test(String(phone).toLowerCase());
  };

  static capitalizeAndConcat = (str: string): string => {
    // Replace spaces with empty string
    str = str.replace(/\s+/g, "");
    // Strip special characters using regex
    str = str.replace(/[^\w\s]/gi, "");
    // Split the string into an array of words
    const words = str.split(" ");
    // Capitalize the first letter of each word and concatenate
    const capitalized = words
      .map((word) => word.charAt(0)?.toUpperCase() + word.slice(1))
      .join("");
    return capitalized;
  };

  /**
   * @description Converts a string with the first letter capitalized for each word
   * @param str - String
   * @returns Capitalized string
   */
  static capitalizeFirstLetter = (str: string): string => {
    const words = str?.split(' ');
    const capitalizedWords = (words||[]).map(word => {
      return word.charAt(0)?.toUpperCase() + word.slice(1).toLowerCase();
    });
    return capitalizedWords.join(' ');
  }
}
