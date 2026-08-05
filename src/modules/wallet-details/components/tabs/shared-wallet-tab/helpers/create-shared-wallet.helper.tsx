import unionBy from 'lodash/unionBy';
import { useCallback, useMemo, useState } from 'react';
import useSWR from 'swr';
import { AdItem, AdItemsQueryVariables, Maybe, StatusType } from 'types';
import { Chip, type ChipIntent, NumericDisplay } from 'carter-dsl';
import AdItemService from '@/services/ad-item/ad-item.service';
import TableMoreItem from '@/components/table-more-item/table-more-item.component';
import { toTitleCase } from '@/common/helpers';

type TAdItemListOptions = {
  walletId?: string;
  campaignId?: string;
  sharedWalletId?: string;
  isEditMode?: boolean;
};

const getStatusChipIntent = (status?: string | null): ChipIntent => {
  switch (status) {
    case StatusType.Active:
      return 'positive';
    case StatusType.Inactive:
      return 'inactive';
    case StatusType.Completed:
      return 'neutral';
    case StatusType.Paused:
    case StatusType.Draft:
      return 'warning';
    default:
      return 'neutral';
  }
};

export const useAdItemListForSharedWallet = (options: TAdItemListOptions) => {
  const { walletId, sharedWalletId, campaignId, isEditMode } = options;
  const adItemService = useMemo(() => new AdItemService(), []);
  const [adItemsList, setAdItemsList] = useState<Array<Maybe<AdItem>>>([]);
  const [expandedAdItem, setExpandedAdItem] = useState<Maybe<AdItem> | undefined>();
  const [adItemFilters, setAdItemFilters] = useState<AdItemsQueryVariables>({
    page: 1,
    pageSize: 10,
    filters: {},
  });

  const { data, isLoading, isValidating } = useSWR(
    walletId ? { key: 'linked-ad-items', adItemFilters, walletId, sharedWalletId, campaignId } : null,
    payload =>
      adItemService.getAdItems(
        {
          ...payload.adItemFilters,
          filters: {
            ...payload.adItemFilters.filters,
            walletId: payload.walletId,
            campaignIds: payload.campaignId ? [payload.campaignId] : undefined,
            isSharedWallet: true,
            ...(isEditMode && payload.sharedWalletId && { sharedWalletId: payload.sharedWalletId }),
          },
        },
        { silent: true },
      ),
    {
      onSuccess: response => {
        let newContent = response?.data?.adItems?.content ?? [];
        setAdItemsList(prev => (adItemFilters.page === 1 ? newContent ?? [] : unionBy(prev, newContent, 'id')));
      },
    },
  );

  const handleSearch = useCallback((search?: string) => {
    const nextSearch = search || undefined;
    setAdItemFilters(prev => {
      if ((prev.filters?.search || undefined) === nextSearch) {
        return prev;
      }
      setAdItemsList([]);
      return {
        ...prev,
        page: 1,
        filters: {
          ...prev.filters,
          search: nextSearch,
        },
      };
    });
  }, []);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;

    const BUFFER = 20;

    const isAtBottom = scrollTop + clientHeight >= scrollHeight - BUFFER;

    if (!isAtBottom || isLoading) return;

    const totalContent = Number(data?.data?.adItems?.totalCount ?? 0);
    const fetchedContent = adItemsList.length;

    if (fetchedContent >= totalContent) return;

    setAdItemFilters(prev => ({
      ...prev,
      page: Number(prev?.page) + 1,
    }));
  };

  const handleAdItemExpand = (item: Maybe<AdItem>) => {
    setExpandedAdItem(item);
  };

  const adItemDetailsList = useMemo(() => {
    if (expandedAdItem) {
      return [
        {
          label: 'Platform',
          apply: <TableMoreItem dataKey="name" options={expandedAdItem.platformsMapping ?? []} />,
        },
        {
          label: 'Ad Type',
          apply: expandedAdItem.type,
        },
        {
          label: 'Ad Size',
          apply: <TableMoreItem options={expandedAdItem.adSize?.map(label => ({ label })) ?? []} />,
        },
        {
          label: 'Page Type',
          apply: <TableMoreItem options={expandedAdItem.pageType?.map(label => ({ label })) ?? []} />,
        },
        {
          label: 'Status',
          apply: (
            <Chip
              label={toTitleCase(expandedAdItem.status as string)}
              intent={getStatusChipIntent(expandedAdItem.status)}
              size="small"
            />
          ),
        },
        {
          label: 'Available Balance',
          apply: (
            <NumericDisplay
              value={Number(expandedAdItem.totalBudget) - Number(expandedAdItem.adSpent)}
              fallback="$0"
              trimTo={2}
              mode="currency"
            />
          ),
        },
        {
          label: 'Total Budget',
          apply: (
            <NumericDisplay value={Number(expandedAdItem.totalBudget)} fallback="$0" trimTo={2} mode="currency" />
          ),
        },
        {
          label: 'Advertiser Name',
          apply: expandedAdItem.advertiserName,
        },
      ];
    }
    return [];
  }, [expandedAdItem]);

  return {
    list: adItemsList,
    totalCount: data?.data?.adItems?.totalCount,
    loading: isLoading || isValidating,
    handleSearch,
    handleScroll,
    handleAdItemExpand,
    expandedAdItem,
    adItemDetailsList,
  };
};
