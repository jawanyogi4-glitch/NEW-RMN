import { useMemo } from 'react';
import { carterColors, CarterMultiSelect, Typography } from 'shyftlabs-dsl';
import useSWR from 'swr';
import { ChannelCode, Maybe, OffsiteSeatInput } from 'types';
import { SelectList } from '@/types/common';
import { Skeleton } from '@/lib/material-ui';
import { CheckIcon } from '@/lib/icons';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import Field from '@/components/field/field.component';
import styles from '../../../../styles/forms/common/report-offsite-channel-selection.module.scss';

interface IReportOffsiteChannelSelection {
  selectedChannels: Array<string>;
  selectedSeats: Array<OffsiteSeatInput>;

  enabledChannels?: Array<ChannelCode>;
  disabledChannels?: Array<ChannelCode>;

  handleChannelChange: (input: {
    coverageChannels: Array<string>;
    seats?: Array<OffsiteSeatInput>;
    coverAllChannel?: boolean;
  }) => void;

  handleSeatChange: (input: Array<OffsiteSeatInput>) => void;
}

const DUMMY_CHANNEL = new Array(7).fill('');

const ReportOffsiteChannelSelection: React.FC<IReportOffsiteChannelSelection> = props => {
  const {
    selectedChannels = [],
    selectedSeats: selectedSeatsInForm = [],
    enabledChannels,
    disabledChannels,
    handleChannelChange,
    handleSeatChange,
  } = props;
  const dspChannelsService = useMemo(() => new DSPChannelsService(), []);

  const { data: channels, isLoading } = useSWR(
    { key: 'available-channels-report' },
    () => dspChannelsService.getSeats({}, { silent: true }),
    { revalidateOnFocus: false },
  );

  const handleChannelToggle = (channelCode: string) => {
    const isCurrentlySelected = isChannelSelected(channelCode);
    let coverageChannels: string[];

    if (isCurrentlySelected) {
      coverageChannels = selectedChannels.filter(c => c !== channelCode);
    } else {
      coverageChannels = [...selectedChannels, channelCode];
    }

    const payload = {
      coverageChannels,
      coverAllChannel: coverageChannels.length === channels?.length && channels?.length > 0,
      ...(isCurrentlySelected && {
        seats: selectedSeatsInForm.filter(item => item.channelCode !== channelCode),
      }),
    };

    handleChannelChange(payload);
  };

  const isChannelSelected = (channelId?: Maybe<string>) => selectedChannels.includes(channelId as string);

  const isChannelDisabled = (channelId?: Maybe<string>) => {
    if (!channelId) return true;

    if (disabledChannels?.includes(channelId as ChannelCode)) {
      return true;
    }

    if (enabledChannels && !enabledChannels.includes(channelId as ChannelCode)) {
      return true;
    }

    return false;
  };

  const parseChannelSeat = (value: string) => {
    const match = value.match(/^\[([^\]]+)\]\.(.+)$/);

    if (!match) {
      return { channelCode: '', seatId: '' };
    }

    const [, channelCode, seatId] = match;

    return { channelCode, seatId };
  };

  const availableSeats = useMemo(() => {
    const seats: Array<SelectList> = [];
    channels
      ?.filter(item => selectedChannels.includes(item?.channelCode as string))
      .forEach(channel => {
        channel?.seats?.forEach(seat => {
          if (seat?.id) {
            seats.push({
              label: seat.id,
              value: `[${channel.channelCode}].${seat.id}`,
            });
          }
        });
      });
    return seats;
  }, [channels, selectedChannels]);

  const selectedSeats = useMemo(() => {
    return selectedSeatsInForm.flatMap(channel =>
      channel.seatIds.map(seatId => ({
        label: seatId,
        value: `[${channel.channelCode}].${seatId}`,
      })),
    );
  }, [selectedSeatsInForm]);

  const onSeatIdsChange = (selected: Array<SelectList>) => {
    const seatsMap = selected.reduce<Record<string, OffsiteSeatInput>>((acc, item) => {
      const { channelCode, seatId } = parseChannelSeat(item.value);

      if (!channelCode || !seatId) {
        return acc;
      }

      if (!acc[channelCode]) {
        acc[channelCode] = {
          channelCode,
          seatIds: [],
        };
      }

      acc[channelCode].seatIds.push(seatId);

      return acc;
    }, {});

    const seats = Object.values(seatsMap);

    handleSeatChange(seats);
  };

  return (
    <div className={styles.container}>
      <Typography variant="body-large-semibold" color={carterColors['text-900']}>
        Channel Filter
      </Typography>
      <Field label="Select Channels" required>
        <div className={styles.channel_container}>
          {isLoading
            ? DUMMY_CHANNEL.map((_, index) => <Skeleton key={index} width={220} height={40} variant="rounded" />)
            : channels?.map(channel => {
                const isSelected = isChannelSelected(channel?.channelCode);
                const disabled = isChannelDisabled(channel?.channelCode);
                return (
                  <button
                    type="button"
                    key={channel?.channelCode}
                    className={styles.channel_card}
                    data-selected={isSelected}
                    disabled={disabled}
                    onClick={() => handleChannelToggle(channel?.channelCode ?? '')}
                    data-testid={`channel-card-${channel?.channelCode}`}
                  >
                    <div className={styles.checkbox_container}>
                      <div className={styles.checkbox}>
                        {isSelected && (
                          <div className={styles.checkbox_icon}>
                            <CheckIcon size={16} color={carterColors.white} />
                          </div>
                        )}
                      </div>
                    </div>
                    <div className={styles.channel_content}>
                      {channel?.logoUrl && (
                        <img
                          src={channel.logoUrl}
                          alt={channel.channelName || 'Channel'}
                          className={styles.channel_logo}
                        />
                      )}
                      <Typography variant="body-semibold">{channel?.channelName}</Typography>
                    </div>
                  </button>
                );
              })}
        </div>
      </Field>

      <div className={styles.seat_id_section}>
        <Field label="Select Seat ID" required>
          <CarterMultiSelect
            placeholder={
              selectedChannels.length ? 'Select Seat ID for selected channels' : 'Select Channels to continue'
            }
            options={availableSeats}
            value={selectedSeats}
            disabled={!selectedChannels.length}
            isOptionEqualToValue={(opt, val) => opt.value === val.value}
            onChange={(_e, selected) => onSeatIdsChange(selected as Array<SelectList>)}
            renderItem={item => <Typography>{item.label}</Typography>}
          />
        </Field>
      </div>
      <div className={styles.divider} />
    </div>
  );
};

export default ReportOffsiteChannelSelection;
