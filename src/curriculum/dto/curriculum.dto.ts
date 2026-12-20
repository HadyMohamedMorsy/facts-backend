import { Type } from "class-transformer";
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from "class-validator";
import { LESSON_TYPES, LessonType } from "../lesson.entity";

class QuestionDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  id: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  text: string;

  @IsIn(["choice", "text"])
  type: "choice" | "text";

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @MaxLength(500, { each: true })
  options?: string[] | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  correct?: number | null;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  points: number;
}

class ContentDto {
  @IsNotEmpty()
  @MaxLength(256)
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @Type(() => Number)
  @IsInt()
  language_id: number;
}

export class SectionDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  id?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  educationId?: number;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ContentDto)
  content: ContentDto[];
}

export class LessonDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  id?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  sectionId?: number;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ContentDto)
  content: ContentDto[];

  @IsOptional()
  @Matches(/^https:\/\/(www\.|player\.)?vimeo\.com\/.+/, { message: "Use a Vimeo link" })
  videoUrl?: string | null;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  attachments?: string[] | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  duration?: number | null;

  @IsOptional()
  @IsIn(LESSON_TYPES)
  type?: LessonType;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  maxScore?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  passScore?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  maxAttempts?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(365)
  dueDays?: number | null;

  @IsOptional()
  @IsBoolean()
  allowLate?: boolean;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => QuestionDto)
  questions?: QuestionDto[] | null;

  @IsOptional()
  @IsBoolean()
  isPreview?: boolean;

  @IsOptional()
  @IsBoolean()
  readFirst?: boolean;
}

export class ReorderDto {
  @IsIn(["section", "lesson"])
  type: "section" | "lesson";

  @IsArray()
  @Type(() => Number)
  @IsInt({ each: true })
  ids: number[];
}

export class InstructorsDto {
  @Type(() => Number)
  @IsInt()
  educationId: number;

  @IsArray()
  @Type(() => Number)
  @IsInt({ each: true })
  instructorIds: number[];
}
