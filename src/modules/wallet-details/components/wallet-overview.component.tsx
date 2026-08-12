import React, { useMemo } from 'react';
import { StatusType, WalletByIdQuery, WalletKind, WalletType } from 'types';
import { Badge, type BadgeStatus, Card, carterColors, OverflowList, Typography } from 'carter-dsl';
import useUser from '@/contexts/user-data/user-data.hook';
import useAccount from '@/contexts/account/account-data.hook';
import { DATE_FORMAT } from '@/common/constants';
import { formatCurrency, toTitleCase } from '@/common/helpers';
import { DateUtils } from '@/components/date-picker/helper/date-utils';
import styles from '../styles/wallet-overview.module.scss';
import WalletStatCard from './wallet-stat-card.component';
import WalletFeeSummary from './wallet-fee-summary.component';

const getStatusBadgeStatus = (status?: string | null): BadgeStatus => {
  switch (status) {
    case StatusType.Active:
      return 'positive';
    case StatusType.Denied:
      return 'negative';
    case StatusType.Paused:
    case StatusType.Draft:
      return 'information';
    case StatusType.Pending:
    case StatusType.Completed:
      return 'brand';
    case StatusType.Inactive:
    default:
      return 'neutral';
  }
};

const formatWalletDate = (date: string, timeZone: string, roundOff = false) => {
  const { finalDate, finalTime } = DateUtils.getFormattedDateTime({
    date,
    timeZone,
    dateFormat: DATE_FORMAT.MMM_DD_YYYY,
    timeFormat: 'HH:mm',
    roundOff,
  });
  return `${finalDate} · ${finalTime}`;
};

const WalletOverview = ({ overview }: { overview?: WalletByIdQuery }) => {
  const { isPublisher } = useUser();
  const { timeZone } = useAccount();
  const { walletById } = overview || {};

  const overviewFields = useMemo(() => {
    if (!walletById) return [];

    const getAdvertisers = () => {
      if (walletById.type === WalletType.AdvertiserSpecific) {
        return walletById.advertiserName ?? '';
      }
      if (walletById.type === WalletType.ParentLevel) {
        return (
          <OverflowList
            items={walletById.parentLevelAdvertisersMapping || []}
            getLabel={item => item.name ?? ''}
            variant="body-strong"
            color={carterColors['neutral-800']}
            length={30}
            noWrap
          />
        );
      }
      return 'All';
    };

    const fields: Array<{
      label: string;
      value: React.ReactNode;
    }> = [
      {
        label: 'Status',
        value: (
          <Badge status={getStatusBadgeStatus(walletById.status)} emphasis="subtle" size="small">
            {toTitleCase(walletById.status as string)}
          </Badge>
        ),
      },
    ];

    if (isPublisher) {
      fields.push({
        label: 'Wallet Type',
        value: toTitleCase(walletById.type),
      });
    }

    if (walletById.parentCompany?.name) {
      fields.push({
        label: 'Parent Company',
        value: walletById.parentCompany.name,
      });
    }

    fields.push(
      {
        label: 'Advertiser',
        value: getAdvertisers(),
      },
      {
        label: 'Created on',
        value: formatWalletDate(walletById.createdAt, timeZone),
      },
      {
        label: 'Created By',
        value: walletById.ownerName ?? '--',
      },
    );

    if (walletById.startDate) {
      fields.push({
        label: 'Start Date',
        value: formatWalletDate(walletById.startDate, timeZone),
      });
    }

    if (walletById.endDate) {
      fields.push({
        label: 'End Date',
        value: formatWalletDate(walletById.endDate, timeZone, true),
      });
    }

    return fields;
  }, [walletById, isPublisher, timeZone]);

  const statCards = useMemo(() => {
    const cards: Array<{
      title: string;
      value: React.ReactNode;
      description?: string;
      variant?: 'brand' | 'active' | 'alert' | 'warning';
    }> = [];
    if (walletById) {
      const isOffsiteWallet = walletById.kind === WalletKind.Offsite;
      cards.push(
        {
          title: 'Total Budget',
          value: formatCurrency(walletById.totalAmount),
          description: `Total Funded`,
          variant: 'brand',
        },
        {
          title: 'Total Available',
          value: formatCurrency(walletById.currentBalance),
          description: `of ${formatCurrency(walletById.totalAmount)} Total`,
          variant: 'active',
        },
        {
          title: 'Ad Spend',
          value: formatCurrency(isOffsiteWallet ? walletById.spend : walletById.adSpent),
          description: isOffsiteWallet ? 'Across all channels' : 'Across all advertisers',
          variant: 'alert',
        },
      );

      if (isOffsiteWallet) {
        cards.push({
          title: 'Billed to date',
          value: formatCurrency(walletById.billedToDate ?? 0),
          description: 'All Invoices',
          variant: 'warning',
        });
      }
    }
    return cards;
  }, [walletById]);

  if (!walletById) return null;

  return (
    <div className={styles.container}>
      <Card>
        <div className={styles.main_section}>
          {overviewFields.map(field => (
            <div key={field.label} className={styles.field}>
              <Typography variant="label-default" color={carterColors['neutral-500']}>
                {field.label}
              </Typography>
              <div className={styles.field_value}>
                {typeof field.value === 'string' ? (
                  <Typography variant="body-strong" color={carterColors['neutral-800']} length={30}>
                    {field.value || '--'}
                  </Typography>
                ) : (
                  field.value
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>
      <div className={`${styles.stat_section} ${walletById.kind === WalletKind.Offsite ? styles.offsite : ''}`}>
        {statCards.map(card => (
          <WalletStatCard
            key={card.title}
            title={card.title}
            value={card.value}
            variant={card.variant}
            description={card.description}
          />
        ))}
      </div>
      {walletById.kind === WalletKind.Offsite && (
        <WalletFeeSummary
          platformFees={walletById.platformFees}
          feeReserveHeld={walletById.reservedBalance}
          mediaFees={walletById.mediaFees}
        />
      )}
    </div>
  );
};

export default WalletOverview;
