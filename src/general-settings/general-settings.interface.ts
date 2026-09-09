/**
 * General Settings interfaces – for use in the frontend.
 */

export interface GeneralSettingsContentItem {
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
  team_intro?: string;
}

export interface GeneralSettings {
  id: number;
  content: GeneralSettingsContentItem[];
  store_email?: string;
  store_phone?: string;
  gtm_container_id?: string;
  google_analytics_id?: string;
  facebook_pixel_id?: string;
  snapchat_pixel_id?: string;
  init_tiktok_id?: string;
  gtm_enabled?: boolean;
  google_analytics_enabled?: boolean;
  facebook_pixel_enabled?: boolean;
  snapchat_pixel_enabled?: boolean;
  init_tiktok_enabled?: boolean;
  facebook_url?: string;
  instagram_url?: string;
  twitter_url?: string;
  smtp_host?: string;
  smtp_port?: number;
  smtp_email?: string;
  smtp_password?: string;
  maintenance_mode?: boolean;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: { id: number; [key: string]: any };
}

export interface GeneralSettingsListResponse {
  data: GeneralSettings[];
  recordsFiltered?: number;
  totalRecords?: number;
}
