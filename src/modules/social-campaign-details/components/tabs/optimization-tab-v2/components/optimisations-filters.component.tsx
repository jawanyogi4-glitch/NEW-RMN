import React from 'react';
import Image from 'next/image';
import { Zap } from 'lucide-react';
import { Button, ButtonGroup, carterColors, Typography } from 'shyftlabs-dsl';
import { BudgetPacingChannel, SeverityLevel, StatusFilter } from '../helpers/campaign-optimisations.helper';
import styles from '../styles/campaign-optimisations-tab.module.scss';

const SEV_COLORS: Record<SeverityLevel | 'all', { bar: string; fg: string; bg: string }> = {
  all: { bar: carterColors['text-600'], fg: carterColors['text-700'], bg: carterColors['grey-700'] },
  critical: { bar: carterColors['red-500'], fg: carterColors['grey-100'], bg: carterColors['red-500'] },
  warning: { bar: carterColors['yellow-500'], fg: '#5c3a00', bg: carterColors['yellow-500'] },
  low: { bar: carterColors['brand-300'], fg: carterColors['grey-100'], bg: carterColors['brand-300'] },
};

interface OptimisationsFiltersProps {
  statusFilter: StatusFilter;
  severityFilter: SeverityLevel | null;
  channelFilter: string[];
  statusCounts: { open: number; applied: number; all: number };
  sevCounts: Record<SeverityLevel, number>;
  budgetPacingChannels: BudgetPacingChannel[];
  selectedCount: number;
  bulkApplying: boolean;
  onStatusChange: (status: StatusFilter) => void;
  onSeverityChange: (severity: SeverityLevel | null) => void;
  onChannelChange: (channels: string[]) => void;
  onBulkApply: () => void;
  onClearSelection: () => void;
}

const OptimisationsFilters = ({
  statusFilter,
  severityFilter,
  channelFilter,
  statusCounts,
  sevCounts,
  budgetPacingChannels,
  selectedCount,
  bulkApplying,
  onStatusChange,
  onSeverityChange,
  onChannelChange,
  onBulkApply,
  onClearSelection,
}: OptimisationsFiltersProps) => {
  const statusButtons = [
    { label: `Open (${statusCounts.open})` },
    { label: `Applied (${statusCounts.applied})` },
    { label: `All (${statusCounts.all})` },
  ];

  const severityChips: Array<{ id: SeverityLevel | null; label: string }> = [
    { id: null, label: 'All' },
    { id: 'critical', label: 'Critical' },
    { id: 'warning', label: 'Warning' },
  ];

  const isChannelActive = (channel: BudgetPacingChannel) =>
    channelFilter.some(
      filter =>
        filter === channel.code ||
        filter === channel.name ||
        filter.toLowerCase() === channel.code.toLowerCase() ||
        filter.toLowerCase() === channel.name.toLowerCase(),
    );

  const handleChannelClick = (channel: BudgetPacingChannel) => {
    if (isChannelActive(channel)) {
      onChannelChange([]);
    } else {
      onChannelChange([channel.code]);
    }
  };

  const activeStatusLabel =
    statusFilter === 'open'
      ? `Open (${statusCounts.open})`
      : statusFilter === 'applied'
      ? `Applied (${statusCounts.applied})`
      : `All (${statusCounts.all})`;

  return (
    <>
      <div className={styles.filters_row}>
        <ButtonGroup
          key={activeStatusLabel}
          initialActive={activeStatusLabel}
          buttons={statusButtons}
          onClick={(label: string) => {
            if (label.startsWith('Open')) onStatusChange('open');
            else if (label.startsWith('Applied')) onStatusChange('applied');
            else onStatusChange('all');
          }}
        />
        <div className={styles.severity_chips}>
          {severityChips.map(chip => {
            const on = severityFilter === chip.id;
            const colors = chip.id ? SEV_COLORS[chip.id] : SEV_COLORS.all;
            return (
              <button
                key={String(chip.id)}
                type="button"
                className={styles.severity_chip}
                data-active={on}
                style={
                  on
                    ? {
                        borderColor: colors.bar,
                        background: colors.bg,
                        color: chip.id === 'warning' ? colors.fg : colors.fg,
                      }
                    : undefined
                }
                onClick={() => onSeverityChange(chip.id)}
              >
                {chip.id && (
                  <span
                    className={styles.severity_dot}
                    style={{
                      background: on ? (chip.id === 'warning' ? colors.fg : colors.fg) : colors.bar,
                    }}
                  />
                )}
                {chip.label}
                {chip.id && sevCounts[chip.id] > 0 && <span>{sevCounts[chip.id]}</span>}
              </button>
            );
          })}
        </div>
      </div>

      {(budgetPacingChannels.length > 0 || selectedCount > 0) && (
        <div className={styles.channel_filter_row}>
          <div className={styles.channel_filter_left}>
            {budgetPacingChannels.length > 0 && (
              <>
                <Typography variant="body-regular" color={carterColors['text-800']}>
                  Filter Page by Channel
                </Typography>
                <div className={styles.channel_filter_icons}>
                  {budgetPacingChannels.map(channel => {
                    const isActive = isChannelActive(channel);
                    return (
                      <button
                        key={channel.code}
                        type="button"
                        className={styles.channel_filter_btn}
                        data-active={isActive}
                        onClick={() => handleChannelClick(channel)}
                        title={channel.name}
                      >
                        {channel.logoUrl ? (
                          <Image
                            alt={channel.name}
                            src={channel.logoUrl}
                            width={24}
                            height={24}
                            className={styles.channel_filter_icon}
                            data-active={isActive}
                          />
                        ) : (
                          <span className={styles.channel_filter_icon_fallback} data-active={isActive}>
                            {channel.name.slice(0, 2)}
                          </span>
                        )}
                        <span className={styles.channel_filter_active_dot} data-active={isActive} />
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
          {selectedCount > 0 && (
            <div className={styles.channel_filter_actions}>
              <button type="button" className={styles.bulk_clear_btn} onClick={onClearSelection}>
                Clear
              </button>
              <Button
                label={bulkApplying ? 'Applying…' : `Apply ${selectedCount} selected`}
                size="small"
                variant="primary"
                icon={<Zap size={14} color="#fff" />}
                disabled={bulkApplying}
                onClick={onBulkApply}
              />
            </div>
          )}
        </div>
      )}
    </>
  );
};

export default OptimisationsFilters;
