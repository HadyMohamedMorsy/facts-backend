import { PartialType } from "@nestjs/swagger";
import { Type } from "class-transformer";
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from "class-validator";
import { User } from "src/users/user.entity";

class AnnouncementContent {
  @IsString()
  @IsNotEmpty()
  @MaxLength(256)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @Type(() => Number)
  @IsInt()
  language_id: number;
}

export class CreateAnnouncementDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => AnnouncementContent)
  content: AnnouncementContent[];

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  createdBy: User;
}

export class UpdateAnnouncementDto extends PartialType(CreateAnnouncementDto) {
  @Type(() => Number)
  @IsInt()
  id: number;
}
