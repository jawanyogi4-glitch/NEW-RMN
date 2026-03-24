import { AdvertiserFilters } from 'types';

export interface GetAllAdvertisers {
  page: number;
  pageSize: number;
  filters: AdvertiserFilters;
}

export interface AdvertiserFormProps {
  name: string;
  type: string;
  publisherSharePerc: float;
  metadata?: any;
}

export interface Advertiser {
  accountId: string;
  id: string;
  metadata: any;
  name: string;
  publisherSharePerc: float;
  type: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAdvertiserProps {
  name: string;
  publisherSharePerc: float;
}
