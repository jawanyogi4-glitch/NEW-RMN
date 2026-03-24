import { useContext } from 'react';
import { UserDataContext } from './user-data.provider';

function useUser() {
  const userData = useContext(UserDataContext);
  return userData;
}

export default useUser;
