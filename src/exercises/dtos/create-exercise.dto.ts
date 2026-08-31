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

class ExerciseContentItem {
  @IsOptional()
  @IsString()
  @MaxLength(256)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(512)
  info?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  executionCues?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  commonMistakes?: string[];

  @IsNumber()
  language_id: number;
}

export class CreateExerciseDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ExerciseContentItem)
  content: Array<{
    name?: string;
    info?: string;
    description?: string;
    executionCues?: string[];
    commonMistakes?: string[];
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
  @IsString()
  @MaxLength(1024)
  videoUrl?: string;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  orderIndex?: number;

  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  isActive?: boolean;
}
