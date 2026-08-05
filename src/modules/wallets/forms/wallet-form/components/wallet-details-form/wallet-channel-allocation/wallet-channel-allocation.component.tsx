import { useEffect, useMemo } from 'react';
import { Callout, Typography } from 'carter-dsl';
import { useFormikContext } from 'formik';
import useSWR from 'swr';
import { SeatResponse } from 'types';
import { Skeleton } from '@/lib/material-ui';
import { formatCurrency } from '@/common/helpers';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import { WalletChannelConfigFormInput, WalletFormInput } from '../../../helper/wallet-form.helper';
import WalletChannelCard from './wallet-channel-card/wallet-channel-card.component';
import styles from './wallet-channel-allocation.module.scss';

const CHANNEL_SKELETON_COUNT = 9;

const DEFAULT_CHANNEL_CONFIG: WalletChannelConfigFormInput = {
  channel: '',
  enabled: false,
  budget: '',
};

const WalletChannelAllocation = () => {
  const { values, setFieldValue, errors } = useFormikContext<WalletFormInput>();
  const dspChannelsService = useMemo(() => new DSPChannelsService(), []);

  const { data: channels, isLoading } = useSWR(
    { key: 'wallet-channel-allocation' },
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

  const walletTotal = Number(values.amount) || Number(values.totalAmount) || 0;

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

  return (
    <div className={styles.channel_allocation_section}>
      <div className={styles.channel_section_header}>
        <Typography variant="label-large">
          Channel budget allocation <span className={styles.optional_label}>(Optional)</span>
        </Typography>
        <Typography variant="body-default" className={styles.subtitle}>
          Allocate a portion of this wallet to each channel. Unallocated funds remain available to all channels.
        </Typography>
      </div>

      <Callout
        variant="info"
        title="Set an upper limit for channels"
        description="Set an upper limit for channels; if left blank, spending on that channel remains unlimited."
      />

      <div className={styles.channels_grid}>
        {isLoading
          ? Array.from({ length: CHANNEL_SKELETON_COUNT }).map((_, index) => (
              <Skeleton key={index} height={132} variant="rounded" className={styles.channel_skeleton} />
            ))
          : activeChannels.map(channel => {
              const channelCode = channel.channelCode as string;
              const item = values.channelConfig?.find(config => config.channel === channelCode) ?? {
                ...DEFAULT_CHANNEL_CONFIG,
                channel: channelCode,
              };

              return (
                <div key={channelCode} data-testid={`wallet-channel-allocation-${channelCode}`}>
                  <WalletChannelCard
                    channelName={channel.channelName || channelCode}
                    logoUrl={channel.logoUrl}
                    enabled={item.enabled}
                    budget={item.budget}
                    currency={values.currency || 'USD'}
                    walletTotal={walletTotal}
                    onToggle={enabled => handleToggleChannel(channelCode, enabled)}
                    onBudgetChange={budget => handleBudgetChange(channelCode, budget)}
                  />
                </div>
              );
            })}
      </div>

      {typeof errors.channelConfig === 'string' && <span className={styles.channel_error}>{errors.channelConfig}</span>}

      {(hasEnabledAllocation || walletTotal > 0) && (
        <div className={styles.allocated_total}>
          <Typography variant="body-default">Allocated total</Typography>
          <div className={styles.allocated_total_amount}>
            <Typography variant="body-strong">{formatCurrency(allocatedTotal)}</Typography>
            <Typography variant="body-default"> / {formatCurrency(walletTotal)}</Typography>
          </div>
        </div>
      )}
    </div>
  );
};

export default WalletChannelAllocation;
