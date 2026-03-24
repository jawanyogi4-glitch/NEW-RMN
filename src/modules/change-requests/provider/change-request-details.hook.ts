import { useContext } from 'react';
import { ChangeRequestDetailsContext } from './change-request-details.provider';

const useChangeRequestDetailsHelper = () => useContext(ChangeRequestDetailsContext);

export default useChangeRequestDetailsHelper;
