import { Lesson } from "src/curriculum/lesson.entity";
import { BaseMemberEntity } from "src/shared/entities/base.entity";
import { User } from "src/users/user.entity";
import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from "typeorm";

@Entity()
export class LessonNote extends BaseMemberEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  user: User;

  @ManyToOne(() => Lesson, { onDelete: "CASCADE" })
  lesson: Lesson;

  @Column({ type: "text" })
  body: string;

  @Column({ type: "int", nullable: true })
  at?: number | null;
}
