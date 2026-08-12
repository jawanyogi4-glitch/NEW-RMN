import { DspChannel, DspChannelType, EnumChannelStatus, SeatFilters } from 'types';
import { ChannelFilter } from './unified-integrations.types';

export const filterChannels = (channels: DspChannel[], filter: ChannelFilter): DspChannel[] => {
  switch (filter) {
    case 'dsp':
      return channels.filter(c => c.type === DspChannelType.Dsp);
    case 'social':
      return channels.filter(c => c.type === DspChannelType.Social);
    case 'onsite':
      return channels.filter(c => c.type === DspChannelType.Onsite);
    case 'direct-inventory':
      return channels.filter(c => c.type === DspChannelType.DirectInventory);
    case 'active':
      return channels.filter(c => c.status === EnumChannelStatus.Active);
    case 'coming-soon':
      return channels.filter(c => c.status === EnumChannelStatus.Planned);
    default:
      return channels;
  }
};

export const getSeatsApiFilter = (filter: ChannelFilter): SeatFilters => {
  if (filter === 'active') return { isActive: true };
  return {};
};

export const formatTimeAgo = (date: Date): string => {
  const diffMins = Math.floor((Date.now() - date.getTime()) / 60000);
  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins} min${diffMins > 1 ? 's' : ''} ago`;
  const diffHours = Math.floor(diffMins / 60);
  return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
};
