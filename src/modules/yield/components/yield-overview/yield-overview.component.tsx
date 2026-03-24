import React from 'react';
import { YieldGroupByIdQuery } from 'types';
import { carterColors, StatusChip } from 'shyftlabs-dsl';
import FieldItem from '@/components/field-item/field-item.component';
import TableMoreItem from '@/components/table-more-item/table-more-item.component';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { DATE_FORMAT } from '@/common/constants';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import { toTitleCase } from '@/common/helpers';
import { getAdItemPriority } from '@/modules/ad-item-details/helper/ad-item-details.helper';
import styles from './yield-overview.module.scss';

const YieldDetailOverview = ({ yieldGroup }: { yieldGroup: YieldGroupByIdQuery['yieldGroupById'] }) => {
  const {
    linkedSSPs,
    status,
    adType,
    dealType,
    priority,
    createdAt,
    bidType,
    floorPrice,
    floorPriceCurrency,
    ownerName = '--',
  } = yieldGroup;
  const yieldInfo = [
    {
      label: 'Status',
      value: <StatusChip label={status as string} />,
    },
    {
      label: 'Ad Type',
      value: toTitleCase(adType as string),
    },
    {
      label: 'Deal Type',
      value: toTitleCase(dealType as string),
    },
    {
      label: 'Priority',
      value: getAdItemPriority(priority),
    },
    {
      label: 'Linked SSPs',
      value: <TableMoreItem options={linkedSSPs ?? []} dataKey="type" />,
    },
    {
      label: 'Created By',
      value: ownerName,
    },
    {
      label: 'Created On',
      value: (
        <DateTime
          date={createdAt}
          dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
          hideTime
          dateStyle={{
            variant: 'body-semibold',
            color: carterColors['text-900'],
          }}
        />
      ),
    },
  ];
  const yieldInfoSecond = [
    {
      label: 'Floor Price',
      value: <NumericHelper value={floorPrice} mode="currency" fallback="--" />,
    },
    {
      label: 'Currency',
      value: floorPriceCurrency,
    },
  ];

  return (
    <div className={styles.container}>
      <div className={styles.top_section}>
        <div className={styles.first_section}>
          {yieldInfo.map(item => (
            <FieldItem label={item.label} value={item.value} />
          ))}
        </div>
        <div className={styles.second_section}>
          <FieldItem label={'Bid Type'} value={toTitleCase(bidType as string)} />
          <div className={styles.lower_line}>
            {yieldInfoSecond.map(item => (
              <FieldItem label={item.label} value={item.value} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default YieldDetailOverview;
