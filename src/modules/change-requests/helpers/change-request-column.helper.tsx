import { carterColors, createColumnHelper, StatusChip, Tooltip } from 'shyftlabs-dsl';
import { useRouter } from 'next/router';
import { ChangeRequest, ChangeRequestType } from 'types';
import TableMoreItem from '@/components/table-more-item/table-more-item.component';
import { LabelToolTip } from '@/components/tooltip';
import { FileTextIcon } from '@/lib/icons';
import { DatabaseZapIcon } from '@/lib/icons';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { DATE_FORMAT, DYNAMIC_APPROVAL_TOOLTIP } from '@/common/constants';
import styles from '../styles/change-requests.module.scss';

export const getActiveRequestListColumns = () => {
  const columnHelper = createColumnHelper<ChangeRequest>();
  const router = useRouter();
  const columns: any = [];
  columns.push(
    columnHelper.accessor('campaignName', {
      header: 'Campaign',
      cell: info => (
        <div className={styles.campaign_name}>
          <LabelToolTip
            label={info.getValue() ?? ''}
            url={`/change-requests/details?requestId=${info.row.original.id}&requestType=approval`}
          />
          {info.row.original.type === ChangeRequestType.ActiveUnderReview && (
            <Tooltip title={DYNAMIC_APPROVAL_TOOLTIP.APPROVAL}>
              <DatabaseZapIcon size={18} color={carterColors['yellow-700']} />
            </Tooltip>
          )}
        </div>
      ),
      size: 120,
      enableSorting: true,
    }),
    columnHelper.display({
      id: 'adItemMapping',
      header: 'Ad Items/Creatives',
      cell: info => <TableMoreItem options={info.row.original.adItemMapping} dataKey="name" />,
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('advertiserName', {
      header: 'Advertiser',
      cell: info => <LabelToolTip label={info.getValue() ?? ''} trimLength={40} />,
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('createdAt', {
      header: 'Received On',
      cell: info => <DateTime date={info.getValue()} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('campaignStartDate', {
      header: 'Start Date',
      cell: info => <DateTime date={info.getValue()} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
      size: 120,
      enableSorting: true,
    }),
    columnHelper.display({
      id: 'details',
      header: 'Details',
      cell: info => (
        <FileTextIcon
          size={18}
          cursor="pointer"
          onClick={() => router.push(`/change-requests/details?requestId=${info.row.original.id}&requestType=approval`)}
        />
      ),
      size: 120,
    }),
  );
  return columns;
};

export const getSocialActiveRequestListColumns = () => {
  const columnHelper = createColumnHelper<any>();
  const router = useRouter();
  const columns: any = [];
  columns.push(
    columnHelper.accessor('campaignName', {
      header: 'Campaign',
      cell: info => (
        <LabelToolTip
          label={info.getValue() ?? ''}
          url={`/social-change-requests/details?requestId=${info.row.original.id}&requestType=approval`}
        />
      ),
      size: 120,
      enableSorting: true,
    }),
    columnHelper.display({
      id: 'adItemMapping',
      header: 'Ad Items',
      cell: info => <TableMoreItem options={info.row.original.adItemMapping} dataKey="name" />,
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('advertiserName', {
      header: 'Advertiser',
      cell: info => <LabelToolTip label={info.getValue() ?? ''} trimLength={40} />,
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('createdAt', {
      header: 'Received On',
      cell: info => <DateTime date={info.getValue()} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('campaignStartDate', {
      header: 'Start Date',
      cell: info => <DateTime date={info.getValue()} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
      size: 120,
      enableSorting: true,
    }),
    columnHelper.display({
      id: 'details',
      header: 'Details',
      cell: info => (
        <FileTextIcon
          size={18}
          cursor="pointer"
          onClick={() => router.push(`/change-requests/details?requestId=${info.row.original.id}&requestType=approval`)}
        />
      ),
      size: 120,
    }),
  );
  return columns;
};

export const getArchiveRequestListColumns = () => {
  const columnHelper = createColumnHelper<any>();
  const columns: any = [];
  columns.push(
    columnHelper.accessor('campaignName', {
      header: 'Campaign',
      cell: info => (
        <LabelToolTip
          label={info.getValue() ?? ''}
          url={`/change-requests/details?requestId=${info.row.original.id}&requestType=detail`}
        />
      ),
      size: 120,
      enableSorting: true,
    }),
    columnHelper.display({
      id: 'adItemMapping',
      header: 'Ad Items',
      cell: info => <TableMoreItem options={info.row.original.adItemMapping} dataKey="name" />,
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('advertiserName', {
      header: 'Advertiser',
      cell: info => <LabelToolTip label={info.getValue() ?? ''} trimLength={40} />,
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('createdAt', {
      header: 'Received On',
      cell: info => <DateTime date={info.getValue()} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('updatedAt', {
      header: 'Archived On',
      cell: info => <DateTime date={info.getValue()} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
      size: 120,
      enableSorting: true,
    }),
    columnHelper.accessor('requesterName', {
      header: 'Requested By',
      size: 120,
      enableSorting: false,
    }),
    columnHelper.accessor('approverName', {
      header: 'Approved By',
      size: 120,
      enableSorting: false,
    }),
    columnHelper.display({
      id: 'approved',
      header: 'Status',
      cell: () => <StatusChip label="Complete" variant="active" />,
      size: 120,
    }),
  );

  return columns;
};

export const archiveReqFallback = {
  description: 'Change requests will be archived after they are approved or declined',
  title: 'No Archived Requests  yet',
};
