import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from "class-validator";
import { Match } from "src/users/dtos/custom/match-password";

export class RegisterDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(96)
  firstName: string;

  @IsString()
  @IsOptional()
  @MaxLength(96)
  lastName?: string;

  @IsString()
  @IsOptional()
  birthOfDate?: string;

  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(96)
  username: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/^\d{8,11}$/, { message: "Phone number must be 8 to 11 digits" })
  phoneNumber: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  @MaxLength(96)
  @Matches(/^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*#?&])[A-Za-z\d@$!%*#?&]{8,}$/, {
    message: "Minimum eight characters, at least one letter, one number and one special character",
  })
  password: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  @MaxLength(96)
  @Matches(/^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*#?&])[A-Za-z\d@$!%*#?&]{8,}$/, {
    message: "Minimum eight characters, at least one letter, one number and one special character",
  })
  @Match("password", { message: "Password confirmation must match password" })
  password_confirmation: string;
}
