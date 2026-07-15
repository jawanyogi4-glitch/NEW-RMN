declare global {
  interface Window {
    FB: any;
    fbAsyncInit: () => void;
  }
}

export interface FacebookResponse {
  accessToken?: string;
  userID?: string;
}

export interface GoogleResponse {
  accessToken?: string;
  profileObj?: {
    email: string;
    name: string;
  };
}

export interface ChannelService {
  id: string;
  channelName: string;
  code: string;
  logoUrl: string;
  information: string;
}

export type ChannelFilter =
  | 'all'
  | 'dsp'
  | 'social'
  | 'active'
  | 'available'
  | 'coming-soon'
  | 'onsite'
  | 'direct-inventory';
