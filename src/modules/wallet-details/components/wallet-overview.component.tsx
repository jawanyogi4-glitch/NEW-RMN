import React from 'react';
import { WalletByIdQuery, WalletType } from 'types';
import { carterColors, StatusChip, Typography } from 'shyftlabs-dsl';
import useUser from '@/contexts/user-data/user-data.hook';
import useDateParser from '@/common/hooks/data-parser.hook';
import { DATE_FORMAT } from '@/common/constants';
import FieldItem from '@/components/field-item/field-item.component';
import { formatCurrency, toTitleCase } from '@/common/helpers';
import TableMoreItem from '@/components/table-more-item/table-more-item.component';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import styles from '../styles/wallet-overview.module.scss';

const WalletOverview = ({ overview }: { overview?: WalletByIdQuery }) => {
  const { isPublisher } = useUser();
  const { getParsedDate } = useDateParser();
  const { walletById } = overview || {};

  if (!walletById) return null;

  const getAdvertisers = () => {
    if (walletById.type === WalletType.AdvertiserSpecific) {
      return walletById.advertiserName ?? '';
    }
    if (walletById.type === WalletType.ParentLevel) {
      return <TableMoreItem options={walletById.parentLevelAdvertisersMapping || []} dataKey="name" />;
    }
    return 'All';
  };

  return (
    <div className={styles.container}>
      <div className={styles.content_wrapper}>
        <div className={styles.main_section}>
          <FieldItem label="Wallet ID" value={walletById.id} />
          <FieldItem label="Status" value={<StatusChip label={walletById.status as string} />} />

          {isPublisher && <FieldItem label={'Wallet Type'} value={toTitleCase(walletById.type)} />}

          {walletById.parentCompany?.name && <FieldItem label="Parent Company" value={walletById.parentCompany.name} />}

          <FieldItem label="Advertiser" value={getAdvertisers()} />
          <FieldItem label="Created on" value={getParsedDate(walletById.createdAt, DATE_FORMAT.MMM_DD_YYYY_HH_MM)} />
          <FieldItem
            label="Available Balance"
            tooltip="The amount of fund that can be allocated to different ad items."
            value={formatCurrency(walletById.currentBalance)}
          />
          <FieldItem
            label="Total Ad Spend/ Total Fund"
            className={styles.fund_width}
            tooltip={
              <>
                <Typography color={carterColors['brand-600']}>
                  Total Ad Spend is the amount already spent by ad items that are associated with this wallet to date.
                </Typography>
                <br />
                <Typography color={carterColors['brand-600']}>
                  Total Fund refers to the amount of fund within this wallet.
                </Typography>
              </>
            }
            value={`${formatCurrency(walletById.adSpent as number)} / ${formatCurrency(walletById.totalAmount)}`}
          />
          {walletById.startDate && (
            <FieldItem
              label="Start Date"
              value={
                <DateTime
                  date={walletById.startDate}
                  hideTime
                  dateStyle={{ fontWeight: 'Semibold', color: carterColors['text-900'] }}
                  dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
                />
              }
            />
          )}

          {walletById.endDate && (
            <FieldItem
              label="End Date"
              value={
                <DateTime
                  date={walletById.endDate}
                  roundOff
                  hideTime
                  dateStyle={{ fontWeight: 'Semibold', color: carterColors['text-900'] }}
                  dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
                />
              }
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default WalletOverview;
