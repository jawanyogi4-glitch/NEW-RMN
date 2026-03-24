import { useContext } from 'react';
import { SocialDashboardContext } from './social-dashboard.provider';

export const useSocialDashboardContext = () => useContext(SocialDashboardContext);
