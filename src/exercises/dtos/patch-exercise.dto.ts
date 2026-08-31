import { PartialType } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsInt, IsNotEmpty } from "class-validator";
import { CreateExerciseDto } from "./create-exercise.dto";

export class PatchExerciseDto extends PartialType(CreateExerciseDto) {
  @IsInt()
  @Type(() => Number)
  @IsNotEmpty()
  id: number;
}
