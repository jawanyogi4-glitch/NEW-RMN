import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { carterColors, Chip, ColumnDef, createColumnHelper, Tooltip } from 'shyftlabs-dsl';
import { UnifiedCreative, UnifiedCreativesQueryVariables } from 'types';
import UnifiedCreativeService from '@/services/unified-creatives/unified-creatives.service';
import { getStatusChipForSocialCampaign } from '@/modules/social-campaigns/helpers/social-campaign-columns.helper';
import TableMoreItem from '@/components/table-more-item/table-more-item.component';
import { convertToTitleCase } from '@/common/helpers';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { DATE_FORMAT } from '@/common/constants';
import { parseTableSort, toApiSort } from '@/common/data-table.helper';
import { LabelToolTip } from '@/components/tooltip';
import { InfoIcon } from '@/lib/icons';
import {
  getCreativeOptionsSocialCampaign,
  useCreativeHelper,
} from '@/modules/social-campaigns/helpers/social-campaign-navigation.helper';
import MoreMenu from '@/components/menu/menu.component';
import useSocialCampaignPermission from '@/contexts/social-campaign-permission/social-campaign-permission.hook';

type TGetUnifiedCreativeListColumns = {
  hasEditAccess?: boolean;
  onViewDetailsClick: (creative: UnifiedCreative) => void;
  onEditClick: (creative: UnifiedCreative) => void;
  onSuspendClick: (creative: UnifiedCreative, handleConfirmSuccess?: () => void | undefined) => void;
  onStatusClick: (creative: UnifiedCreative, handleConfirmSuccess?: () => void | undefined) => void;
};

const getUnifiedCreativeListColumns = (options: TGetUnifiedCreativeListColumns) => {
  const { onViewDetailsClick, onEditClick, onSuspendClick, onStatusClick, hasEditAccess } = options;
  const columnHelper = createColumnHelper<UnifiedCreative>();
  const columns: ColumnDef<UnifiedCreative, any>[] = [];
  columns.push(
    columnHelper.accessor('id', {
      header: 'ID',
      cell: ({ getValue }) => <Chip label={getValue()} disabled />,
    }),
    columnHelper.accessor('name', {
      header: 'Name',
      cell: ({ getValue, row }) => (
        <LabelToolTip
          label={getValue()}
          trimLength={30}
          onClick={() => onViewDetailsClick(row.original)}
          buttonProps={{ style: { color: carterColors['links-blue'], textDecorationLine: 'underline' } }}
        />
      ),
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      cell: ({ row }) => getStatusChipForSocialCampaign(row.original),
    }),
    columnHelper.accessor('type', {
      header: 'Ad Type',
      enableSorting: false,
      cell: ({ getValue }) => convertToTitleCase(getValue()),
    }),
    columnHelper.accessor('size', {
      header: 'Creative Size',
      enableSorting: false,
      cell: info => {
        const sizes = info.getValue();
        if (!sizes || !Array.isArray(sizes)) return '--';
        return <TableMoreItem options={sizes.map((item: string) => ({ label: convertToTitleCase(item) }))} />;
      },
    }),
    columnHelper.accessor('impressions', {
      header: 'Impressions',
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" mode="none" />,
    }),
    columnHelper.accessor('clicks', {
      header: 'Clicks',
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" mode="none" />,
    }),
    columnHelper.accessor('ctr', {
      header: 'CTR',
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" mode="none" />,
    }),
    columnHelper.accessor('cpc', {
      header: 'Average CPC',
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" mode="none" />,
    }),
    columnHelper.accessor('roas', {
      header: 'ROAS',
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" mode="none" />,
    }),
    columnHelper.accessor('createdAt', {
      header: 'Created Date',
      enableSorting: true,
      cell: ({ getValue }) => <DateTime date={getValue()} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
    }),
    columnHelper.accessor('updatedAt', {
      header: 'Updated Date',
      enableSorting: true,
      cell: ({ getValue }) => <DateTime date={getValue()} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
    }),
  );

  if (hasEditAccess) {
    columns.push(
      columnHelper.display({
        header: 'Options',
        enableSorting: false,
        cell: ({ row: { original: row } }) => {
          if (row.status === 'ARCHIVED' || row.status === 'INACTIVE') {
            return (
              <Tooltip title="Creative is archived">
                <InfoIcon />
              </Tooltip>
            );
          } else {
            const options = getCreativeOptionsSocialCampaign(row, {
              onEditClick,
              onStatusClick,
              onSuspendClick,
              onViewDetailsClick,
              hasEditPermission: hasEditAccess,
            });
            return <MoreMenu options={options} />;
          }
        },
      }),
    );
  }
  return columns;
};

type TUnifiedCreativeList = {
  invokeAPI?: boolean;
  onViewDetailsClick: (creative: UnifiedCreative) => void;
};

export const useUnifiedCreativeList = (options: TUnifiedCreativeList) => {
  const { invokeAPI, onViewDetailsClick } = options;
  const unifiedCreativeService = useMemo(() => new UnifiedCreativeService(), []);

  const { handleCreativeEdit, onStatusClick, onSuspendClick } = useCreativeHelper();
  const { hasFullAccess } = useSocialCampaignPermission();

  const [filters, setFilters] = useState<UnifiedCreativesQueryVariables>({
    page: 1,
    pageSize: 5,
    filters: {},
    sort: '+id',
  });

  const {
    data,
    isLoading,
    isValidating,
    mutate: refreshList,
  } = useSWR(invokeAPI && filters.filters.adItemId ? { key: 'unified-creative-list', filters } : null, payload =>
    unifiedCreativeService.getAllUnifiedCreatives(payload.filters, { silent: true }),
  );

  const handlePaginationChange = (pageNo: number, pageSize: number, sort: any[]) => {
    setFilters(prev => ({
      ...prev,
      page: pageNo,
      pageSize: pageSize,
      sort: toApiSort(sort),
    }));
  };

  const totalCount = data?.totalCount ?? 0;

  return {
    loading: isLoading || isValidating,
    pagination: {
      pageNo: filters.page,
      pageSize: filters.pageSize,
      totalCount: totalCount,
      sort: parseTableSort(filters.sort),
    },
    list: data?.content ?? [],
    refreshList,
    setFilters,
    handlePaginationChange,
    columns: getUnifiedCreativeListColumns({
      hasEditAccess: hasFullAccess,
      onEditClick: handleCreativeEdit,
      onSuspendClick: creative => onSuspendClick(creative, refreshList),
      onStatusClick: creative => onStatusClick(creative, refreshList),
      onViewDetailsClick,
    }),
  };
};
