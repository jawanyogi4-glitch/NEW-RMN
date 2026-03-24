export interface CampaignUpdate {
  id: string;
  type: 'frequency_cap_increased' | 'creative_paused' | 'targeting_expanded' | 'delete_creatives';
  title: string;
  description: string;
  timestamp: string;
  isNew: boolean;
}

export interface UpdateStyles {
  dotColor: string;
  tagBackgroundColor: string;
  tagTextColor: string;
}

export interface ActivityUpdateComponentProps {
  updates?: CampaignUpdate[];
  showHeader?: boolean;
  maxItems?: number;
  onUpdateClick?: (update: CampaignUpdate) => void;
} 