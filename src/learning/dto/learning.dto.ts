import { Type } from "class-transformer";
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsObject,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from "class-validator";

export class ProgressDto {
  @Type(() => Number)
  @IsInt()
  lessonId: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  position: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  length: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(120)
  watched: number;

  @IsOptional()
  @IsBoolean()
  completed?: boolean;
}

export class NoteDto {
  @Type(() => Number)
  @IsInt()
  lessonId: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  body: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  at?: number;
}

export class CommentDto {
  @Type(() => Number)
  @IsInt()
  lessonId: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  body: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  parentId?: number;
}

export class SubmitAssignmentDto {
  @IsOptional()
  @IsString()
  @MaxLength(10000)
  answer?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(5)
  @IsString({ each: true })
  files?: string[];
}

export class GradeDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  score?: number;

  @IsOptional()
  @IsObject()
  points?: Record<string, number>;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  feedback?: string;
}

export class QuizAnswersDto {
  @IsObject()
  answers: Record<string, number | string>;
}
