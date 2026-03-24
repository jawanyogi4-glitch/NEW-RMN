import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import { unionBy } from 'lodash';
import {
  Button,
  carterColors,
  ColumnToggle,
  DataTable,
  PriorityFilters,
  SearchInput,
  Tooltip,
  Typography,
} from 'shyftlabs-dsl';
import { AdSlot, Placement, SlotType } from 'types';
import { ListItemButton, Drawer } from '@/lib/material-ui';
import useUser from '@/contexts/user-data/user-data.hook';
import { ChevronRightIcon, SearchIcon } from '@/lib/icons';
import PlacementService from '@/services/inventory/graphql/placement/placement.service';
import AdSlotService from '@/services/inventory/graphql/adSlot/adSlot.service';
import { truncateString, updateMultiQueryParam } from '@/common/helpers';
import ROUTES from '@/common/routes';
import { ADTYPE_FILTER_OPTIONS } from '@/common/picker-options';
import { useQueryHelper } from '@/common/query-helper.hook';
import { createFilterManager } from '@/common/helpers/filter-helper';
import usePlatform from '@/contexts/platform/platform.hook';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import ClearAllFilter from '@/components/clear-all-filter/clear-all-filter.component';
import LoadingDots from '@/components/loading-dots/loading-dots.component';
import styles from '../styles/placement-table.module.scss';
import { getPlacementAdUnitColumns } from '../helpers/inventory-column.helper';
import DetailsDrawer from './details-drawer.component';

const PlacementTable = () => {
  const router = useRouter();
  const { permission } = useUser();
  const hasInventoryEditAccess = permission?.AD_INVENTORY_PLACEMENTS.fullAccess;
  const placementService = useMemo(() => new PlacementService(), []);
  const adSlotService = useMemo(() => new AdSlotService(), []);
  const { getQueriesForAPI, getFilterQuery, updateFilterQuery, getRegularQuery, updateRegularQuery } = useQueryHelper();
  const platformList = usePlatform();
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();
  const platformOptions = useMemo(
    () => [{ label: 'All Platforms', value: 'all' }, ...(platformList || [])],
    [platformList],
  );
  const { enableColumnHiding } = useConfigs();

  const [currPlacementList, setCurrPlacementList] = useState<Placement[]>([]);
  const [adUnitDetailId, setAdUnitDetailId] = useState('');
  const [selectedPlacement, setSelectedPlacement] = useState<Placement | undefined>(undefined);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 20 },
    { key: 'name', defaultValue: '' },
    { key: 'slotType', defaultValue: 'all' },
    { key: 'slotTypeId' },
    { key: 'platformId', defaultValue: 'all' },
  ] as const);

  const { data: adSlots, mutate: queryAdSlotIds } = useSWR({ key: 'adSlotsByIds', selectedPlacement }, () => {
    if (selectedPlacement?.adSlotIds) {
      return adSlotService.adSlotsByIds(selectedPlacement?.adSlotIds ?? [], { silent: true });
    }
    return null;
  });

  const { isLoading } = useSWR(
    { key: 'placements', ...router.query, filters },
    () => {
      const { pageNo, pageSize, name, platformId, slotTypeId: slotType } = filters;
      return placementService.getPlacements(
        {
          page: Number(pageNo),
          pageSize: Number(pageSize),
          filters: {
            name,
            platformId: platformId === 'all' ? null : platformId,
            slotType: slotType === 'all' ? null : (slotType as SlotType),
            showEmptyPlacements: true,
          },
        },
        { silent: true },
      );
    },
    {
      onSuccess: response => {
        const responseList = response.content ?? [];
        setTotalCount(response.totalCount ?? 0);
        setSelectedPlacement(responseList[0] ?? undefined);
        setCurrPlacementList(prev => {
          const result = Number(filters.pageNo) === 1 ? responseList : unionBy(prev, responseList, 'id');
          return result.filter((item): item is Placement => item !== null);
        });

        queryAdSlotIds();
      },
    },
  );

  const handleScroll = (target: any) => {
    const { clientHeight, scrollHeight, scrollTop } = target;
    let currPage = Number(filters.pageNo);
    if (scrollHeight - clientHeight === Math.ceil(scrollTop)) {
      currPage += 1;
      updateMultiQueryParam(
        {
          pageNo: currPage.toString(),
        },
        router,
      );
    }
  };

  const handleDrawerClose = () => {
    setDrawerOpen(false);
  };

  const onAdUnitDetailsClick = (adUnit: AdSlot) => {
    setAdUnitDetailId(adUnit.id);
    setDrawerOpen(true);
  };

  const filterManager = createFilterManager(
    getFilterQuery,
    [
      { key: 'platform', mode: 'single' },
      { key: 'slotType', mode: 'single' },
    ],
    { search: filters.name }, // Map name to search for consistency
    undefined,
    router,
  );

  const clearAllFilters = filterManager.createClearAllFilters(['tab'], {}, [() => setSelectedPlacement(undefined)]);

  const columns = getPlacementAdUnitColumns({
    hasInventoryEditAccess,
    onAdUnitDetailsClick,
  });

  return (
    <div>
      <div className={styles.placementContainer}>
        <div className={styles.filters_container}>
          <div className={styles.filters_group}>
            <SearchInput
              key={`search-${router.asPath}`}
              name="name"
              data-testid="placement-search"
              placeholder="Search placement by name"
              initialValue={getRegularQuery('name')}
              debounceTime={1000}
              iconProps={{
                icon: <SearchIcon size={18} />,
                position: 'left',
              }}
              onSearch={search => {
                setSelectedPlacement(undefined);
                updateRegularQuery({ name: search });
              }}
            />
            <PriorityFilters
              key={`platform-${router.asPath}`}
              placeholder="Platform Type"
              initialValue={getFilterQuery('platform')}
              options={platformOptions as any}
              mode="single"
              hideIcon
              onChange={selected => updateFilterQuery('platform', selected)}
            />
            <PriorityFilters
              key={`slotType-${router.asPath}`}
              placeholder="Ad Type"
              initialValue={getFilterQuery('slotType')}
              options={ADTYPE_FILTER_OPTIONS}
              mode="single"
              hideIcon
              onChange={selected => updateFilterQuery('slotType', selected)}
            />
          </div>
          {filterManager.hasAnySelections() && (
            <ClearAllFilter onClearAll={clearAllFilters} className="custom-clear-all" />
          )}
        </div>
        <div className={styles.dividerFrame}>
          <Typography variant="body-semibold" color={carterColors['text-600']}>
            Placement found: {totalCount}
          </Typography>
        </div>
        {currPlacementList.length === 0 && <LoadingDots />}
        <div className={styles.listDetailContainer}>
          <div className={styles.placementList} onScroll={el => handleScroll(el.target)}>
            {!!currPlacementList.length && (
              <ul onScroll={el => handleScroll(el.target)}>
                {currPlacementList.map((item: any) => {
                  return (
                    <ListItemButton
                      key={item.id + item.createdAt}
                      id={item.id}
                      className={`${styles.listItems} ${item.id === selectedPlacement?.id ? styles.selected : ''}`}
                      sx={{ color: carterColors['text-700'] }}
                      onClick={() => setSelectedPlacement(item)}
                      data-testid="placement-select"
                    >
                      <Tooltip className={styles.titleContainer} title={item.name}>
                        {truncateString(item.name, 25)}
                      </Tooltip>
                      <ChevronRightIcon className={styles.arrowIcon} id={item.id} />
                    </ListItemButton>
                  );
                })}
              </ul>
            )}
          </div>
          <div className={styles.placementInfo}>
            {selectedPlacement && (
              <>
                <div className={styles.placementInfoHeader}>
                  <Tooltip title={selectedPlacement?.name}>
                    <Typography variant="body-large-semibold" trimLength={30} color={carterColors['text-700']}>
                      {selectedPlacement.name}
                    </Typography>
                  </Tooltip>
                  {hasInventoryEditAccess && (
                    <Button
                      label="Edit Placement"
                      variant="text-only"
                      size="small"
                      onClick={() =>
                        router.push({
                          pathname: `${ROUTES.INVENTORY.EDIT_PLACEMENT}/${selectedPlacement.id}`,
                        })
                      }
                    />
                  )}
                </div>
                <div className={styles.placement_info_body}>
                  <ColumnToggle
                    columns={columns}
                    enableColumnHiding={enableColumnHiding}
                    columnVisibility={columnVisibility}
                    onColumnVisibilityChange={handleColumnVisibilityChange}
                  />
                </div>
                <div>
                  <DataTable
                    columns={columns}
                    columnVisibility={columnVisibility}
                    onColumnVisibilityChange={handleColumnVisibilityChange}
                    data={(adSlots?.data?.adSlotsByIds as AdSlot[]) || []}
                    loading={isLoading}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      <Drawer anchor="right" onClose={handleDrawerClose} open={drawerOpen}>
        <DetailsDrawer handleClose={handleDrawerClose} adUnit={adUnitDetailId} />
      </Drawer>
    </div>
  );
};

export default PlacementTable;
