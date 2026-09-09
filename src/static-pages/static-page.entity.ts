import { BaseMemberEntity } from "src/shared/entities/base.entity";
import { User } from "src/users/user.entity";
import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";

@Entity("static_page")
export class StaticPage extends BaseMemberEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, { onDelete: "SET NULL" })
  @JoinColumn({ name: "created_by" })
  createdBy: User;

  @Column({ name: "is_active", type: "boolean", default: true })
  isActive: boolean;

  @Column({ name: "order", type: "int", nullable: true })
  orderIndex?: number;

  /** The page address: /page/<slug> on the site. */
  @Column({ length: 512, unique: true })
  slug: string;

  /** Banner background; the front end falls back to a default image. */
  @Column({ type: "varchar", length: 1024, nullable: true, default: "" })
  featuredImage: string;

  @Column({ name: "content", type: "json", nullable: true })
  content: Array<{
    title?: string;
    /** Short line under the title in the banner. */
    subtitle?: string;
    /** Rich text produced by the Quill editor in the admin. */
    body?: string;
    /** Falls back to `title` when left empty. */
    metaTitle?: string;
    metaDescription?: string;
    language_id: number;
  }>;
}
