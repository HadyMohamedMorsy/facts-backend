import { PartialType } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsInt, IsNotEmpty } from "class-validator";
import { CreateStaticPageDto } from "./create-static-page.dto";

export class PatchStaticPageDto extends PartialType(CreateStaticPageDto) {
  @IsInt()
  @Type(() => Number)
  @IsNotEmpty()
  id: number;
}
