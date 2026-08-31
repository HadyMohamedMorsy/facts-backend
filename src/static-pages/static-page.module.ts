import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { FilterDateModule } from "src/shared/filters/filter-date.module";
import { StaticPageController } from "./static-page.controller";
import { StaticPage } from "./static-page.entity";
import { StaticPageService } from "./static-page.service";

@Module({
  imports: [FilterDateModule, TypeOrmModule.forFeature([StaticPage])],
  controllers: [StaticPageController],
  providers: [StaticPageService],
  exports: [StaticPageService],
})
export class StaticPageModule {}
