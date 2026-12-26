import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ApplicantEducation } from "src/applicants-education/applicant-education.entity";
import { CourseSection } from "src/curriculum/course-section.entity";
import { Lesson } from "src/curriculum/lesson.entity";
import { Education } from "src/educations/education.entity";
import { User } from "src/users/user.entity";
import { AssignmentSubmission } from "./assignment-submission.entity";
import { Certificate } from "./certificate.entity";
import { LearningController } from "./learning.controller";
import { LearningService } from "./learning.service";
import { LessonComment } from "./lesson-comment.entity";
import { LessonNote } from "./lesson-note.entity";
import { LessonProgress } from "./lesson-progress.entity";
import { ReportsController } from "./reports.controller";
import { ReportsService } from "./reports.service";
import { TeachingController } from "./teaching.controller";
import { TeachingService } from "./teaching.service";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      LessonProgress,
      LessonNote,
      LessonComment,
      Lesson,
      CourseSection,
      Education,
      ApplicantEducation,
      User,
      AssignmentSubmission,
      Certificate,
    ]),
  ],
  controllers: [LearningController, TeachingController, ReportsController],
  providers: [LearningService, TeachingService, ReportsService],
})
export class LearningModule {}
