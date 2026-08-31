import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { BaseService } from "src/shared/base/base";
import { APIFeaturesService } from "src/shared/filters/filter.service";
import { ICrudService } from "src/shared/interfaces/crud-service.interface";
import { Repository } from "typeorm";
import { CreateStaticPageDto } from "./dtos/create-static-page.dto";
import { PatchStaticPageDto } from "./dtos/patch-static-page.dto";
import { StaticPage } from "./static-page.entity";

@Injectable()
export class StaticPageService
  extends BaseService<StaticPage, CreateStaticPageDto, PatchStaticPageDto>
  implements ICrudService<StaticPage, CreateStaticPageDto, PatchStaticPageDto>
{
  constructor(
    apiFeaturesService: APIFeaturesService,
    @InjectRepository(StaticPage)
    repository: Repository<StaticPage>,
  ) {
    super(repository, apiFeaturesService);
  }

  /**
   * Titles live per language inside the translatable `content` JSON and the
   * entity has no `name` column, so the base `e.name LIKE :search` cannot match.
   * Search the slug and every language's title instead.
   */
  protected override applySearch(queryBuilder: any, search?: string) {
    if (!search) return queryBuilder;

    queryBuilder.where(
      `(
        e.slug ILIKE :search
        OR EXISTS (
          SELECT 1
          FROM json_array_elements(COALESCE(e.content, '[]'::json)) AS entry
          WHERE entry->>'title' ILIKE :search
        )
      )`,
      { search: `%${search}%` },
    );

    return queryBuilder;
  }

  async findBySlug(slug: string) {
    const page = await this.repository.findOne({ where: { slug, isActive: true } });
    if (!page) {
      throw new NotFoundException(`Static page with slug '${slug}' not found`);
    }
    return { data: page };
  }
}
