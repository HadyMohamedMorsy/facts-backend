import { BaseMemberEntity } from "src/shared/entities/base.entity";
import { User } from "src/users/user.entity";
import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";

@Entity("exercise")
export class Exercise extends BaseMemberEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, { onDelete: "SET NULL" })
  @JoinColumn({ name: "created_by" })
  createdBy: User;

  @Column({ name: "is_active", type: "boolean", default: true })
  isActive: boolean;

  @Column({ name: "order", type: "int", nullable: true })
  orderIndex?: number;

  @Column({ length: 512, unique: true })
  slug: string;

  /** Illustration shown on the card and above the video. */
  @Column({ type: "varchar", length: 1024, nullable: true, default: "" })
  featuredImage: string;

  /** Full YouTube link as pasted; the front end derives the embed id from it. */
  @Column({ name: "video_url", type: "varchar", length: 1024, nullable: true })
  videoUrl?: string;

  @Column({ name: "content", type: "json", nullable: true })
  content: Array<{
    name?: string;
    /** Short line shown under the name on the card. */
    info?: string;
    description?: string;
    executionCues?: string[];
    commonMistakes?: string[];
    language_id: number;
  }>;
}
