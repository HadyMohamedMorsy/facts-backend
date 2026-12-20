import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Education } from "src/educations/education.entity";
import { AssignmentSubmission } from "src/learning/assignment-submission.entity";
import { User } from "src/users/user.entity";
import { CourseSection } from "./course-section.entity";
import { CurriculumController } from "./curriculum.controller";
import { CurriculumService } from "./curriculum.service";
import { Lesson } from "./lesson.entity";

@Module({
  imports: [
    TypeOrmModule.forFeature([CourseSection, Lesson, Education, User, AssignmentSubmission]),
  ],
  controllers: [CurriculumController],
  providers: [CurriculumService],
})
export class CurriculumModule {}
