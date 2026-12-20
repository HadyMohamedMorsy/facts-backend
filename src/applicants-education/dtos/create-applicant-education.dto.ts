import { Type } from "class-transformer";
import { IsBoolean, IsInt, IsNotEmpty, IsNumber, IsOptional, Min } from "class-validator";
import { Education } from "src/educations/education.entity";

export class CreateApplicantEducationDto {
  @IsInt()
  @Type(() => Number)
  @IsNotEmpty()
  createdBy: number;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  amountPaid?: number | null;

  education: Education;
}
