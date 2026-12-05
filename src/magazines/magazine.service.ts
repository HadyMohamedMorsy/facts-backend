import { Injectable, NotFoundException, BadRequestException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { BaseService } from "src/shared/base/base";
import { APIFeaturesService } from "src/shared/filters/filter.service";
import { ICrudService } from "src/shared/interfaces/crud-service.interface";
import { Repository } from "typeorm";
import { Blog } from "src/blogs/blog.entity";
import { Magazine } from "./magazine.entity";
import { CreateMagazineDto } from "./dto/create-magazine.dto";
import { PatchMagazineDto } from "./dto/patch-magazine.dto";
import { BlogsService } from "src/blogs/blog.service";

@Injectable()
export class MagazineService
  extends BaseService<Magazine, CreateMagazineDto, PatchMagazineDto>
  implements ICrudService<Magazine, CreateMagazineDto, PatchMagazineDto>
{
  constructor(
    apiFeaturesService: APIFeaturesService,
    @InjectRepository(Magazine)
    repository: Repository<Magazine>,
    @InjectRepository(Blog)
    private readonly blogRepository: Repository<Blog>,
    private readonly blogService: BlogsService,
  ) {
    super(repository, apiFeaturesService);
  }

  /**
   * Magazine has no `name` column — titles live per language inside the
   * translatable `content` JSON — so the base `e.name LIKE :search` cannot
   * match anything here. Search the slug and every language's title instead.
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

  /**
   * `categories` is a ManyToMany, so the base implementation's `e.categoryId = ?`
   * looks for a column the magazine table does not have. Filter through the
   * relation and let every other key fall through to the base behaviour.
   */
  protected override applyFilters(
    queryBuilder: any,
    filters?: Record<string, any>,
    customFilters?: Record<string, any>,
  ) {
    if (!filters) return super.applyFilters(queryBuilder, filters, customFilters);

    const { categoryId, publicationYear, ...columnFilters } = filters;

    const year = Number(publicationYear);
    if (Number.isInteger(year) && year > 0) {
      // half-open range rather than EXTRACT(YEAR ...), so an index on
      // publication_date can still be used
      queryBuilder.andWhere(
        "e.publicationDate >= :yearStart AND e.publicationDate < :yearEnd",
        { yearStart: `${year}-01-01`, yearEnd: `${year + 1}-01-01` },
      );
    }

    const categoryIds = (Array.isArray(categoryId) ? categoryId : [categoryId])
      .map(Number)
      .filter(id => Number.isFinite(id) && id > 0);

    if (categoryIds.length) {
      // inner join, not a raw junction-table query: TypeORM already knows the
      // join table, and its count uses COUNT(DISTINCT id) so rows stay unique
      queryBuilder.innerJoin(
        "e.categories",
        "filterCategory",
        "filterCategory.id IN (:...categoryIds)",
        { categoryIds },
      );
    }

    return super.applyFilters(queryBuilder, columnFilters, customFilters);
  }

  /**
   * The years that have at least one issue, newest first, for the year filter
   * on the magazine page. Same rows the listing shows, so every year offered
   * matches something.
   */
  async getPublicationYears() {
    const rows: { year: string | number }[] = await this.repository
      .createQueryBuilder("e")
      .select("DISTINCT EXTRACT(YEAR FROM e.publicationDate)::int", "year")
      .where("e.publicationDate IS NOT NULL")
      .orderBy("year", "DESC")
      .getRawMany();
    return { data: rows.map(row => Number(row.year)) };
  }

  async findBySlug(slug: string) {
    const magazine = await this.repository.findOne({
      where: { slug },
      relations: ["categories"],
    });
    if (!magazine) {
      throw new NotFoundException(`Magazine with slug '${slug}' not found`);
    }
    return { data: magazine };
  }

  override async delete(id: number) {
    const magazine = await this.repository.findOne({
      where: { id },
      relations: ["blogs"],
    });
    if (magazine?.blogs && magazine.blogs.length > 0) {
      for (const blog of magazine.blogs) {
        await this.blogService.delete(blog.id);
      }
    }
    return super.delete(id);
  }

  async findBySlugWithPaginatedBlogs(filter: {
    filters?: { slug?: string };
    length?: number;
    start?: number;
  }) {
    const slug = filter.filters?.slug;
    if (!slug) {
      throw new BadRequestException("Missing slug in filters");
    }
    const magazine = await this.repository.findOne({ where: { slug } });
    if (!magazine) {
      throw new NotFoundException(`Magazine with slug '${slug}' not found`);
    }
    const length = Math.min(Math.max(+(filter.length ?? 10), 1), 100);
    const start = Math.max(+(filter.start ?? 0), 0);
    const [data, totalRecords] = await this.blogRepository
      .createQueryBuilder("e")
      .where("e.magazineId = :magazineId", { magazineId: magazine.id })
      .leftJoin("e.categories", "categories")
      .addSelect(["categories.id", "categories.content", "categories.slug"])
      .leftJoin("e.createdBy", "createdBy")
      .addSelect(["createdBy.id", "createdBy.firstName", "createdBy.lastName"])
      .orderBy("e.createdAt", "DESC")
      .skip(start)
      .take(length)
      .getManyAndCount();
    return {
      data,
      recordsFiltered: data.length,
      totalRecords,
    };
  }
}
