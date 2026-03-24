import { carterColors } from 'shyftlabs-dsl';
import { BulkRequest } from 'types';
import { DATE_FORMAT } from '@/common/constants';
import FieldItem from '@/components/field-item/field-item.component';
// TODO: Replace StatusChip with the one from DSL
import StatusChip from '@/components/status-chip/status-chip.component';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { toTitleCase } from '@/common/helpers';
import styles from './bulk-request-basic-details.module.scss';

const BulkRequestBasicDetails = ({ detailsData }: { detailsData: BulkRequest }) => {
  return (
    <div className={styles.container}>
      <FieldItem
        label="Status"
        value={
          <StatusChip label={toTitleCase(detailsData?.status ?? '')} variant={detailsData?.status?.toLowerCase()} />
        }
      />
      <FieldItem label="Errors" value={detailsData?.errorCount ?? '--'} />
      <FieldItem label="Uploaded by" value={detailsData?.ownerName} />
      <FieldItem
        label="Uploaded on"
        value={
          <DateTime
            date={detailsData?.createdAt}
            dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
            hideTime
            dateStyle={{
              variant: 'body-semibold',
              color: carterColors['text-900'],
            }}
          />
        }
      />
      <FieldItem label="Total Records" value={detailsData?.totalCount ?? '--'} />
      <FieldItem label="Campaigns" value={detailsData?.campaignCount ?? '--'} />
      <FieldItem label="Ad Items" value={detailsData?.adItemCount ?? '--'} />
      <FieldItem label="Creatives" value={detailsData?.creativeCount ?? '--'} />
    </div>
  );
};

export default BulkRequestBasicDetails;
