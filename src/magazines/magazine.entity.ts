import { Blog } from "src/blogs/blog.entity";
import { Category } from "src/categories/category.entity";
import { BaseMemberEntity } from "src/shared/entities/base.entity";
import { User } from "src/users/user.entity";
import {
  Column,
  Entity,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from "typeorm";

@Entity()
export class Magazine extends BaseMemberEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, { onDelete: "SET NULL" })
  @JoinColumn({ name: "created_by" })
  createdBy: User;

  @Column({ name: "is_active", type: "boolean", default: true })
  isActive: boolean;

  @Column({ name: "order", type: "int", nullable: true })
  orderIndex: number;

  @Column({ name: "content", type: "json", nullable: true })
  content: Array<{
    title?: string;
    short_description?: string;
    language_id: number;
  }>;

  @Column({ length: 512, unique: true })
  slug: string;

  @Column({ type: "text" })
  featuredImage: string;

  @Column({ name: "publication_date", type: "date", nullable: true })
  publicationDate?: string;

  /** Upload paths of the issue's downloadable files (PDF, Word). */
  @Column({ type: "json", nullable: true })
  attachments?: string[] | null;

  @ManyToMany(() => Category)
  @JoinTable()
  categories: Category[];

  @OneToMany(() => Blog, blog => blog.magazine)
  blogs: Blog[];
}
