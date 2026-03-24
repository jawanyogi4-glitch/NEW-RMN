import { useContext } from 'react';
import { AccountFeaturesContext } from './account-features.provider';

function useAccountFeatures() {
  const accountData = useContext(AccountFeaturesContext);
  return accountData;
}

export default useAccountFeatures;
