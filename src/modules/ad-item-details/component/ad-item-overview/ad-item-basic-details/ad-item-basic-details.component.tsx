import { carterColors, StatusChip } from 'shyftlabs-dsl';
import { DATE_FORMAT, DYNAMIC_APPROVAL_TOOLTIP } from '@/common/constants';
import FieldItem from '@/components/field-item/field-item.component';
import { useAdItemDetailsView } from '@/modules/ad-item-details/context/ad-item-details-view.context';
import { DatabaseZapIcon } from '@/lib/icons';
import { toTitleCase } from '@/common/helpers';
import { getAdItemPriority } from '@/modules/ad-item-details/helper/ad-item-details.helper';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import styles from './ad-item-basic-details.module.scss';

const AdItemBasicDetails = () => {
  const { adItem } = useAdItemDetailsView();
  return (
    <div className={styles.container}>
      <FieldItem
        label="Status"
        value={
          <StatusChip
            label={adItem?.status as string}
            isLive={!!adItem?.isLive}
            {...(!!adItem?.underReview && {
              icon: <DatabaseZapIcon size={20} style={{ marginTop: 8 }} color={carterColors['yellow-700']} />,
              tooltip: DYNAMIC_APPROVAL_TOOLTIP.AD_ITEM,
            })}
          />
        }
      />
      <FieldItem label="Advertiser" value={adItem?.advertiserName} />
      <FieldItem label="Ad Item Type" value={toTitleCase(adItem?.type as string)} />
      <FieldItem label="Priority" value={getAdItemPriority(adItem?.priority as number)} />
      <FieldItem
        label="Created By"
        value={`${adItem?.ownerName} ${adItem?.ownerRoleType ? `(${toTitleCase(adItem.ownerRoleType)})` : ''}`}
      />
      <FieldItem
        label="Created On"
        value={
          <DateTime
            date={adItem?.createdAt}
            dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
            hideTime
            dateStyle={{
              variant: 'body-semibold',
              color: carterColors['text-900'],
            }}
          />
        }
      />
      <FieldItem
        label="Start Date"
        value={
          <DateTime
            date={adItem?.startDate}
            dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
            hideTime
            dateStyle={{
              variant: 'body-semibold',
              color: carterColors['text-900'],
            }}
          />
        }
      />
      <FieldItem
        label="End Date"
        value={
          <DateTime
            date={adItem?.endDate}
            dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
            hideTime
            roundOff
            dateStyle={{
              variant: 'body-semibold',
              color: carterColors['text-900'],
            }}
          />
        }
      />
    </div>
  );
};

export default AdItemBasicDetails;
