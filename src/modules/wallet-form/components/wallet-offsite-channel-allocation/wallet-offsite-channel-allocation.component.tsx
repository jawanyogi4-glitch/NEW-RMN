import { useEffect, useMemo } from 'react';
import { carterColors, CarterInput, CarterSwitch, Typography } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import useSWR from 'swr';
import { SeatResponse, Wallet } from 'types';
import { Skeleton } from '@/lib/material-ui';
import { InfoIcon } from '@/lib/icons';
import { formatCurrency } from '@/common/helpers';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import { WalletChannelConfigFormInput, WalletFormInput } from '../../helper/wallet-form.helper';
import styles from './wallet-offsite-channel-allocation.module.scss';

const CHANNEL_SKELETON_COUNT = 6;

const DEFAULT_CHANNEL_CONFIG: WalletChannelConfigFormInput = {
  channel: '',
  enabled: false,
  budget: '',
};

const getAllocationPercentage = (budget: number, walletTotal: number) => {
  if (!walletTotal || !budget) {
    return 0;
  }

  return Math.round((budget / walletTotal) * 100);
};

type WalletOffsiteChannelAllocationProps = {
  wallet?: Wallet;
};

const WalletOffsiteChannelAllocation = ({ wallet }: WalletOffsiteChannelAllocationProps) => {
  const { values, setFieldValue, errors } = useFormikContext<WalletFormInput>();
  const dspChannelsService = useMemo(() => new DSPChannelsService(), []);

  const { data: channels, isLoading } = useSWR(
    { key: 'wallet-offsite-channel-allocation' },
    () => dspChannelsService.getSeats({ filters: { isActive: true } }, { silent: true }),
    { revalidateOnFocus: false },
  );

  const activeChannels = useMemo(
    () => (channels ?? []).filter((channel): channel is SeatResponse => !!channel?.channelCode),
    [channels],
  );

  useEffect(() => {
    if (!activeChannels.length) {
      return;
    }

    const currentConfig = values.channelConfig ?? [];
    const existingChannels = new Set(currentConfig.map(item => item.channel));
    const missingChannels = activeChannels.filter(channel => !existingChannels.has(channel.channelCode as string));

    if (!missingChannels.length) {
      return;
    }

    setFieldValue('channelConfig', [
      ...currentConfig,
      ...missingChannels.map(channel => ({
        channel: channel.channelCode as string,
        enabled: false,
        budget: '',
      })),
    ]);
  }, [activeChannels, setFieldValue, values.channelConfig]);

  const walletTotal = Number(values.amount) || Number(values.totalAmount) || Number(wallet?.totalAmount) || 0;

  const { allocatedTotal, hasEnabledAllocation } = useMemo(() => {
    return (values.channelConfig ?? []).reduce(
      (acc, item) => {
        if (!item.enabled) {
          return acc;
        }

        const budget = Number(item.budget) || 0;

        if (budget > 0) {
          acc.allocatedTotal += budget;
          acc.hasEnabledAllocation = true;
        }

        return acc;
      },
      { allocatedTotal: 0, hasEnabledAllocation: false },
    );
  }, [values.channelConfig]);

  const handleToggleChannel = (channelCode: string, enabled: boolean) => {
    setFieldValue(
      'channelConfig',
      (values.channelConfig ?? []).map(item =>
        item.channel === channelCode ? { ...item, enabled, ...(!enabled && { budget: '' }) } : item,
      ),
    );
  };

  const handleBudgetChange = (channelCode: string, budget: string) => {
    if (!/^\d*\.?\d*$/.test(budget)) {
      return;
    }

    setFieldValue(
      'channelConfig',
      (values.channelConfig ?? []).map(item => (item.channel === channelCode ? { ...item, budget } : item)),
    );
  };

  const renderAllocationHint = (item: WalletChannelConfigFormInput) => {
    if (!item.enabled) {
      return (
        <Typography variant="caption-regular" color={carterColors['text-500']}>
          Enable Channel to allocate funds
        </Typography>
      );
    }

    const budget = Number(item.budget) || 0;

    if (budget <= 0) {
      return (
        <Typography variant="caption-medium" color={carterColors['brand-600']}>
          No upper limit set for this channel
        </Typography>
      );
    }

    const percentage = getAllocationPercentage(budget, walletTotal);

    return (
      <Typography variant="caption-regular" color={carterColors['text-800']}>
        <div className={styles.allocation_percentage}>
          <Typography
            variant="caption-semibold"
            color={percentage > 100 ? carterColors['red-500'] : carterColors['brand-500']}
          >
            {percentage}%
          </Typography>
          allocated
        </div>
      </Typography>
    );
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.title_row}>
          <Typography variant="body-semibold" color={carterColors['text-800']}>
            Channel budget allocation
          </Typography>
          <Typography variant="body-regular" color={carterColors['text-500']}>
            (Optional)
          </Typography>
        </div>
        <Typography variant="caption-regular" color={carterColors['text-500']}>
          Allocate a portion of this wallet to each channel. Unallocated funds remain available to all channels.
        </Typography>
      </div>
      <div className={styles.info_banner}>
        <InfoIcon />
        <Typography variant="body-regular" color={carterColors['text-800']}>
          Set an upper limit for channels; if left blank, spending on that channel remains unlimited.
        </Typography>
      </div>

      <div className={styles.channels_grid}>
        {isLoading
          ? Array.from({ length: CHANNEL_SKELETON_COUNT }).map((_, index) => (
              <Skeleton key={index} height={132} variant="rounded" className={styles.skeleton_card} />
            ))
          : activeChannels.map(channel => {
              const channelCode = channel.channelCode as string;
              const item = values.channelConfig?.find(config => config.channel === channelCode) ?? {
                ...DEFAULT_CHANNEL_CONFIG,
                channel: channelCode,
              };

              return (
                <div
                  key={channelCode}
                  className={styles.channel_card}
                  data-enabled={item.enabled}
                  data-testid={`wallet-channel-allocation-${channelCode}`}
                >
                  <div className={styles.channel_card_header}>
                    <div className={styles.channel_label}>
                      {channel.logoUrl && (
                        <img
                          src={channel.logoUrl}
                          alt={channel.channelName || 'Channel'}
                          className={styles.channel_logo}
                        />
                      )}
                      <Typography variant="body-medium" color={carterColors['text-900']} trimLength={24}>
                        {channel.channelName}
                      </Typography>
                    </div>
                    <CarterSwitch
                      size="small"
                      id={`wallet-channel-toggle-${channelCode}`}
                      checked={item.enabled}
                      onChange={() => handleToggleChannel(channelCode, !item.enabled)}
                    />
                  </div>

                  <div className={styles.channel_body}>
                    <CarterInput
                      className={styles.budget_input}
                      width="100%"
                      type="text"
                      placeholder="0"
                      value={item.budget}
                      disabled={!item.enabled}
                      maxLength={15}
                      onChange={({ target }) => handleBudgetChange(channelCode, target.value)}
                      iconProps={{
                        start: [{ icon: <Typography>$</Typography> }],
                        end: [{ icon: <Typography>{values.currency || 'USD'}</Typography> }],
                      }}
                      adjustablePadding={{
                        start: '32px',
                        end: '45px',
                      }}
                    />
                    <div className={styles.allocation_hint}>{renderAllocationHint(item)}</div>
                  </div>
                </div>
              );
            })}
      </div>

      {typeof errors.channelConfig === 'string' && (
        <Typography variant="caption-regular" color={carterColors['red-700']}>
          {errors.channelConfig}
        </Typography>
      )}

      {(hasEnabledAllocation || walletTotal > 0) && (
        <div className={styles.allocated_total}>
          <Typography variant="body-regular" color={carterColors['text-800']}>
            Allocated total
          </Typography>
          <div className={styles.allocated_total_amount}>
            <Typography variant="body-semibold" color={carterColors['text-800']}>
              {formatCurrency(allocatedTotal)}
            </Typography>
            <Typography variant="body-regular" color={carterColors['text-500']}>
              {' '}
              / {formatCurrency(walletTotal)}
            </Typography>
          </div>
        </div>
      )}
    </div>
  );
};

export default WalletOffsiteChannelAllocation;
