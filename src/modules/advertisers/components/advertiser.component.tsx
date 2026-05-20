import React, { useState, useMemo, useEffect } from 'react';
import useSWR from 'swr';
import { useRouter } from 'next/router';
import { Drawer } from '@mui/material';
import { Advertiser, InputMaybe, StatusType } from 'types';
import { ColumnToggle, DataTable, SearchInput, PriorityFilters, Button, Typography } from 'shyftlabs-dsl';
import { showAlert } from '@/redux/actions';
import { AlertCircleIcon } from '@/lib/icons';
import AdvertiserService from '@/services/advertisers/advertisers.service';
import { colors } from '@/lib/material-ui/theme';
import { showDialog } from '@/redux/actions';
import { ADVERTISER_TYPES, PARTIAL_STATUS_OPTIONS } from '@/common/picker-options';
import useUser from '@/contexts/user-data/user-data.hook';
import { useParentCompanyForDropdown } from '@/contexts/parent-companies/parent-company.hook';
import { useQueryHelper } from '@/common/query-helper.hook';
import { createFilterManager } from '@/common/helpers/filter-helper';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import ClearAllFilter from '@/components/clear-all-filter/clear-all-filter.component';
import useAccountFeatures from '@/contexts/account-features/account-features.hook';
import { getSortBy } from '@/common/data-table.helper';
import styles from '../styles/advertisers.module.scss';
import { getAdvertiserListColumns } from '../helpers/advertiser-column.helper';
import UsersDrawer from './users-drawer.component';

const AdvertiserComponent = () => {
  const router = useRouter();
  const { enableColumnHiding } = useConfigs();
  const advertiserService = useMemo(() => new AdvertiserService(), []);
  const { permission } = useUser();
  const { platformScope } = useAccountFeatures();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerProperty, setDrawerProperty] = useState<Advertiser>();

  const {
    parentCoList: parentCompanyList,
    isLoading: isLoadingParentCompany,
    handleScroll: handleParentCompanyScroll,
    handleSearch: handleParentCompanySearch,
  }: {
    parentCoList: any;
    isLoading: boolean;
    handleScroll: () => void;
    handleSearch: () => void;
  } = useParentCompanyForDropdown();

  const handleAdvertiserDrawerOpen = (dataRow: Advertiser) => {
    setDrawerProperty(dataRow);
    setIsDrawerOpen(true);
  };

  const handleDrawerClose = () => {
    setIsDrawerOpen(false);
  };

  const handleUpdateStatus = (advertiser: Advertiser) => {
    const isActive = advertiser.status === StatusType.Active;
    showDialog({
      title: isActive ? 'Disable Advertiser ?' : 'Enable Advertiser ?',
      icon: () => <AlertCircleIcon color={isActive ? colors.red400 : colors.blue700} />,
      description: isActive
        ? `This action will disable ${advertiser.name} from this network and cannot be linked for all purposes.`
        : `This action will enable ${advertiser.name} in this network.`,
      confirmButtonProps: {
        label: isActive ? 'Yes, Disable' : 'Yes, Enable',
        color: isActive ? 'error' : 'info',
        'data-testid': isActive ? 'advertiser-confirm-disable-button' : 'advertiser-confirm-enable-button',
        onClick: () =>
          advertiserService
            .updateAdvertiserStatus(advertiser.id as string, isActive ? StatusType.Inactive : StatusType.Active)
            .then(() => {
              getAllAdvertisersMutate();
              // showAlert(
              //   'Advertiser status successfully updated',
              //   AlertVariant.SUCCESS,
              //   'advertiser-status-update-message',
              // );
              showAlert({
                title: 'Advertiser status successfully updated',
                variant: 'success',
                testId: 'advertiser-status-update-message',
              });
            })
            .catch(() => {}),
      },
      rejectButtonProps: {
        label: 'Cancel',
        color: 'inherit',
      },
    });
  };

  const handleMultiStatusUpdates = ({ selected: advertisers, status, resetRowSelection }: any) => {
    const isActive = status === StatusType.Active;
    showDialog({
      title: isActive ? 'Disable Advertiser(s) ?' : 'Enable Advertiser(s) ?',
      icon: () => <AlertCircleIcon color={isActive ? colors.red400 : colors.blue700} />,
      description: isActive
        ? `This action will disable ${advertisers.length} Advertisers from this network and cannot be linked for all purposes.`
        : `This action will enable ${advertisers.length} Advertisers in this network.`,
      confirmButtonProps: {
        label: isActive ? 'Yes, Disable' : 'Yes, Enable',
        color: isActive ? 'error' : 'info',
        'data-testid': isActive ? 'advertiser-confirm-disable-button' : 'advertiser-confirm-enable-button',
        onClick: () =>
          advertiserService
            .multiStatusChangeAdvertiserById(advertisers, isActive ? StatusType.Inactive : StatusType.Active)
            .then(res => {
              resetRowSelection([]);
              getAllAdvertisersMutate();
              // showAlert(res.msg, AlertVariant.SUCCESS);
              showAlert({ title: res.msg, variant: 'success' });
            })
            .catch(() => {}),
      },
      rejectButtonProps: {
        label: 'Cancel',
        color: 'inherit',
      },
    });
  };

  const { getQueriesForAPI, getRegularQuery, getFilterQuery, updateRegularQuery, updateFilterQuery } = useQueryHelper();
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'name' },
    { key: 'statusId' },
    { key: 'typeId' },
    { key: 'parentCompanyId' },
    { key: 'sortBy', defaultValue: 'createdAt' },
    { key: 'sortType', defaultValue: '-' },
  ] as const);

  const {
    data,
    isLoading,
    isValidating,
    mutate: getAllAdvertisersMutate,
  } = useSWR(
    {
      key: 'advertisers',
      filters,
    },
    payload => {
      const {
        pageNo,
        pageSize,
        name,
        typeId: type,
        statusId: status,
        parentCompanyId: parentCompanyIds,
        sortType,
        sortBy,
      } = payload.filters;
      return advertiserService.getRestrictedAdvertisersList(
        {
          page: Number(pageNo),
          pageSize: Number(pageSize),
          filters: {
            name,
            parentCompanyIds:
              parentCompanyIds === 'all' ? undefined : (parentCompanyIds as unknown as InputMaybe<string[]>),
            type: type === 'all' ? undefined : type,
            status: status === 'all' ? undefined : status,
          },
          sort: getSortBy(columns, sortType as string, sortBy as string, 'createdAt'),
        },
        { silent: true },
      );
    },
  );

  useEffect(() => {
    const pageSize = Number(filters.pageSize);
    if (data?.advertisers.totalCount && pageSize) {
      if (Number(filters.pageNo) > Math.ceil(data?.advertisers.totalCount / pageSize)) {
        updateRegularQuery(
          {
            pageNo: Math.ceil(data?.advertisers.totalCount / pageSize),
          },
          { resetPage: false },
        );
      }
    }
  }, [data?.advertisers.totalCount]);

  const filterManager = createFilterManager(
    getFilterQuery,
    [
      { key: 'status', mode: 'single' },
      { key: 'type', mode: 'single' },
      { key: 'parentCompany', mode: 'single' },
    ],
    { search: filters.name }, // Map name to search for consistency
    undefined,
    router,
  );

  const clearAllFilters = filterManager.createClearAllFilters(
    [], // no parameters to preserve
    {
      pageNo: 1,
      pageSize: 10,
      sortBy: 'createdAt',
      sortType: '-',
    },
    [],
  );

  const columns = getAdvertiserListColumns({
    hasAdvertiserEditAccess: permission?.ADVERTISER_MANAGEMENT.fullAccess,
    handleAdvertiserDrawerOpen,
    handleUpdateStatus,
    hasOffsiteAccess: platformScope.offsite,
  });
  const handlePaginationChange = (pageNo: number, pageSize: number, sort: any) => {
    updateRegularQuery(
      {
        pageNo,
        pageSize,
        sortBy: sort?.[0].id,
        sortType: sort?.[0].desc ? '-' : '+',
      },
      { resetPage: false },
    );
  };
  return (
    <div className={styles.tab_container}>
      <div className={styles.header_container}>
        <div className={styles.filter_container}>
          <SearchInput
            key="search-advertiser"
            data-testid="search-advertiser"
            placeholder="Search for Advertisers"
            initialValue={getRegularQuery('name')}
            debounceTime={1000}
            onSearch={(search: any) => updateRegularQuery({ name: search })}
          />
          <PriorityFilters
            key={`status-${router.asPath}`}
            data-testid="filter-status"
            placeholder="Status"
            initialValue={getFilterQuery('status')}
            options={PARTIAL_STATUS_OPTIONS}
            mode="single"
            hideIcon
            isOptionEqualToValue={(opt, val) => opt.value === val?.value}
            onChange={selected => updateFilterQuery('status', selected)}
          />
          <PriorityFilters
            key={`type-${router.asPath}`}
            data-testid="filter-categories"
            placeholder="All Categories"
            initialValue={getFilterQuery('type')}
            options={[{ label: 'All Categories', value: 'all' }, ...ADVERTISER_TYPES]}
            mode="single"
            hideIcon
            isOptionEqualToValue={(opt, val) => opt.value === val?.value}
            onChange={selected => updateFilterQuery('type', selected)}
          />
          <PriorityFilters
            key={`parentCompany-${router.asPath}`}
            placeholder="Parent Company"
            initialValue={getFilterQuery('parentCompany')}
            loading={isLoadingParentCompany}
            mode="single"
            hideIcon
            isOptionEqualToValue={(opt, val) => opt.value === val?.value}
            options={parentCompanyList}
            onSearch={handleParentCompanySearch}
            onScroll={handleParentCompanyScroll}
            onChange={selected => updateFilterQuery('parentCompany', selected)}
          />
        </div>

        <div className={styles.end_controls}>
          <ColumnToggle
            columns={columns}
            enableColumnHiding={enableColumnHiding}
            columnVisibility={columnVisibility}
            onColumnVisibilityChange={handleColumnVisibilityChange}
          />
          <ClearAllFilter isVisible={filterManager.hasAnySelections()} onClick={clearAllFilters} />
        </div>
      </div>

      <DataTable
        columns={columns}
        columnVisibility={columnVisibility}
        onColumnVisibilityChange={handleColumnVisibilityChange}
        enableColumnHiding={enableColumnHiding}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.advertisers.totalCount),
          sort: [{ id: filters.sortBy ?? 'createdAt', desc: filters.sortType === '-' }],
        }}
        enableRowSelection={permission?.ADVERTISER_MANAGEMENT.fullAccess}
        loading={isLoading || isValidating}
        data={(data?.advertisers.content as Advertiser[]) || []}
        onPaginationChange={handlePaginationChange}
        renderActionButton={(selected, rowInstance) => {
          if (selected.length) {
            {
              selected.some(item => item.status === StatusType.Active) &&
                selected.some(item => item.status === StatusType.Inactive) && (
                  <Typography>No Actions Available</Typography>
                );
            }
            const { resetRowSelection } = rowInstance;
            // TODO: Update Styles for Action Button
            if (selected.every(item => item.status === StatusType.Active)) {
              return (
                <Button
                  label="Disable Advertiser"
                  size="small"
                  variant="danger"
                  onClick={() => handleMultiStatusUpdates({ selected, status: StatusType.Active, resetRowSelection })}
                />
              );
            }
            if (selected.every(item => item.status === StatusType.Inactive)) {
              return (
                <Button
                  label="Enable Advertiser"
                  size="small"
                  variant="secondary"
                  onClick={() => handleMultiStatusUpdates({ selected, status: StatusType.Inactive, resetRowSelection })}
                />
              );
            }
            return <Typography>No actions available</Typography>;
          }
          return null;
        }}
      />
      <Drawer anchor="right" onClose={handleDrawerClose} open={isDrawerOpen}>
        {drawerProperty && <UsersDrawer handleClose={handleDrawerClose} advertiser={drawerProperty} />}
      </Drawer>
    </div>
  );
};

export default AdvertiserComponent;
