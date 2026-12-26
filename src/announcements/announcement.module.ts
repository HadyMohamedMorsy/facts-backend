import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { FilterDateModule } from "src/shared/filters/filter-date.module";
import { AnnouncementController } from "./announcement.controller";
import { Announcement } from "./announcement.entity";
import { AnnouncementService } from "./announcement.service";

@Module({
  imports: [FilterDateModule, TypeOrmModule.forFeature([Announcement])],
  controllers: [AnnouncementController],
  providers: [AnnouncementService],
})
export class AnnouncementModule {}
