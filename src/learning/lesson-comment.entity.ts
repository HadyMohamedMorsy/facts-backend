import { Lesson } from "src/curriculum/lesson.entity";
import { BaseMemberEntity } from "src/shared/entities/base.entity";
import { User } from "src/users/user.entity";
import { Column, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn } from "typeorm";

@Entity()
export class LessonComment extends BaseMemberEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  user: User;

  @ManyToOne(() => Lesson, { onDelete: "CASCADE" })
  lesson: Lesson;

  @Column({ type: "text" })
  body: string;

  @ManyToOne(() => LessonComment, comment => comment.replies, {
    nullable: true,
    onDelete: "CASCADE",
  })
  parent?: LessonComment | null;

  @OneToMany(() => LessonComment, comment => comment.parent)
  replies: LessonComment[];
}
