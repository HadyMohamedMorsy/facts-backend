import { BaseMemberEntity } from "src/shared/entities/base.entity";
import { User } from "src/users/user.entity";
import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from "typeorm";

@Entity()
export class GeneralSettings extends BaseMemberEntity {
  @PrimaryGeneratedColumn()
  id: number;

  // Store Information
  @Column({ name: "content", type: "json" })
  content: Array<{
    store_name: string;
    maintenance_message: string;
    store_address: string;
    marker?: string;
    marker_link?: string;
    meta_title: string;
    meta_favicon: string;
    logo: string;
    meta_description: string;
    meta_keywords: string;
    meta_author: string;
    meta_robots: string;
    meta_canonical: string;
    meta_image: string;
    meta_og_title: string;
    meta_og_description: string;
    meta_og_image: string;
    meta_og_url: string;
    meta_og_type: string;
    meta_og_locale: string;
    meta_og_site_name: string;
    language_id: number;
    vission?: string;
    vission_image?: string;
    mission?: string;
    mission_image?: string;
    about_facts?: string;
    about_facts_image?: string;
    facts_slider_content?: string;
    statistics_eyebrow?: string;
    statistics_title?: string;
    statistics_subtitle?: string;
    statistics_kicker?: string;
    team_intro?: string;
    about_feat_1_l1?: string;
    about_feat_1_l2?: string;
    about_feat_1_body?: string;
    about_feat_1_image?: string;
    about_feat_2_l1?: string;
    about_feat_2_l2?: string;
    about_feat_2_body?: string;
    about_feat_2_image?: string;
    about_feat_3_l1?: string;
    about_feat_3_l2?: string;
    about_feat_3_body?: string;
    about_feat_3_image?: string;
    about_feat_4_l1?: string;
    about_feat_4_l2?: string;
    about_feat_4_body?: string;
    about_feat_4_image?: string;
    about_feat_5_l1?: string;
    about_feat_5_l2?: string;
    about_feat_5_body?: string;
    about_feat_5_image?: string;
    about_feat_6_l1?: string;
    about_feat_6_l2?: string;
    about_feat_6_body?: string;
    about_feat_6_image?: string;
    about_feat_7_l1?: string;
    about_feat_7_l2?: string;
    about_feat_7_body?: string;
    about_feat_7_image?: string;
    about_feat_8_l1?: string;
    about_feat_8_l2?: string;
    about_feat_8_body?: string;
    about_feat_8_image?: string;
    about_feat_9_l1?: string;
    about_feat_9_l2?: string;
    about_feat_9_body?: string;
    about_feat_9_image?: string;
    management_feat_1_l1?: string;
    management_feat_1_l2?: string;
    management_feat_1_body?: string;
    management_feat_1_image?: string;
    management_feat_2_l1?: string;
    management_feat_2_l2?: string;
    management_feat_2_body?: string;
    management_feat_2_image?: string;
    management_feat_3_l1?: string;
    management_feat_3_l2?: string;
    management_feat_3_body?: string;
    management_feat_3_image?: string;
    management_feat_4_l1?: string;
    management_feat_4_l2?: string;
    management_feat_4_body?: string;
    management_feat_4_image?: string;
  }>;

  @Column({ nullable: true })
  store_email: string;

  @Column({ nullable: true })
  store_phone: string;

  // Google Tag Manager
  @Column({ nullable: true })
  gtm_container_id: string;

  @Column({ nullable: true })
  google_analytics_id: string;

  @Column({ nullable: true })
  facebook_pixel_id: string;

  @Column({ nullable: true })
  snapchat_pixel_id: string;

  @Column({ nullable: true })
  init_tiktok_id: string;

  @Column({ nullable: true, default: false })
  gtm_enabled: boolean;

  @Column({ nullable: true, default: false })
  google_analytics_enabled: boolean;

  @Column({ nullable: true, default: false })
  facebook_pixel_enabled: boolean;

  @Column({ nullable: true, default: false })
  snapchat_pixel_enabled: boolean;

  @Column({ nullable: true, default: false })
  init_tiktok_enabled: boolean;

  // Social Media
  @Column({ nullable: true })
  facebook_url: string;

  @Column({ nullable: true })
  instagram_url: string;

  @Column({ nullable: true })
  twitter_url: string;

  // Email Settings
  @Column({ nullable: true })
  smtp_host: string;

  @Column({ nullable: true })
  smtp_port: number;

  @Column({ nullable: true })
  smtp_email: string;

  @Column({ nullable: true })
  smtp_password: string;

  // Maintenance Mode
  @Column({ nullable: true, default: false })
  maintenance_mode: boolean;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  createdBy: User;
}
