import { useMemo } from 'react';
import useSWR from 'swr';
import { carterColors, StatusChip, Typography } from 'shyftlabs-dsl';
import { Maybe, StatusType } from 'types';
import { Skeleton } from '@/lib/material-ui';
import AdItemService from '@/services/ad-item/ad-item.service';
import { toTitleCase } from '@/common/helpers';
import TableMoreItem from '@/components/table-more-item/table-more-item.component';
import FieldItem from '@/components/field-item/field-item.component';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import styles from './ad-item-preview-for-shared-wallet.module.scss';

interface AdItemPreviewCardForSharedWalletProps {
  id?: Maybe<string>;
}

const SKELETON_FIELDS = [
  { id: 'platform', labelWidth: '40%' },
  { id: 'ad-type', labelWidth: '32%' },
  { id: 'ad-size', labelWidth: '36%' },
  { id: 'page-type', labelWidth: '38%' },
  { id: 'available-balance', labelWidth: '52%' },
  { id: 'total-budget', labelWidth: '44%' },
  { id: 'advertiser-name', labelWidth: '48%' },
] as const;

const AdItemPreviewCardSkeleton: React.FC = () => (
  <div className={styles.container}>
    <div className={styles.header}>
      <Skeleton variant="rounded" height={24} className={styles.skeleton_title} />
      <Skeleton variant="rounded" width={80} height={24} className={styles.skeleton_chip} />
    </div>
    <div className={styles.divider} />
    <div className={styles.content}>
      {SKELETON_FIELDS.map(({ id, labelWidth }) => (
        <div key={id} className={styles.skeleton_field}>
          <Skeleton variant="rounded" width={labelWidth} height={14} />
          <Skeleton variant="rounded" width="70%" height={20} className={styles.skeleton_value} />
        </div>
      ))}
    </div>
  </div>
);

const AdItemPreviewCardForSharedWallet: React.FC<AdItemPreviewCardForSharedWalletProps> = ({ id }) => {
  const adItemService = useMemo(() => new AdItemService(), []);
  const { data, isLoading } = useSWR(id ? { key: 'ad-item-for-shared-wallet', id } : null, payload =>
    adItemService.getAdItemById({ id: payload.id }, { silent: true }),
  );
  const adItem = data?.data?.adItemById;

  const getAdItemFields = useMemo(() => {
    return [
      {
        label: 'Platform',
        value: (
          <TableMoreItem
            className={styles.table_more_item}
            variant="compact"
            options={adItem?.platformsMapping ?? []}
            dataKey="name"
          />
        ),
      },
      {
        label: 'Ad Type',
        value: toTitleCase(adItem?.type as string),
      },
      {
        label: 'Ad Size',
        value: (
          <TableMoreItem
            className={styles.table_more_item}
            variant="compact"
            options={adItem?.adSize?.map(label => ({ label })) ?? []}
          />
        ),
      },
      {
        label: 'Page Type',
        value: (
          <TableMoreItem
            className={styles.table_more_item}
            variant="compact"
            options={adItem?.pageType?.map(label => ({ label })) ?? []}
          />
        ),
      },
      {
        label: 'Available Balance',
        value: (
          <NumericHelper
            className={styles.numeric_helper}
            value={Number(adItem?.totalBudget) - Number(adItem?.adSpent)}
            fallback="$0"
            mode="currency"
          />
        ),
      },
      {
        label: 'Total Budget',
        value: (
          <NumericHelper
            className={styles.numeric_helper}
            value={Number(adItem?.totalBudget)}
            fallback="$0"
            mode="currency"
          />
        ),
      },
      { label: 'Advertiser Name', value: adItem?.advertiserName },
    ];
  }, [adItem]);

  if (isLoading && id) {
    return <AdItemPreviewCardSkeleton />;
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <Typography variant="body-large-semibold" color={carterColors['text-900']}>
          {adItem?.name}
        </Typography>
        <StatusChip label={adItem?.status as StatusType} />
      </div>
      <div className={styles.divider} />
      <div className={styles.content}>
        {getAdItemFields.map(field => (
          <FieldItem
            key={field.label}
            label={field.label}
            value={
              typeof field.value === 'string' ? (
                <Typography variant="body-semibold" color={carterColors['text-800']}>
                  {field.value}
                </Typography>
              ) : (
                field.value
              )
            }
          />
        ))}
      </div>
    </div>
  );
};

export default AdItemPreviewCardForSharedWallet;
