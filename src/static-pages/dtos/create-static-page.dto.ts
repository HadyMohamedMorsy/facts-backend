import { Type } from "class-transformer";
import {
  IsArray,
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from "class-validator";

class StaticPageContentItem {
  @IsOptional()
  @IsString()
  @MaxLength(256)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(512)
  subtitle?: string;

  @IsOptional()
  @IsString()
  body?: string;

  @IsOptional()
  @IsString()
  @MaxLength(256)
  metaTitle?: string;

  @IsOptional()
  @IsString()
  @MaxLength(512)
  metaDescription?: string;

  @IsNumber()
  language_id: number;
}

export class CreateStaticPageDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => StaticPageContentItem)
  content: Array<{
    title?: string;
    subtitle?: string;
    body?: string;
    metaTitle?: string;
    metaDescription?: string;
    language_id: number;
  }>;

  @IsString()
  @MaxLength(512)
  slug: string;

  @IsOptional()
  @IsString()
  @MaxLength(1024)
  featuredImage?: string;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  orderIndex?: number;

  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  isActive?: boolean;
}
