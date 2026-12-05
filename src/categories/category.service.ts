import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { BaseService } from "src/shared/base/base";
import { CategoryType } from "src/shared/enum/global-enum";
import { APIFeaturesService } from "src/shared/filters/filter.service";
import { ICrudService } from "src/shared/interfaces/crud-service.interface";
import { Repository } from "typeorm";
import { Category } from "./category.entity";
import { CategoryDto } from "./dtos/create.dto";
import { PatchCategoryDto } from "./dtos/patch.dto";

@Injectable()
export class CategoryService
  extends BaseService<Category, CategoryDto, PatchCategoryDto>
  implements ICrudService<Category, CategoryDto, PatchCategoryDto>
{
  constructor(
    apiFeaturesService: APIFeaturesService,
    @InjectRepository(Category)
    repository: Repository<Category>,
  ) {
    super(repository, apiFeaturesService);
  }

  /**
   * Unlinks the category from its blogs, then deletes it. Magazines link to
   * categories through a join table that cascades on delete, so they need no
   * step here; the magazines themselves are kept either way.
   */
  override async delete({ id }: any) {
    const category = await this.repository.findOne({
      where: { id },
      relations: ["blogs"],
    });

    if (!category) {
      throw new NotFoundException("Category not found");
    }

    if (category.blogs?.length) {
      await this.repository
        .createQueryBuilder()
        .relation(Category, "blogs")
        .of(category)
        .remove(category.blogs);
    }

    await this.repository.remove(category);
    return { deleted: true, id };
  }

  async getParentCategories() {
    const categories = await this.repository.find({
      where: {
        categoryType: CategoryType.BLOG,
      },
      select: {
        id: true,
        content: true,
        slug: true,
        image: true,
        categoryType: true,
      },
      relations: ["blogs"],
    });

    const result = categories.map(category => {
      const blogCount = category.blogs
        ? category.blogs.filter(blog => blog.isPublished === true).length
        : 0;
      const { blogs, ...categoryData } = category;
      return {
        ...categoryData,
        blogCount,
      };
    });

    return {
      data: result,
      total: result.length,
    };
  }
}
