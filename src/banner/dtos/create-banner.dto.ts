import { Type } from "class-transformer";
import {
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested,
} from "class-validator";

class BannerContentItem {
  @IsString()
  @MinLength(3)
  @MaxLength(256)
  title: string;

  @IsOptional()
  @IsString()
  short_description?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  title_color?: string;

  @IsOptional()
  @IsString()
  title_size?: string;

  @IsOptional()
  @IsString()
  title_position?: string;

  @IsNumber()
  language_id: number;
}

export class CreateBannerDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BannerContentItem)
  content: Array<{
    title: string;
    short_description?: string;
    description?: string;
    title_color?: string;
    title_size?: string;
    title_position?: string;
    language_id: number;
  }>;

  @IsString()
  @IsNotEmpty()
  @MaxLength(256)
  page: string;

  @IsString()
  featuredImage: string;
}
