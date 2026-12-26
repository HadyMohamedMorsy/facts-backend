import { Lesson } from "src/curriculum/lesson.entity";
import { User } from "src/users/user.entity";
import {
  Column,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from "typeorm";

@Entity()
@Unique(["user", "lesson"])
export class LessonProgress {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  user: User;

  @ManyToOne(() => Lesson, { onDelete: "CASCADE" })
  lesson: Lesson;

  @Column({ default: 0 })
  position: number;

  @Column({ default: 0 })
  length: number;

  @Column({ default: 0 })
  watched: number;

  @Column({ default: false })
  completed: boolean;

  @Column({ name: "read_at", type: "timestamptz", nullable: true })
  readAt?: Date | null;

  @Column({ type: "json", nullable: true })
  answers?: Record<string, number | string> | null;

  @Column({ type: "json", nullable: true })
  results?: Record<string, number | null> | null;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
