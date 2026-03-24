import { useContext } from 'react';
import { AccountDataContext } from './account-data.provider';

function useAccount() {
  const accountData = useContext(AccountDataContext);
  return accountData;
}

export default useAccount;
