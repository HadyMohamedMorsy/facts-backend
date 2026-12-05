import { Body, Controller, Get, HttpCode, Param, Post, Put, Req } from "@nestjs/common";
import { BaseController } from "src/shared/base/base.controller";
import { Auth } from "src/shared/decorators/auth.decorator";
import { Roles } from "src/shared/decorators/roles.decorator";
import { AuthType } from "src/shared/enum/global-enum";
import { RelationOptions, SelectOptions } from "src/shared/interfaces/query.interface";
import { Magazine } from "./magazine.entity";
import { MagazineService } from "./magazine.service";
import { CreateMagazineDto } from "./dto/create-magazine.dto";
import { PatchMagazineDto } from "./dto/patch-magazine.dto";

@Controller("magazine")
export class MagazineController
  extends BaseController<Magazine, CreateMagazineDto, PatchMagazineDto>
  implements SelectOptions, RelationOptions
{
  constructor(protected readonly service: MagazineService) {
    super(service);
  }

  public selectOptions(): Record<string, boolean> {
    return {
      id: true,
      content: true,
      slug: true,
      featuredImage: true,
      publicationDate: true,
      attachments: true,
      orderIndex: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    };
  }

  public getRelationOptions(): Record<string, any> {
    return {
      createdBy: { id: true, firstName: true, lastName: true, email: true },
      categories: { id: true, content: true, slug: true },
    };
  }

  @Post("/store")
  @Roles("CEO", "TECH_SUPPORT", "STORE_MANAGER", "SUPER_ADMIN", "CONTENT_MANAGER", "SYSTEM_ADMIN")
  public async create(@Body() create: CreateMagazineDto, @Req() req: Request) {
    return await this.service.create(
      {
        createdBy: req["createdBy"],
        categories: req["categories"],
        content: create.content,
        slug: create.slug,
        featuredImage: create.featuredImage,
        publicationDate: create.publicationDate,
        attachments: create.attachments,
        orderIndex: create.orderIndex,
      },
      this.selectOptions(),
      this.getRelationOptions(),
    );
  }

  @Put("/update")
  @Roles("CEO", "TECH_SUPPORT", "STORE_MANAGER", "SUPER_ADMIN", "CONTENT_MANAGER", "SYSTEM_ADMIN")
  public async update(@Body() update: PatchMagazineDto, @Req() req: Request) {
    return await this.service.update(
      {
        id: update.id,
        createdBy: req["createdBy"],
        categories: req["categories"],
        content: update.content,
        slug: update.slug,
        featuredImage: update.featuredImage,
        publicationDate: update.publicationDate,
        attachments: update.attachments,
        orderIndex: update.orderIndex,
      },
      this.selectOptions(),
      this.getRelationOptions(),
    );
  }

  // declared before ":slug", which would otherwise take "years" as a slug
  @Get("years")
  @Auth(AuthType.None)
  async publicationYears() {
    return this.service.getPublicationYears();
  }

  @Get(":slug")
  @Auth(AuthType.None)
  async findBySlug(@Param("slug") slug: string) {
    return this.service.findBySlug(slug);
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
    const length = Number((body as any).length ?? 10);
    const page = Number.isFinite(length) && length > 0 ? Math.floor(start / length) + 1 : 1;

    return this.service.findFront({
      query: {
        search: (body as any).search,
        filters: (body as any).filters,
        select: (body as any).select,
        relations: (body as any).relations,
        sort: (body as any).sort?.field
          ? { field: (body as any).sort.field, order: (body as any).sort.order ?? "ASC" }
          : undefined,
        page,
        limit: Number.isFinite(length) ? length : 10,
        isPagination: "true",
      },
    });
  }

  @Post("magazines/blogs")
  @Auth(AuthType.None)
  async slugWithBlogs(
    @Body() filter: { filters?: { slug?: string }; length?: number; start?: number },
  ) {
    return this.service.findBySlugWithPaginatedBlogs(filter);
  }
}
