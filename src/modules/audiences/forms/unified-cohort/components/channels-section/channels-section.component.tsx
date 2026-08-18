import React from 'react';
import { Checkbox, SectionCard, Typography, carterColors } from 'carter-dsl';
import { Skeleton } from '@/lib/material-ui';
import { RadioTower } from '@/lib/icons';
import FormField from '@/components/form-field/form-field.component';
import { useCohortChannels } from './use-cohort-channels';
import styles from './channels-section.module.scss';

interface ChannelsSectionProps {
  selectedChannels: Array<string>;
  onChannelToggle: (channelId: string) => void;
  channelsError?: string;
}

const SKELETON_COUNT = 6;

export const ChannelsSection: React.FC<ChannelsSectionProps> = ({
  selectedChannels = [],
  onChannelToggle,
  channelsError,
}) => {
  const { channels, isLoading } = useCohortChannels();

  if (isLoading) {
    return (
      <SectionCard icon={<RadioTower />} label="Channels">
        <div className={styles.channels_grid}>
          {Array.from({ length: SKELETON_COUNT }).map((_, index) => (
            <Skeleton key={index} variant="rounded" height={24} className={styles.channel_option} />
          ))}
        </div>
      </SectionCard>
    );
  }

  if (!channels.length) {
    return (
      <SectionCard icon={<RadioTower />} label="Channels">
        <Typography variant="body-default" color={carterColors['text-tertiary']}>
          No channels available
        </Typography>
      </SectionCard>
    );
  }

  return (
    <SectionCard icon={<RadioTower />} label="Channels">
      <FormField title="Select the channels where you want to use this audience" errorMessage={channelsError}>
        <div className={styles.channels_grid}>
          {channels.map(channel => {
            const channelCode = channel?.channelCode || '';

            return (
              <Checkbox
                key={channelCode}
                className={styles.channel_option}
                size="medium"
                checked={selectedChannels.includes(channelCode)}
                onCheckedChange={() => onChannelToggle(channelCode)}
                data-testid={`channel-card-${channelCode}`}
                label={
                  <span className={styles.channel_label}>
                    {channel.logoUrl ? (
                      <img
                        src={channel.logoUrl}
                        alt={channel.channelName || 'Channel'}
                        className={styles.channel_logo}
                      />
                    ) : null}
                    <Typography as="span" variant="body-strong">
                      {channel.channelName}
                    </Typography>
                  </span>
                }
              />
            );
          })}
        </div>
      </FormField>
    </SectionCard>
  );
};
