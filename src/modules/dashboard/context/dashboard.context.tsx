import { useContext } from 'react';
import { DashboardContext } from './dashboard.provider';

export const useDashboardContext = () => useContext(DashboardContext);
