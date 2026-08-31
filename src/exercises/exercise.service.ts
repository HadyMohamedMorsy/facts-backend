import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { BaseService } from "src/shared/base/base";
import { APIFeaturesService } from "src/shared/filters/filter.service";
import { ICrudService } from "src/shared/interfaces/crud-service.interface";
import { Repository } from "typeorm";
import { CreateExerciseDto } from "./dtos/create-exercise.dto";
import { PatchExerciseDto } from "./dtos/patch-exercise.dto";
import { Exercise } from "./exercise.entity";

@Injectable()
export class ExerciseService
  extends BaseService<Exercise, CreateExerciseDto, PatchExerciseDto>
  implements ICrudService<Exercise, CreateExerciseDto, PatchExerciseDto>
{
  constructor(
    apiFeaturesService: APIFeaturesService,
    @InjectRepository(Exercise)
    repository: Repository<Exercise>,
  ) {
    super(repository, apiFeaturesService);
  }

  /**
   * Names live per language inside the translatable `content` JSON and the
   * entity has no `name` column, so the base `e.name LIKE :search` cannot match.
   * Search the slug and every language's name instead.
   */
  protected override applySearch(queryBuilder: any, search?: string) {
    if (!search) return queryBuilder;

    queryBuilder.where(
      `(
        e.slug ILIKE :search
        OR EXISTS (
          SELECT 1
          FROM json_array_elements(COALESCE(e.content, '[]'::json)) AS entry
          WHERE entry->>'name' ILIKE :search
        )
      )`,
      { search: `%${search}%` },
    );

    return queryBuilder;
  }

  async findBySlug(slug: string) {
    const exercise = await this.repository.findOne({ where: { slug } });
    if (!exercise) {
      throw new NotFoundException(`Exercise with slug '${slug}' not found`);
    }
    return { data: exercise };
  }
}
