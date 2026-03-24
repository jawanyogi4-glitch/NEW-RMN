import React, { useState, useMemo, useEffect } from 'react';
import { carterColors, CarterSelect, CarterSwitch, Typography, Tooltip } from 'shyftlabs-dsl';
import { SeatResponse } from 'types';
import Image from 'next/image';
import { AD_TYPE_ASSET_MAP } from '@/common/constants';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import styles from './channel-selector.module.scss';

interface ChannelSelectorProps {
  options: SeatResponse[];
  onChannelToggle?: (channelCode: string, seatId: string, enabled: boolean) => void;
  onSeatIdChange?: (channelCode: string, seatId: string) => void;
  selectedValues?: { adAccountId?: string; adAccount?: string; dspCode: string; seatId?: string }[];
  disabled?: boolean;
  disabledChannels?: string[];
}

const ChannelSelector: React.FC<ChannelSelectorProps> = ({
  options,
  onChannelToggle,
  onSeatIdChange,
  selectedValues,
  disabled,
  disabledChannels = [],
}) => {
  const [selectedSeats, setSelectedSeats] = useState<Record<string, string>>({});
  const { adAssets } = useConfigs();

  useEffect(() => {
    if (selectedValues && selectedValues.length > 0) {
      setSelectedSeats(prev => {
        const updatedSeats = { ...prev };
        selectedValues.forEach(value => {
          if (value.dspCode) {
            const seatId = value.seatId ?? value.adAccount ?? value.adAccountId ?? '';
            // Only populate if this channel doesn't have a seat selected yet (preserves user selections)
            if (!updatedSeats[value.dspCode] && seatId && seatId !== '') {
              updatedSeats[value.dspCode] = seatId;
            }
          }
        });
        return updatedSeats;
      });
    }
  }, [selectedValues]);

  // Channels are already grouped in the response
  const channels = useMemo(() => {
    return options.map(channel => ({
      channelCode: channel.channelCode || '',
      channelName: channel.channelName || channel.channelCode || '',
      logoUrl: channel.logoUrl || '',
      seats: channel.seats || [],
      adTypes: (channel.adTypes || []).filter((type): type is string => type != null),
    }));
  }, [options]);

  const getAdTypeIcon = (adType: string): string | undefined => {
    const assetKey = AD_TYPE_ASSET_MAP[adType];
    if (assetKey && adAssets) {
      return (adAssets as Record<string, string>)[assetKey];
    }
    return undefined;
  };

  const handleToggle = (channelCode: string, enabled: boolean) => {
    const seatId = selectedSeats[channelCode];
    if (enabled && !seatId) {
      // If enabling without a seat selected, select the first one by default
      const channel = channels.find(c => c.channelCode === channelCode);
      if (channel && channel.seats.length > 0) {
        const firstSeat = channel.seats[0]?.id || '';
        setSelectedSeats(prev => ({ ...prev, [channelCode]: firstSeat }));
        onChannelToggle?.(channelCode, firstSeat, enabled);
      }
    } else {
      onChannelToggle?.(channelCode, seatId || '', enabled);
    }
  };

  const handleSeatChange = (channelCode: string, seatId: string) => {
    setSelectedSeats(prev => ({ ...prev, [channelCode]: seatId }));
    onSeatIdChange?.(channelCode, seatId);

    // If this channel is already selected, update the selection with new seat
    const isSelected = selectedValues?.some(value => value.dspCode === channelCode);
    if (isSelected) {
      onChannelToggle?.(channelCode, seatId, true);
    }
  };

  const hasSeats = (seats: Array<any>) => {
    return seats != null && seats.length > 0;
  };

  return (
    <div>
      <div className={styles.container}>
        {channels.map(channel => {
          const isSelected = selectedValues?.some(value => value.dspCode === channel.channelCode);
          const selectedSeat = selectedSeats[channel.channelCode];
          const showSeatDropdown = hasSeats(channel.seats);
          const isChannelDisabled = disabled || disabledChannels.includes(channel.channelCode);

          return (
            <div
              className={styles.channel_row}
              key={channel.channelCode}
              data-disabled={isChannelDisabled}
              data-selected={isSelected}
            >
              <div className={styles.channel_header}>
                <div className={styles.channel_info}>
                  <div className={styles.channel_icon}>
                    <Image src={channel.logoUrl} alt={channel.channelName} width={28} height={28} />
                  </div>
                  <div className={styles.channel_details}>
                    <Typography variant="body-semibold" color={carterColors['text-800']}>
                      {channel.channelName}
                    </Typography>
                  </div>
                </div>

                <div className={styles.switch}>
                  <CarterSwitch
                    disabled={isChannelDisabled}
                    id={`channel-${channel.channelCode}`}
                    checked={isSelected}
                    onChange={e => handleToggle(channel.channelCode, e.target.checked)}
                    variant="DEFAULT"
                    size="small"
                  />
                </div>
              </div>
              <div className={styles.content_body}>
                {showSeatDropdown && (
                  <div className={styles.input_section}>
                    <CarterSelect
                      label="Seat ID"
                      placeholder="Select Seat ID"
                      disabled={disabled}
                      clearable={false}
                      value={selectedSeat !== undefined ? selectedSeat : channel.seats[0]?.id ?? ''}
                      width="100%"
                      onChange={e => handleSeatChange(channel.channelCode, e.target.value)}
                      options={channel.seats.map(seat => ({
                        value: seat?.id ?? '',
                        label: seat?.orgName
                          ? `${seat.orgName} - ${seat?.id ? seat.id : 'Internal'}`
                          : seat?.id
                          ? seat.id
                          : 'Internal',
                      }))}
                    />
                  </div>
                )}

                {channel.adTypes?.length > 0 && (
                  <div className={styles.supported_ad_types}>
                    <Typography variant="body-regular" color={carterColors['text-800']}>
                      Supported Ad Types
                    </Typography>

                    <div className={styles.ad_type_icons}>
                      {channel.adTypes.map(adType => {
                        const iconUrl = getAdTypeIcon(adType);
                        return iconUrl ? (
                          <Tooltip title={adType} placement="top">
                            <div key={adType} className={styles.ad_type_icon}>
                              <Image src={iconUrl} alt={adType} width={24} height={24} />
                            </div>
                          </Tooltip>
                        ) : null;
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ChannelSelector;
