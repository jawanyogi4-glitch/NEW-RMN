import { useContext } from 'react';
import { SocialChannelContext } from './social-channels.provider';

function useSocialChannels() {
  const accountData = useContext(SocialChannelContext);
  return accountData;
}

export default useSocialChannels;
