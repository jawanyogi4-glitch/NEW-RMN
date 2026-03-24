import { useContext } from 'react';
import { AdItemDetailsContext } from './ad-item-details-view.provider';

export const useAdItemDetailsView = () => useContext(AdItemDetailsContext);
