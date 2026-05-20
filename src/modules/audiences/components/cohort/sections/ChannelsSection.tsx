import React from 'react';
import { carterColors, Typography } from 'shyftlabs-dsl';
import { SeatResponse } from 'types';
import { TvMinimalIcon, CheckIcon } from '@/lib/icons';
import FormHeaderSnippet from '@/modules/campaign-forms/ad-item/component/sections/common/form-header-snippet.component';
import styles from '../../../styles/cohort-form.module.scss';

interface ChannelsSectionProps {
  channels: Array<SeatResponse>;
  selectedChannels: Array<string>;
  onChannelToggle: (channelId: string) => void;
  isLoading?: boolean;
  channelsError?: string;
}

export const ChannelsSection: React.FC<ChannelsSectionProps> = ({
  channels,
  selectedChannels = [],
  onChannelToggle,
  isLoading = false,
  channelsError,
}) => {
  return (
    <section className={styles.section}>
      <FormHeaderSnippet
        icon={<TvMinimalIcon size={20} />}
        title="Channels"
        subTitle="Select the channels where you want to use this audience"
      />
      <div className={styles.channels_grid}>
        {isLoading ? (
          <Typography variant="body-regular" color={carterColors['text-600']}>
            Loading channels...
          </Typography>
        ) : !channels || channels.length === 0 ? (
          <Typography variant="body-regular" color={carterColors['text-600']}>
            No channels available
          </Typography>
        ) : (
          channels.map(channel => {
            const isSelected = selectedChannels.includes(channel?.channelCode || '');
            return (
              <button
                type="button"
                key={channel?.channelCode}
                className={`${styles.channel_card} ${isSelected ? styles.selected : ''}`}
                onClick={() => onChannelToggle(channel?.channelCode || '')}
                data-testid={`channel-card-${channel?.channelCode}`}
              >
                <div className={styles.checkbox_container}>
                  <div className={`${styles.checkbox} ${isSelected ? styles.checked : ''}`}>
                    {isSelected && (
                      <div className={styles.checkbox_icon}>
                        <CheckIcon size={16} color="white" />
                      </div>
                    )}
                  </div>
                </div>
                <div className={styles.channel_content}>
                  {channel.logoUrl && (
                    <img src={channel.logoUrl} alt={channel.channelName || 'Channel'} className={styles.channel_logo} />
                  )}
                  <Typography variant="body-semibold" color={carterColors['text-800']}>
                    {channel.channelName}
                  </Typography>
                </div>
              </button>
            );
          })
        )}
      </div>
      {channelsError && (
        <div className={styles.channels_error}>
          <Typography color={carterColors['red-700']}>{channelsError}</Typography>
        </div>
      )}
    </section>
  );
};
