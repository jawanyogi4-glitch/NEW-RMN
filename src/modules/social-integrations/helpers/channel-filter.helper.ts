import { DspChannel, DspChannelType, EnumChannelStatus, SeatFilters } from 'types';
import { ChannelFilter } from '../typings/social-integrations.types';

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
    case 'available':
      return channels.filter(c => c.status === EnumChannelStatus.Inactive);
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
