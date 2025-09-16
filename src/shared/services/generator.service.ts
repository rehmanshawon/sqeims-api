import { Injectable } from "@nestjs/common";
import { v1 as uuid } from "uuid";
import * as bcrypt from "bcrypt";
import { createCipheriv, createDecipheriv, scrypt } from "crypto";
import { promisify } from "util";
import { HelperConfigService } from "./helper-config.service";

@Injectable()
export class GeneratorService {
  constructor(private readonly helperConfigService: HelperConfigService) {}

  public static uuid(): string {
    return uuid();
  }

  // public fileName(ext: string): string {
  // 	return this.uuid() + '.' + ext;
  // }

  /**
   * generate hash from password or string
   * @param {string} password
   * @returns {string}
   */
  static async generateHash(password: string): Promise<string> {
    const saltRounds = 10;
    const hash = await bcrypt.hash(password, saltRounds);
    return hash;
  }

  /**
   * generate random string
   * @param length
   */
  static generateRandomString(length: number): string {
    return Math.random()
      .toString(36)
      .replace(/[^\dA-Za-z]+/g, "")
      .slice(0, Math.max(0, length));
  }

  /**
   * generate slug
   * @param title
   */
  static generateSlug(title: string): string {
    let slug = title
      .toString()
      .toLowerCase()
      .replace(/\s+/g, "-") // Replace spaces with -
      .replace(
        /['"<>@+?.,\/#!$%\^&\*;:{}=\_`~()©®℗™℃℉§‡⁑⁂‰⁈‱⁒⁍⁌ª⁊^µ♪※¸¶±é½]/g,
        "-",
      )
      .replace(/\-\-+/g, "-") // Replace multiple - with single -
      .replace(/^-+/, "") // Trim - from start of text
      .replace(/-+$/, ""); // Trim - from end of text

    slug = slug + "-" + String(Date.now());
    return slug;
  }

  /**
   * generate random number
   * @param length
   */
  static generateRandomNumber(length: number): number {
    const [a, b] = [10 ** (length - 1), 10 ** (length - 1) * length];
    return Math.floor(a + Math.random() * b);
  }

  /**
   * generate random number
   * @param min
   * @param max
   */
  static generateNumberByRange(min: number, max: number): number {
    return Math.random() * (max - min) + min;
  }

  /**
   * generate encypted user token
   * @param {string} textToEncrypt
   * @returns {string}
   */
  public async encryptUserToken(textToEncrypt: string): Promise<object> {
    const alg = this.helperConfigService.getString("ENCRYPT_ALGORITHM");
    const password = this.helperConfigService.getString("ENCRYPT_SECRET_PASS");
    // const iv = randomBytes(this.helperConfigService.getNumber('ENCRYPT_RAND_LEN'));
    // const iv = Buffer.from('df1fab83ade64a836cf0fb6aa8bc9876', 'hex');
    const iv = Buffer.from(
      this.helperConfigService.getString("ENCRYPT_SECRET_KEY"),
      "hex",
    );
    // console.log('>>>VVVV',alg,password);

    // The key length is dependent on the algorithm.
    // In this case for aes256, it is 32 bytes.
    const key = (await promisify(scrypt)(password, "salt", 32)) as Buffer;
    const cipher = createCipheriv(alg, key, iv);

    const encryptedText = Buffer.concat([
      cipher.update(textToEncrypt),
      cipher.final(),
    ]);

    return {
      iv: iv.toString("hex"),
      key: key.toString("hex"),
      token: encryptedText.toString("hex"),
    };
  }

  /**
   * generate decypted user token
   * @param {string} encryptedText
   * @returns {string}
   */
  async decryptUserToken(
    encryptedText: string,
    ivCode: string,
  ): Promise<string> {
    const alg = this.helperConfigService.getString("ENCRYPT_ALGORITHM");
    const password = this.helperConfigService.getString("ENCRYPT_SECRET_PASS");

    const iv = Buffer.from(ivCode, "hex");
    // let key2 = Buffer.from(key.toString('hex'), 'hex');
    const key = (await promisify(scrypt)(password, "salt", 32)) as Buffer; //key.toString('hex');
    const encryptedText2 = Buffer.from(encryptedText, "hex");

    const decipher = createDecipheriv(alg, key, iv);
    const decrypted = Buffer.concat([
      decipher.update(encryptedText2),
      decipher.final(),
    ]);
    return decrypted.toString("utf8");
  }
}
