import { Type } from "class-transformer";
import {
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from "class-validator";
import { ACCOUNT_ROLES, Role } from "src/shared/enum/global-enum";
import { Match } from "./custom/match-password";

export class UpdateAccountDto {
  @IsOptional()
  @IsNotEmpty()
  @MaxLength(96)
  firstName?: string;

  @IsOptional()
  @MaxLength(96)
  lastName?: string;

  @IsOptional()
  @IsNotEmpty()
  @MaxLength(96)
  username?: string;

  @IsOptional()
  @Matches(/^\d{8,11}$/, { message: "Phone number must be 8 to 11 digits" })
  phoneNumber?: string;

  @IsOptional()
  @IsString()
  avatar?: string;

  @IsOptional()
  @IsDateString()
  birthOfDate?: Date;
}

export class ChangeOwnPasswordDto {
  @IsNotEmpty()
  currentPassword: string;

  @Matches(/^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*#?&])[A-Za-z\d@$!%*#?&]{8,}$/, {
    message: "Minimum eight characters, at least one letter, one number and one special character",
  })
  password: string;

  @Match("password", { message: "Password confirmation must match password" })
  password_confirmation: string;
}

export class ChangeRoleDto {
  @Type(() => Number)
  @IsInt()
  id: number;

  @IsIn(ACCOUNT_ROLES)
  role: Role;
}
