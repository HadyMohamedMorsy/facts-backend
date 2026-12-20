import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Education } from "src/educations/education.entity";
import { BaseService } from "src/shared/base/base";
import { APIFeaturesService } from "src/shared/filters/filter.service";
import { ICrudService } from "src/shared/interfaces/crud-service.interface";
import { Repository, SelectQueryBuilder } from "typeorm";
import { ApplicantEducation } from "./applicant-education.entity";
import { CreateApplicantEducationDto } from "./dtos/create-applicant-education.dto";
import { PatchApplicantEducationDto } from "./dtos/patch-applicant-education.dto";

@Injectable()
export class ApplicantEducationService
  extends BaseService<ApplicantEducation, CreateApplicantEducationDto, PatchApplicantEducationDto>
  implements
    ICrudService<ApplicantEducation, CreateApplicantEducationDto, PatchApplicantEducationDto>
{
  constructor(
    apiFeaturesService: APIFeaturesService,
    @InjectRepository(ApplicantEducation)
    repository: Repository<ApplicantEducation>,
  ) {
    super(repository, apiFeaturesService);
  }

  async apply(userId: number, educationId: number) {
    const where = { createdBy: { id: userId }, education: { id: educationId } };
    const existing = await this.repository.findOne({ where });
    if (existing) return { ...existing, alreadyApplied: true };

    const education = await this.repository.manager.findOneBy(Education, { id: educationId });
    if (!education) throw new NotFoundException("Course not found");

    return this.repository.save({
      createdBy: { id: userId },
      education: { id: educationId },
      isActive: false,
    });
  }

  protected override queryRelationIndex(
    queryBuilder?: SelectQueryBuilder<ApplicantEducation>,
    filteredRecord?: any,
  ) {
    super.queryRelationIndex(queryBuilder, filteredRecord);
    if (!queryBuilder) return;

    queryBuilder
      .leftJoin("e.education", "education")
      .addSelect(["education.id", "education.content", "education.slug"]);
  }
}
