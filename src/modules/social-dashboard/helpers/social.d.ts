import { DateRange } from '@/common/types';

export type SocialCompProps = {
  startDate: DateRange;
  endDate: DateRange;
  loading?: boolean;
  byChannel?: boolean;
  componentId?: string;
};
