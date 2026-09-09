import { BannerPage } from "../shared/enum/banner-page.enum";

/**
 * Banner interfaces – for use in the frontend.
 */

export interface BannerContentItem {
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
}

export interface Banner {
  id: number;
  content: BannerContentItem[];
  page: BannerPage;
  featuredImage: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateBannerDto {
  content: BannerContentItem[];
  page: BannerPage;
  featuredImage: string;
}

export interface PatchBannerDto extends Partial<CreateBannerDto> {
  id: number;
}

export interface BannerListResponse {
  data: Banner[];
  recordsFiltered?: number;
  totalRecords?: number;
}
