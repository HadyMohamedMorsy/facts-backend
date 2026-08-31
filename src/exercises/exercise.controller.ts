import { Body, Controller, Get, HttpCode, Param, Post, Put, Req } from "@nestjs/common";
import { BaseController } from "src/shared/base/base.controller";
import { Auth } from "src/shared/decorators/auth.decorator";
import { Roles } from "src/shared/decorators/roles.decorator";
import { AuthType } from "src/shared/enum/global-enum";
import { RelationOptions, SelectOptions } from "src/shared/interfaces/query.interface";
import { CreateExerciseDto } from "./dtos/create-exercise.dto";
import { PatchExerciseDto } from "./dtos/patch-exercise.dto";
import { Exercise } from "./exercise.entity";
import { ExerciseService } from "./exercise.service";

@Controller("exercise")
export class ExerciseController
  extends BaseController<Exercise, CreateExerciseDto, PatchExerciseDto>
  implements SelectOptions, RelationOptions
{
  constructor(protected readonly service: ExerciseService) {
    super(service);
  }

  public selectOptions(): Record<string, boolean> {
    return {
      id: true,
      content: true,
      slug: true,
      featuredImage: true,
      videoUrl: true,
      orderIndex: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    };
  }

  public getRelationOptions(): Record<string, any> {
    return {
      createdBy: { id: true, firstName: true, lastName: true, email: true },
    };
  }

  @Post("/store")
  @Roles("CEO", "TECH_SUPPORT", "STORE_MANAGER", "SUPER_ADMIN", "CONTENT_MANAGER", "SYSTEM_ADMIN")
  public async create(@Body() create: CreateExerciseDto, @Req() req: Request) {
    return await this.service.create(
      {
        createdBy: req["createdBy"],
        content: create.content,
        slug: create.slug,
        featuredImage: create.featuredImage,
        videoUrl: create.videoUrl,
        orderIndex: create.orderIndex,
        isActive: create.isActive,
      } as any,
      this.selectOptions(),
      this.getRelationOptions(),
    );
  }

  @Put("/update")
  @Roles("CEO", "TECH_SUPPORT", "STORE_MANAGER", "SUPER_ADMIN", "CONTENT_MANAGER", "SYSTEM_ADMIN")
  public async update(@Body() update: PatchExerciseDto, @Req() req: Request) {
    return await this.service.update(
      {
        id: update.id,
        createdBy: req["createdBy"],
        content: update.content,
        slug: update.slug,
        featuredImage: update.featuredImage,
        videoUrl: update.videoUrl,
        orderIndex: update.orderIndex,
        isActive: update.isActive,
      } as any,
      this.selectOptions(),
      this.getRelationOptions(),
    );
  }

  @Post("front/index")
  @HttpCode(200)
  @Auth(AuthType.None)
  async frontIndex(
    @Body()
    body: { query?: any } | { start?: number; length?: number; [k: string]: any },
  ) {
    // Supports DataView-style {start,length,...} payloads and forces pagination metadata
    if (body && typeof body === "object" && "query" in body) {
      const q = (body as any).query ?? {};
      return this.service.findFront({ query: { ...q, isPagination: "true" } });
    }

    const start = Number((body as any).start ?? 0);
    const length = Number((body as any).length ?? 12);
    const page = Number.isFinite(length) && length > 0 ? Math.floor(start / length) + 1 : 1;

    return this.service.findFront({
      query: {
        search: (body as any).search,
        filters: { isActive: true, ...((body as any).filters ?? {}) },
        select: (body as any).select,
        relations: (body as any).relations,
        sort: (body as any).sort?.field
          ? { field: (body as any).sort.field, order: (body as any).sort.order ?? "ASC" }
          : { field: "orderIndex", order: "ASC" },
        page,
        limit: Number.isFinite(length) ? length : 12,
        isPagination: "true",
      },
    });
  }

  @Get(":slug")
  @Auth(AuthType.None)
  async findBySlug(@Param("slug") slug: string) {
    return this.service.findBySlug(slug);
  }
}
