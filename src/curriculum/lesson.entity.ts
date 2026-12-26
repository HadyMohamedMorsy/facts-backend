import { BaseMemberEntity } from "src/shared/entities/base.entity";
import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { CourseSection } from "./course-section.entity";

export const LESSON_TYPES = ["lesson", "assignment", "quiz"] as const;
export type LessonType = (typeof LESSON_TYPES)[number];
export const GATED_TYPES: LessonType[] = ["assignment", "quiz"];

export const LESSON_KINDS = {
  quiz: ["mcq", "first_exam", "second_exam"],
  assignment: ["essay", "fiction", "video"],
} as const;
export type LessonKind = (typeof LESSON_KINDS)[keyof typeof LESSON_KINDS][number];

export const kindOf = ({ type, kind }: Pick<Lesson, "type" | "kind">): LessonKind | null =>
  type === "lesson" ? null : (kind ?? LESSON_KINDS[type][0]);

export const hasCheck = (lesson: Pick<Lesson, "type" | "questions">) =>
  lesson.type === "lesson" && !!lesson.questions?.length;

export const mustRead = (
  lesson: Pick<Lesson, "type" | "readFirst" | "videoUrl" | "content" | "questions">,
) =>
  lesson.type === "lesson" &&
  lesson.readFirst &&
  !hasCheck(lesson) &&
  !!lesson.videoUrl &&
  lesson.content.some(c => !!c.description?.replace(/<[^>]*>|&nbsp;/g, "").trim());

export interface QuizQuestion {
  id: string;
  text: string;
  type: "choice" | "text";
  options?: string[] | null;
  correct?: number | null;
  points: number;
}

@Entity()
export class Lesson extends BaseMemberEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "json" })
  content: { title: string; description?: string; language_id: number }[];

  @Column({ type: "text", nullable: true })
  videoUrl?: string | null;

  @Column({ type: "json", nullable: true })
  attachments?: string[] | null;

  /** minutes */
  @Column({ type: "int", nullable: true })
  duration?: number | null;

  @Column({ default: false })
  isPreview: boolean;

  @Column({ default: true })
  readFirst: boolean;

  @Column({ type: "varchar", length: 20, default: "lesson" })
  type: LessonType;

  @Column({ type: "varchar", length: 20, nullable: true })
  kind?: LessonKind | null;

  /** the post the student answers on social media (FACTS or Fiction) */
  @Column({ type: "text", nullable: true })
  postUrl?: string | null;

  @Column({ type: "int", nullable: true })
  maxScore?: number | null;

  @Column({ type: "int", nullable: true })
  passScore?: number | null;

  @Column({ type: "int", nullable: true })
  maxAttempts?: number | null;

  @Column({ type: "int", nullable: true })
  dueDays?: number | null;

  @Column({ default: false })
  allowLate: boolean;

  @Column({ type: "json", nullable: true })
  questions?: QuizQuestion[] | null;

  @Column({ default: 0 })
  sort: number;

  @ManyToOne(() => CourseSection, section => section.lessons, { onDelete: "CASCADE" })
  section: CourseSection;
}
