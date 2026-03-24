import { SspSiteIdInput } from 'types';

export interface SSPFormInput {
  dealType: string;
  publisherId?: string;
  siteId: Array<SspSiteIdInput>;
  status: string;
  sspApi?: Array<string>;
  sspName: string;
}
