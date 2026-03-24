export type CampaignStep = 'Campaign' | 'AdItem' | 'Creative';
export type TStep = {
  title: string;
  slug?: string;
  additionalProps?: { [key: string]: any };
};
export interface TBulkCampaignType {
  contentType: string;
  downloadUrl: string;
  fileName: string;
  jobId: string;
  signedUrl: string;
}

export type ShowInfoFor = 'ad-item' | 'creative';
