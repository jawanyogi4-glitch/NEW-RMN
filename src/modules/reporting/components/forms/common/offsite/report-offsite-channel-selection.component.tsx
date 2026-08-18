import { useMemo } from 'react';
import { Checkbox, Select, SelectOption, Typography } from 'carter-dsl';
import useSWR from 'swr';
import { ChannelCode, Maybe, OffsiteSeatInput } from 'types';
import { Skeleton } from '@/lib/material-ui';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import styles from '../../../../styles/forms/common/report-offsite-channel-selection.module.scss';
import ReportField from '../report-field.component';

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

const DUMMY_CHANNEL = new Array(10).fill('');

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

  const parseChannelSeat = (value: string): { channelCode: string; seatId: string | null } => {
    const match = value.match(/^\[([^\]]+)\]\.(.+)$/);

    if (!match) {
      return { channelCode: '', seatId: '' };
    }

    const [, channelCode, rawSeatId] = match;

    //this is a case of internal seat need to send seatId as null not 'null'
    const seatId = rawSeatId === 'null' ? null : rawSeatId;

    return { channelCode, seatId };
  };

  const availableSeats = useMemo(() => {
    const seats: Array<SelectOption> = [];
    channels
      ?.filter(item => selectedChannels.includes(item?.channelCode as string))
      .forEach(channel => {
        channel?.seats?.forEach(seat => {
          seats.push({
            label: seat?.orgName
              ? `${seat.orgName} - ${seat?.id ? seat.id : 'Internal'}`
              : seat?.id
              ? seat.id
              : 'Internal',
            value: `[${channel.channelCode}].${seat?.id}`,
          });
        });
      });
    return seats;
  }, [channels, selectedChannels]);

  // Kept as options so the Select can still resolve chip labels for seats whose
  // channel is no longer part of `availableSeats`.
  const selectedSeatOptions = useMemo<Array<SelectOption>>(() => {
    return selectedSeatsInForm.flatMap(channel =>
      channel.seatIds.map(seatId => {
        const value = `[${channel.channelCode}].${seatId}`;
        const matchedOption = availableSeats.find(seat => seat.value === value);
        return {
          label: matchedOption?.label ?? seatId,
          value,
        };
      }),
    );
  }, [selectedSeatsInForm, availableSeats]);

  const selectedSeatValues = useMemo(() => selectedSeatOptions.map(item => item.value), [selectedSeatOptions]);

  const onSeatIdsChange = (selected: Array<string>) => {
    const seatsMap = selected.reduce<Record<string, OffsiteSeatInput>>((acc, value) => {
      const { channelCode, seatId } = parseChannelSeat(value);

      if (!channelCode) {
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
      <ReportField label="Select Channels" required>
        <div className={styles.channel_container}>
          {isLoading
            ? DUMMY_CHANNEL.map((_, index) => <Skeleton key={index} width="100%" height={48} variant="rounded" />)
            : channels?.map(channel => {
                const isSelected = isChannelSelected(channel?.channelCode);
                const disabled = isChannelDisabled(channel?.channelCode);
                return (
                  <div
                    key={channel?.channelCode}
                    className={styles.channel_card}
                    data-selected={isSelected}
                    data-disabled={disabled}
                    data-testid={`channel-card-${channel?.channelCode}`}
                  >
                    <Checkbox
                      id={`channel-${channel?.channelCode}`}
                      size="small"
                      checked={isSelected}
                      disabled={disabled}
                      onCheckedChange={() => handleChannelToggle(channel?.channelCode ?? '')}
                      label={
                        <span className={styles.channel_content}>
                          {channel?.logoUrl && (
                            <img
                              src={channel.logoUrl}
                              alt={channel.channelName || 'Channel'}
                              className={styles.channel_logo}
                            />
                          )}
                          <Typography as="span" variant="body-strong">
                            {channel?.channelName}
                          </Typography>
                        </span>
                      }
                    />
                  </div>
                );
              })}
        </div>
      </ReportField>

      <div className={styles.seat_id_section}>
        <Select
          type="multi"
          label={{ label: 'Select Seat ID', required: true }}
          placeholder={selectedChannels.length ? 'Select Seat ID for selected channels' : 'Select Channels to continue'}
          disabled={!selectedChannels.length}
          value={selectedSeatValues}
          knownOptions={selectedSeatOptions}
          onValueChange={(selected: string[]) => onSeatIdsChange(selected)}
          list={{ options: availableSeats }}
        />
      </div>
      <div className={styles.divider} />
    </div>
  );
};

export default ReportOffsiteChannelSelection;
