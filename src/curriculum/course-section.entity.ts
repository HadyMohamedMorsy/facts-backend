import { Education } from "src/educations/education.entity";
import { BaseMemberEntity } from "src/shared/entities/base.entity";
import { Column, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn } from "typeorm";
import { Lesson } from "./lesson.entity";

@Entity()
export class CourseSection extends BaseMemberEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "json" })
  content: { title: string; language_id: number }[];

  @Column({ default: 0 })
  sort: number;

  @ManyToOne(() => Education, { onDelete: "CASCADE" })
  education: Education;

  @OneToMany(() => Lesson, lesson => lesson.section)
  lessons: Lesson[];
}
