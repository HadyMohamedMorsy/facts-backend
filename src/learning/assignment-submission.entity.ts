import { Lesson } from "src/curriculum/lesson.entity";
import { QuizAnswers, QuizResults } from "./grading";
import { BaseMemberEntity } from "src/shared/entities/base.entity";
import { User } from "src/users/user.entity";
import { Column, Entity, ManyToOne, PrimaryGeneratedColumn, Unique } from "typeorm";

export type SubmissionStatus = "submitted" | "passed" | "failed";

export interface PastAttempt {
  answer: string | null;
  files: string[];
  status: SubmissionStatus;
  score: number | null;
  feedback: string | null;
  late: boolean;
  submittedAt: Date;
  gradedAt: Date | null;
  answers?: QuizAnswers | null;
  results?: QuizResults | null;
}

@Entity()
@Unique(["user", "lesson"])
export class AssignmentSubmission extends BaseMemberEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  user: User;

  @ManyToOne(() => Lesson, { onDelete: "CASCADE" })
  lesson: Lesson;

  @Column({ type: "text", nullable: true })
  answer?: string | null;

  @Column({ type: "json", nullable: true })
  files?: string[] | null;

  @Column({ type: "varchar", length: 20, default: "submitted" })
  status: SubmissionStatus;

  @Column({ type: "int", nullable: true })
  score?: number | null;

  @Column({ type: "text", nullable: true })
  feedback?: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  gradedBy?: User | null;

  @Column({ type: "timestamp", nullable: true })
  gradedAt?: Date | null;

  @Column({ type: "timestamp" })
  submittedAt: Date;

  @Column({ type: "int", default: 1 })
  attempts: number;

  @Column({ default: false })
  late: boolean;

  @Column({ type: "json", nullable: true })
  history?: PastAttempt[] | null;

  @Column({ type: "json", nullable: true })
  answers?: QuizAnswers | null;

  @Column({ type: "json", nullable: true })
  results?: QuizResults | null;
}
