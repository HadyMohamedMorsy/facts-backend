/**
 * Statistics interfaces – for use in the frontend.
 */

export interface StatisticsContentItem {
  title?: string;
  /** Shown on the back of the card when it flips. */
  description?: string;
  language_id: number;
}

export interface Statistics {
  id: number;
  content: StatisticsContentItem[];
  value: number;
  orderIndex?: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: { id: number; firstName?: string; lastName?: string; email?: string };
}

export interface CreateStatisticsDto {
  content: StatisticsContentItem[];
  value: number;
  orderIndex?: number;
}

export interface PatchStatisticsDto extends Partial<CreateStatisticsDto> {
  id: number;
}

export interface StatisticsListResponse {
  data: Statistics[];
  recordsFiltered?: number;
  totalRecords?: number;
}
