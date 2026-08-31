import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { FilterDateModule } from "src/shared/filters/filter-date.module";
import { ExerciseController } from "./exercise.controller";
import { Exercise } from "./exercise.entity";
import { ExerciseService } from "./exercise.service";

@Module({
  imports: [FilterDateModule, TypeOrmModule.forFeature([Exercise])],
  controllers: [ExerciseController],
  providers: [ExerciseService],
  exports: [ExerciseService],
})
export class ExerciseModule {}
