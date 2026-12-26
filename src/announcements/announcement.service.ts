import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { BaseService } from "src/shared/base/base";
import { APIFeaturesService } from "src/shared/filters/filter.service";
import { ICrudService } from "src/shared/interfaces/crud-service.interface";
import { Repository } from "typeorm";
import { CreateAnnouncementDto, UpdateAnnouncementDto } from "./announcement.dto";
import { Announcement } from "./announcement.entity";

@Injectable()
export class AnnouncementService
  extends BaseService<Announcement, CreateAnnouncementDto, UpdateAnnouncementDto>
  implements ICrudService<Announcement, CreateAnnouncementDto, UpdateAnnouncementDto>
{
  constructor(
    apiFeaturesService: APIFeaturesService,
    @InjectRepository(Announcement) protected readonly repository: Repository<Announcement>,
  ) {
    super(repository, apiFeaturesService);
  }

  latest() {
    return this.repository.find({
      where: { isActive: true },
      select: { id: true, content: true, createdAt: true },
      order: { createdAt: "DESC" },
      take: 50,
    });
  }
}
