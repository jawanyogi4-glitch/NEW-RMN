import { useContext } from 'react';
import { CampaignWarningContext } from './campaign-warning.provider';

const useCampaignWarning = () => {
  return useContext(CampaignWarningContext);
};

export default useCampaignWarning;
