import { BaseMemberEntity } from "src/shared/entities/base.entity";
import { BannerPage } from "src/shared/enum/banner-page.enum";
import { Column, Entity, PrimaryGeneratedColumn } from "typeorm";

@Entity()
export class Banner extends BaseMemberEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "content", type: "json", nullable: true })
  content: Array<{
    title: string;
    /** Shown over the banner image. */
    short_description?: string;
    /** Page intro, rendered under the banner in the page body. */
    description?: string;
    /** Title styling; all optional, the front end has a default for each. */
    title_color?: string;
    title_size?: string;
    title_position?: string;
    language_id: number;
  }>;

  @Column({ length: 256, unique: true })
  page: BannerPage;

  @Column({ type: "text" })
  featuredImage: string;
}
