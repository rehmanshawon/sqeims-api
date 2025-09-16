import { ApiProperty } from "@nestjs/swagger";
import { Exclude } from "class-transformer";
import {
  IsOptional,
  IsEmail,
  IsString,
  IsNotEmpty,
  MinLength,
  ValidateIf,
  IsStrongPassword,
  IsArray,
  IsBoolean,
  IsNumber,
} from "class-validator";
import { AbstractDto } from "../../../common/dto/abstract.dto";
import {
  Trim,
  TrimPhoneNumber,
} from "../../../common/decorators/transforms.decorator";
// import Role from '../../auth/entities/role.entity';
// import Seller from 'modules/seller/entities/seller.entity';
import { Match } from "../../../common/validators/match.decorator";
import RoleEntity from "src/modules/role/entities/role.entity";
import DepartmentEntity from "src/modules/commons/department/entities/department.entity";

export class UserDto extends AbstractDto {
  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a first name" })
  @IsString()
  firstName: string;

  @ApiProperty()
  @IsOptional({ message: "Please enter a last name" })
  @IsString()
  lastName: string;

  // @ApiPropertyOptional()
  // username: string;

  // @ApiPropertyOptional()
  // role: Role;

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a email address" })
  @IsEmail()
  email: string;

  @ApiProperty()
  @IsOptional({ message: "Please enter a phone no" })
  @IsString()
  phone: string;

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter user status true/false" })
  @IsString()
  status: boolean;

  @ApiProperty()
  @IsOptional()
  @IsArray({ each: true })
  roles: string[]; //RoleEntity[];

  @IsNotEmpty()
  roles_obj: RoleEntity[];

  @IsNotEmpty()
  departments: DepartmentEntity[];
}

export class UserCreateDto {
  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a first name" })
  @IsString()
  public firstName: string;

  @ApiProperty()
  @IsOptional({ message: "Please enter a last name" })
  @IsString()
  public lastName: string;

  // @IsOptional()
  // @ApiPropertyOptional()
  // username: string;

  @ApiProperty()
  // @ValidateIf((obj, value) => obj.hasOwnProperty('email'))
  @IsNotEmpty({ message: "Please enter a email address" })
  @IsEmail({})
  @Trim()
  public email: string;

  @ApiProperty()
  // @ValidateIf((obj, value) => obj.hasOwnProperty('phone'))
  // @IsMobilePhone('ms-MY', null, { message: 'Please enter a valid Malaysian phone number' })
  @IsOptional({ message: "Please enter a valid phone number" })
  @TrimPhoneNumber()
  @Trim()
  public phone: string;

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter user status true/false" })
  @IsBoolean()
  status: boolean;

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a password" })
  // @MinLength(8, { message: "Password must be a minimum of 8 characters" })
  @IsStrongPassword({
    minLength: 16,
    minUppercase: 1,
    minLowercase: 1,
    minNumbers: 1,
    minSymbols: 1,
  }, { message: 'Password must be at least 16 characters long and include uppercase, lowercase, number, and symbol' })
  public password: string;

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a confirm password" })
  @Match("password", { message: "Password and confirm password do not match" })
  public confirmPassword: string;

  // @ApiPropertyOptional()
  // @IsOptional()
  // @IsNumber()
  // roleId: number;

  // @Exclude()
  // role?: Role;

  @Exclude()
  isEmailVerified: boolean;

  @Exclude()
  isPhoneVerified: boolean;

  @ApiProperty({ isArray: true, type: "integer" })
  @IsNotEmpty({ message: "Please select roles" })
  public roles: number[];

  @ApiProperty({ isArray: true, type: "integer" })
  @IsNotEmpty({ message: "Please enter a entity" })
  public departments: number[];
}

export class UserUpdateDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @Trim()
  firstName?: string;

  @ApiProperty()
  @IsString()
  @IsOptional()
  @Trim()
  lastName: string;

  // @ApiPropertyOptional()
  // @IsOptional()
  // username?: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @IsEmail({})
  @Trim()
  email?: string;

  @ApiProperty()
  // @IsMobilePhone('ms-MY', null, { message: 'Please enter a valid Malaysian phone number' })
  @IsOptional()
  @TrimPhoneNumber()
  @Trim()
  phone?: string;

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter user status true/false" })
  @IsBoolean()
  status: boolean;

  // @ApiPropertyOptional()
  // @IsOptional()
  // @IsNumber()
  // roleId?: number;

  // @Exclude()
  // role?: Role;
  @ApiProperty({ isArray: true, type: "integer" })
  @IsNotEmpty({ message: "Please select roles" })
  public roles: number[];

  @ApiProperty({ isArray: true, type: "integer" })
  @IsNotEmpty({ message: "Please enter a entity" })
  // @IsNumber()
  public departments: number[];
}

export class ProfilePassDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  @IsStrongPassword()
  readonly password: string;

  @ApiProperty()
  @ValidateIf((obj) => obj.hasOwnProperty("password"))
  @IsNotEmpty({ message: "Please enter a confirm password" })
  @IsString()
  @Match("password", { message: "Password and confirm password do not match" })
  // @Equals('password')
  readonly confirmPassword: string;

  constructor(password?: string, confirmPassword?: string) {
    if (password) this.password = password;
    if (confirmPassword) this.confirmPassword = confirmPassword;
  }
}

export class UpdateProfilePassDto extends ProfilePassDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  // @MinLength(8, { message: "Password must be a minimum of 8 characters" })
  @IsStrongPassword({
    minLength: 16,
    minUppercase: 1,
    minLowercase: 1,
    minNumbers: 1,
    minSymbols: 1,
  }, { message: 'Password must be at least 16 characters long and include uppercase, lowercase, number, and symbol' })
  readonly currentPassword: string;
}

export class UsernameSetDto {
  @ApiProperty()
  @IsNotEmpty({ message: "Please enter key" })
  @IsString()
  @Trim()
  key: string;

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter value" })
  @IsString()
  @Trim()
  val: string;
}
