import { Type } from "class-transformer";
import { IsInt } from "class-validator";

export class ApplyDto {
  @Type(() => Number)
  @IsInt()
  educationId: number;
}
