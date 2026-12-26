import { Body, Controller, Get, Post, Put, Req } from "@nestjs/common";
import { BaseController } from "src/shared/base/base.controller";
import { Roles } from "src/shared/decorators/roles.decorator";
import { RelationOptions, SelectOptions } from "src/shared/interfaces/query.interface";
import { CreateAnnouncementDto, UpdateAnnouncementDto } from "./announcement.dto";
import { Announcement } from "./announcement.entity";
import { AnnouncementService } from "./announcement.service";

@Controller("announcement")
export class AnnouncementController
  extends BaseController<Announcement, CreateAnnouncementDto, UpdateAnnouncementDto>
  implements SelectOptions, RelationOptions
{
  constructor(protected readonly service: AnnouncementService) {
    super(service);
  }

  public selectOptions(): Record<string, boolean> {
    return { id: true, content: true, isActive: true, createdAt: true, updatedAt: true };
  }

  public getRelationOptions(): Record<string, any> {
    return { createdBy: { id: true, firstName: true, lastName: true, email: true } };
  }

  @Get("latest")
  async latest() {
    return { data: await this.service.latest() };
  }

  @Post("/store")
  @Roles("CEO", "TECH_SUPPORT", "STORE_MANAGER", "SUPER_ADMIN", "CONTENT_MANAGER", "SYSTEM_ADMIN")
  async create(@Body() { content, isActive }: CreateAnnouncementDto, @Req() req: Request) {
    return this.service.create(
      { content, isActive, createdBy: req["createdBy"] },
      this.selectOptions(),
      this.getRelationOptions(),
    );
  }

  @Put("/update")
  @Roles("CEO", "TECH_SUPPORT", "STORE_MANAGER", "SUPER_ADMIN", "CONTENT_MANAGER", "SYSTEM_ADMIN")
  async update(@Body() { id, content, isActive }: UpdateAnnouncementDto, @Req() req: Request) {
    return this.service.update(
      { id, content, isActive, createdBy: req["createdBy"] },
      this.selectOptions(),
      this.getRelationOptions(),
    );
  }
}
