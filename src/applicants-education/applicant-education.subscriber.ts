import { Injectable } from "@nestjs/common";
import { Education } from "src/educations/education.entity";
import {
  DataSource,
  EntityManager,
  EntitySubscriberInterface,
  InsertEvent,
  UpdateEvent,
} from "typeorm";
import { ApplicantEducation } from "./applicant-education.entity";

@Injectable()
export class ApplicantEducationSubscriber implements EntitySubscriberInterface<ApplicantEducation> {
  constructor(dataSource: DataSource) {
    dataSource.subscribers.push(this);
  }

  listenTo() {
    return ApplicantEducation;
  }

  async beforeInsert({ entity, manager }: InsertEvent<ApplicantEducation>) {
    if (entity?.isActive !== true) return;
    entity.activatedAt ??= new Date();
    entity.amountPaid ??= await priceOf(manager, entity.education?.id);
  }

  async beforeUpdate({ entity, databaseEntity, manager }: UpdateEvent<ApplicantEducation>) {
    if (entity?.isActive !== true) return;
    if (databaseEntity) {
      if (!databaseEntity.activatedAt) entity.activatedAt = new Date();
      if (entity.amountPaid == null && databaseEntity.amountPaid == null) {
        entity.amountPaid = await priceOf(
          manager,
          entity.education?.id ?? databaseEntity.education?.id,
        );
      }
      return;
    }
    entity.activatedAt = (() => `COALESCE("activated_at", now())`) as any;
    if (entity.amountPaid == null) {
      entity.amountPaid = (() =>
        `COALESCE("amount_paid", (SELECT "price" FROM "education" WHERE "education"."id" = "educationId"))`) as any;
    }
  }
}

async function priceOf(manager: EntityManager, educationId?: number) {
  if (!educationId) return null;
  const education = await manager.findOne(Education, {
    where: { id: educationId },
    select: { id: true, price: true },
  });
  return education?.price ?? null;
}
