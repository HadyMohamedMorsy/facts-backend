import { Education } from "src/educations/education.entity";
import { User } from "src/users/user.entity";
import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from "typeorm";

@Entity()
@Unique(["user", "education"])
export class Certificate {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "varchar", length: 30, unique: true })
  code: string;

  @Column({ type: "varchar", length: 200 })
  name: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  user: User;

  @ManyToOne(() => Education, { onDelete: "CASCADE" })
  education: Education;

  @CreateDateColumn({ name: "issued_at", type: "timestamptz" })
  issuedAt: Date;
}
