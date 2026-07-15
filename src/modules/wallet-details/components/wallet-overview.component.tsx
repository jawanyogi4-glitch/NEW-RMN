import React, { useMemo } from 'react';
import { WalletByIdQuery, WalletKind, WalletType } from 'types';
import { carterColors, StatusChip } from 'shyftlabs-dsl';
import useUser from '@/contexts/user-data/user-data.hook';
import { DATE_FORMAT } from '@/common/constants';
import FieldItem from '@/components/field-item/field-item.component';
import { formatCurrency, toTitleCase } from '@/common/helpers';
import TableMoreItem from '@/components/table-more-item/table-more-item.component';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import styles from '../styles/wallet-overview.module.scss';
import WalletStatCard from './wallet-stat-card.component';

const WalletOverview = ({ overview }: { overview?: WalletByIdQuery }) => {
  const { isPublisher } = useUser();
  const { walletById } = overview || {};

  const overviewFields = useMemo(() => {
    if (!walletById) return [];

    const dateStyle = { fontWeight: 'regular', color: carterColors['text-900'] };

    const getAdvertisers = () => {
      if (walletById.type === WalletType.AdvertiserSpecific) {
        return walletById.advertiserName ?? '';
      }
      if (walletById.type === WalletType.ParentLevel) {
        return <TableMoreItem options={walletById.parentLevelAdvertisersMapping || []} dataKey="name" />;
      }
      return 'All';
    };

    const fields: Array<{
      label: string;
      value: React.ReactNode;
      tooltip?: React.ReactNode;
      className?: string;
    }> = [
      {
        label: 'Status',
        value: <StatusChip label={walletById.status as string} />,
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
        value: (
          <DateTime
            date={walletById.createdAt}
            hideTime
            dateStyle={dateStyle}
            dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
          />
        ),
      },
      {
        label: 'Created By',
        value: walletById.ownerName,
      },
    );

    if (walletById.startDate) {
      fields.push({
        label: 'Start Date',
        value: (
          <DateTime
            date={walletById.startDate}
            hideTime
            dateStyle={dateStyle}
            dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
          />
        ),
      });
    }

    if (walletById.endDate) {
      fields.push({
        label: 'End Date',
        value: (
          <DateTime
            date={walletById.endDate}
            roundOff
            hideTime
            dateStyle={dateStyle}
            dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
          />
        ),
      });
    }

    return fields;
  }, [walletById, isPublisher]);

  const statCards = useMemo(() => {
    const cards: Array<{ title: string; value: React.ReactNode; description?: string }> = [];
    if (walletById) {
      const isOffsiteWallet = walletById.kind === WalletKind.Offsite;
      cards.push(
        {
          title: 'Available Balance',
          value: formatCurrency(walletById.currentBalance),
          description: `of ${formatCurrency(walletById.totalAmount)} Total Fund`,
        },
        {
          title: 'Total Ad Spend',
          value: formatCurrency(walletById.adSpent),
          description: isOffsiteWallet ? 'Across all channels' : 'Across all advertisers',
        },
      );

      if (isOffsiteWallet) {
        cards.push(
          {
            title: 'Total Media Fees',
            value: formatCurrency(walletById.mediaFees),
          },
          {
            title: 'Billed to date',
            value: formatCurrency(walletById.billedToDate ?? 0),
          },
        );
      }
    }
    return cards;
  }, [walletById]);

  if (!walletById) return null;

  return (
    <div className={styles.container}>
      <div className={styles.content_wrapper}>
        <div className={styles.main_section}>
          {overviewFields.map(field => (
            <FieldItem
              key={field.label}
              label={field.label}
              value={field.value}
              tooltip={field.tooltip}
              className={field.className}
            />
          ))}
        </div>
      </div>
      <div className={styles.stat_section}>
        {statCards.map(card => (
          <WalletStatCard key={card.title} title={card.title} value={card.value} description={card.description} />
        ))}
      </div>
    </div>
  );
};

export default WalletOverview;
