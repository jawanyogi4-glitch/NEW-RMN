import React, { ChangeEventHandler, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import { unionBy } from 'lodash';
import {
  Button,
  SearchField,
  Table,
  TableColumnVisibility,
  TableFilter,
  Typography,
  carterColors,
  type TableFilterValue,
  type TableRef,
} from 'carter-dsl';
import { AdSlot, Placement } from 'types';
import useUser from '@/contexts/user-data/user-data.hook';
import { ChevronRightIcon, PencilIcon } from '@/lib/icons';
import { CircularProgress } from '@/lib/material-ui';
import PlacementService from '@/services/inventory/graphql/placement/placement.service';
import AdSlotService from '@/services/inventory/graphql/adSlot/adSlot.service';
import ROUTES from '@/common/routes';
import { useQueryHelper } from '@/common/query-helper.hook';
import usePlatform from '@/contexts/platform/platform.hook';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import {
  getPlacementFilterGroups,
  getPlacementFilterUpdates,
  getPlacementFilterValue,
} from '../../helper/ad-unit-list.helper';
import { getPlacementAdUnitColumns } from '../../helper/placement-list.helper';
import AdUnitDrawer from '../../components/ad-unit-drawer/ad-unit-drawer.component';
import styles from './placement-list.module.scss';

const PAGE_SIZE = 20;

const PlacementList = () => {
  const router = useRouter();
  const tableRef = useRef<TableRef<AdSlot>>(null);
  const { permission } = useUser();
  const hasInventoryEditAccess = permission?.AD_INVENTORY_PLACEMENTS.fullAccess;
  const placementService = useMemo(() => new PlacementService(), []);
  const adSlotService = useMemo(() => new AdSlotService(), []);
  const { getQueriesForAPI, getFilterQuery, getRegularQuery, updateRegularQuery, updateMultipleFilterQueries } =
    useQueryHelper();
  const platformList = usePlatform({ silent: true });
  const platformOptions = useMemo(
    () => (platformList || []).map(item => ({ label: item.label, value: String(item.value) })),
    [platformList],
  );
  const { enableColumnHiding } = useConfigs();

  const [listState, setListState] = useState<{ page: number; items: Placement[] }>({ page: 1, items: [] });
  const [selectedPlacementId, setSelectedPlacementId] = useState<string>();
  const [adUnitDetailId, setAdUnitDetailId] = useState('');

  const { page, items: placements } = listState;

  const filters = getQueriesForAPI([
    { key: 'name', defaultValue: '' },
    { key: 'slotTypeId' },
    { key: 'platformId', defaultValue: 'all' },
  ] as const);

  const {
    data: placementsData,
    isLoading: isPlacementsLoading,
    isValidating: isPlacementsValidating,
  } = useSWR(
    { key: 'inventory-placements', page, filters },
    () => {
      const { name, platformId, slotTypeId: slotType } = filters;
      return placementService.getPlacements(
        {
          page,
          pageSize: PAGE_SIZE,
          filters: {
            name,
            ...(slotType !== 'all' ? { slotType } : {}),
            ...(platformId !== 'all' ? { platformId } : {}),
            showEmptyPlacements: true,
          },
        },
        { silent: true },
      );
    },
    {
      onSuccess: response => {
        const responseList = (response.content ?? []).filter((item): item is Placement => item != null);
        setListState(prev => ({
          ...prev,
          items: prev.page === 1 ? responseList : unionBy(prev.items, responseList, 'id'),
        }));
        setSelectedPlacementId(prev => prev ?? responseList[0]?.id);
      },
    },
  );

  const selectedPlacement = useMemo(
    () => placements.find(item => item.id === selectedPlacementId),
    [placements, selectedPlacementId],
  );

  const {
    data: adSlots,
    isLoading: isAdSlotsLoading,
    isValidating: isAdSlotsValidating,
  } = useSWR(
    selectedPlacement?.adSlotIds?.length
      ? { key: 'inventory-ad-slots-by-ids', adSlotIds: selectedPlacement.adSlotIds }
      : null,
    () => adSlotService.adSlotsByIds(selectedPlacement?.adSlotIds ?? [], { silent: true }),
  );

  const totalCount = placementsData?.totalCount ?? 0;
  const hasNextPage = placements.length < totalCount;
  const isPlacementsFetching = isPlacementsLoading || isPlacementsValidating;
  const isAdSlotsFetching = isAdSlotsLoading || isAdSlotsValidating;
  const adSlotData = (adSlots?.data?.adSlotsByIds as AdSlot[]) || [];

  const resetPlacementList = () => {
    setListState({ page: 1, items: [] });
    setSelectedPlacementId(undefined);
  };

  const handleScroll = (event: React.UIEvent<HTMLDivElement>) => {
    const { clientHeight, scrollHeight, scrollTop } = event.currentTarget;
    const nearBottom = scrollHeight - scrollTop - clientHeight <= 1;
    if (!nearBottom || isPlacementsFetching || !hasNextPage) return;
    setListState(prev => ({ ...prev, page: prev.page + 1 }));
  };

  const handleDrawerClose = () => setAdUnitDetailId('');

  const onAdUnitDetailsClick = (adUnit: AdSlot) => setAdUnitDetailId(adUnit.id);

  const columns = getPlacementAdUnitColumns({
    hasInventoryEditAccess,
    onAdUnitDetailsClick,
  });

  const handleSearchChange: ChangeEventHandler<HTMLInputElement> = event => {
    const name = event.target.value.trim();
    if (name === (getRegularQuery('name') || '')) return;
    resetPlacementList();
    updateRegularQuery({ name }, { resetPage: false });
  };

  const handleFilterChange = (value: TableFilterValue) => {
    resetPlacementList();
    updateMultipleFilterQueries(getPlacementFilterUpdates({ value }), { resetPage: false });
  };

  const filterGroups = useMemo(() => getPlacementFilterGroups({ platformOptions }), [platformOptions]);
  const filterValue = useMemo(() => getPlacementFilterValue({ getFilterQuery }), [getFilterQuery]);

  return (
    <div className={styles.container}>
      <div className={styles.filters_container}>
        <SearchField
          className={styles.search_input}
          data-testid="placement-search"
          placeholder="Search placement"
          defaultValue={getRegularQuery('name')}
          debounceMs={1000}
          onChange={handleSearchChange}
        />
        <div className={styles.actions}>
          {enableColumnHiding && (
            <TableColumnVisibility tableRef={tableRef as React.RefObject<TableRef<unknown> | null>} />
          )}
          <TableFilter
            groups={filterGroups}
            value={filterValue}
            onValueChange={handleFilterChange}
            triggerAriaLabel="Placement filters"
          />
        </div>
      </div>

      <div className={styles.divider_frame}>
        <Typography variant="body-strong" color={carterColors['text-tertiary']}>
          Items Found: {totalCount}
        </Typography>
      </div>

      <div className={styles.list_detail_container}>
        <div className={styles.placement_list} onScroll={handleScroll}>
          <ul className={styles.placement_list_items}>
            {placements.map((item: Placement) => {
              const isSelected = item.id === selectedPlacementId;
              return (
                <li key={item.id + item.createdAt} className={styles.placement_list_item}>
                  <Button
                    id={item.id ?? undefined}
                    variant="tertiary"
                    hideShadow
                    className={`${styles.list_item} ${isSelected ? styles.selected : ''}`}
                    onClick={() => setSelectedPlacementId(item.id ?? undefined)}
                    data-testid="placement-select"
                    endIcon={
                      <ChevronRightIcon
                        size={24}
                        color={isSelected ? carterColors['brand-700'] : carterColors['text-secondary']}
                      />
                    }
                  >
                    <Typography
                      as="span"
                      variant="body-medium"
                      truncate
                      color={isSelected ? carterColors['brand-700'] : carterColors['text-secondary']}
                      className={styles.title_container}
                    >
                      {item.name ?? ''}
                    </Typography>
                  </Button>
                </li>
              );
            })}
          </ul>
          {isPlacementsFetching && (
            <div className={styles.list_loader}>
              <CircularProgress size={18} sx={{ color: carterColors['brand-600'] }} />
            </div>
          )}
        </div>
        <div className={styles.placement_info}>
          {selectedPlacement && (
            <>
              <div className={styles.placement_info_header}>
                <Typography
                  as="span"
                  variant="body-strong"
                  truncate
                  color={carterColors['text-secondary']}
                  className={styles.placement_name}
                >
                  {selectedPlacement.name}
                </Typography>
                {hasInventoryEditAccess && (
                  <Button
                    variant="secondary"
                    size="small"
                    data-testid="edit-placement-button"
                    startIcon={<PencilIcon size={16} />}
                    onClick={() =>
                      router.push({
                        pathname: `${ROUTES.INVENTORY.EDIT_PLACEMENT}/${selectedPlacement.id}`,
                      })
                    }
                  >
                    Edit placement
                  </Button>
                )}
              </div>
              <Table
                ref={tableRef}
                columns={columns}
                data={adSlotData}
                loading={isAdSlotsFetching}
                tableTitle={<Typography>{`Items Found: ${adSlotData.length || '--'}`}</Typography>}
                fixedColumns={{ right: 1 }}
              />
            </>
          )}
        </div>
      </div>

      <AdUnitDrawer open={Boolean(adUnitDetailId)} handleClose={handleDrawerClose} adUnitId={adUnitDetailId} />
    </div>
  );
};

export default PlacementList;
