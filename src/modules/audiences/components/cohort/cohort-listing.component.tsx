import React, { useState } from 'react';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import { Cohort, StatusType } from 'types';
import { ToggleButton, ToggleButtonGroup } from '@mui/material';
import { DataTable, PriorityFilters, SearchInput, Typography, Button, ColumnToggle } from 'shyftlabs-dsl';
import { getFiltersFromQuery } from '@/common/helpers';
import { Drawer } from '@/lib/material-ui';
import { AlertCircleIcon, Rotate, Sync, SyncOff } from '@/lib/icons';
import { getSegments, setSegmentStatus } from '@/services/audience/audience-data-weaver.service';
import CohortDetails from '@/modules/audiences/components/cohort/cohort-details.component';
import { colors } from '@/lib/material-ui/theme';
import useAlert from '@/contexts/alert/alert.hook';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import useDialog from '@/contexts/dialog/dialog.hook';
import logger from '@/common/logger';
import useUser from '@/contexts/user-data/user-data.hook';
import { AUDIENCE_TYPE_OPTIONS, PARTIAL_STATUS_OPTIONS } from '@/common/picker-options';
import { Segment } from '@/models';
import useDateParser from '@/common/hooks/data-parser.hook';
import { RMNToolTip } from '@/components/tooltip';
import { useQueryHelper } from '@/common/query-helper.hook';
import { createFilterManager } from '@/common/helpers/filter-helper';
import useDataTableVisibilityHelper from '@/common/data-table.helper';

import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import ClearAllFilter from '@/components/clear-all-filter/clear-all-filter.component';
import styles from '../../styles/cohort-listing.module.scss';
import { getCohortColumn } from '../../helper/cohort-column.helper';

type CohortType = {
  id: number;
  name: string;
  cohortId: string;
  status: string;
  advertiserList: string[];
  detailLabel: string;
  description: string;
  uploadedFileUrl: string;
  dateAdded: string;
};

const CohortListingComponent = () => {
  const router = useRouter();
  const { showDialog } = useDialog();
  const { showAlert } = useAlert();
  const { user, permission } = useUser();
  const { enableColumnHiding } = useConfigs();
  const { getParsedDate } = useDateParser();
  const hasAudienceEditAccess = permission?.AUDIENCE_KEYS_VALUES.fullAccess;
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();
  const [selectedCohortData, setSelectedCohortData] = useState<CohortType | null>(null);
  const [refreshData, setRefreshData] = useState<boolean>(true);
  const { updateRegularQuery, getFilterQuery, updateFilterQuery } = useQueryHelper();

  const filters = getFiltersFromQuery(
    [
      {
        key: 'pageNo',
        defaultValue: 1,
      },
      {
        key: 'pageSize',
        defaultValue: 10,
      },
      {
        key: 'search',
        defaultValue: '',
      },
      {
        key: 'statusId',
        defaultValue: 'all',
      },
      {
        key: 'typeId',
        defaultValue: 'all',
      },
      {
        key: 'sortBy',
        defaultValue: 'createdAt',
      },
      {
        key: 'sortType',
        defaultValue: '-',
      },
    ],
    router,
  );

  const {
    data: segments,
    isLoading,
    isValidating,
    mutate,
  } = useSWR<{ data: Segment[]; count: number }>(
    {
      key: 'cohorts',
      filters,
      userId: user?.id,
    },
    (payload): Promise<any> => {
      const { pageNo, pageSize, search, statusId: status, typeId: type, sortBy, sortType } = payload.filters;
      const sortKeys: any = {
        name: 'segment_name',
        createdAt: 'created_at',
      };

      const segmentStatus = status !== 'all' ? `eq:${status === StatusType.Active ? 'true' : 'false'}` : '';
      const segmentType = type !== 'all' ? `eq:${type}` : '';
      const sort = `${sortKeys[sortBy]}:${sortType === '+' ? 'asc' : 'desc'}`;
      return getSegments(pageNo, pageSize, search, sort, segmentStatus, segmentType, payload.userId);
    },
    {
      refreshInterval: () => (refreshData ? 10000 : 0),
    },
  );

  const handleCloseDrawer = () => {
    setIsDrawerOpen(false);
    setSelectedCohortData(null);
  };

  const showStatusConfirmation = (row: Cohort) => {
    const isDisabled = !row.isActive;
    showDialog({
      testId: 'enable-disable-dialog',
      title: isDisabled ? 'Enable Audience?' : 'Disable Audience?',
      titleProps: {
        icon: <AlertCircleIcon color={isDisabled ? colors.blue700 : colors.red400} />,
      },
      message: isDisabled
        ? 'This action will enable the audience in this network'
        : 'This action will disable the audience from this network and cannot be used in future targeting.',
      confirmBtnProps: {
        text: isDisabled ? 'Yes, Enable' : 'Yes, Disable',
        color: isDisabled ? 'info' : 'error',
      },
      rejectBtnProps: {
        text: 'Cancel',
        color: 'inherit',
      },
      confirmHandler: async () => {
        await setSegmentStatus([row.id], isDisabled, user?.id!).then(_resp => {
          showAlert(isDisabled ? 'Enabled Successfully' : 'Disabled Successfully', AlertVariant.SUCCESS);
          mutate();
        });
      },
      rejectHandler: () => {},
    });
  };

  const handleMultipleSuspendClick = ({
    selected,
    isActive,
    resetRowSelection,
  }: {
    selected: Segment[];
    isActive: boolean;
    resetRowSelection: (defaultState?: boolean) => void;
  }) => {
    const isDisabled = !isActive;
    showDialog({
      title: isDisabled ? 'Enable Audience(s) ?' : 'Disable Audience(s) ?',
      titleProps: {
        icon: <AlertCircleIcon color={isDisabled ? colors.blue700 : colors.red400} />,
      },
      message: isDisabled
        ? `This action will enable ${selected.length ?? 0} audience(s) in this network`
        : `This action will disable ${
            selected.length ?? 0
          } audience(s) from this network and cannot be used in future targeting..`,
      confirmBtnProps: {
        text: isDisabled ? 'Yes, Enable' : 'Yes, Disable',
        color: isDisabled ? 'info' : 'error',
      },
      rejectBtnProps: {
        text: 'Cancel',
        color: 'inherit',
      },
      confirmHandler: () => {
        setSegmentStatus(
          selected.map((segment: Segment) => segment.id),
          isDisabled,
          user?.id!,
        )
          .then(() => {
            mutate();
            resetRowSelection();
          })
          .catch(err => {
            logger.error(err);
          });
      },
      rejectHandler: () => {},
    });
  };

  const onToggleSyncDataHandler = (value: string) => {
    if (value !== 'refresh') {
      //Case 1 - Enable/Disable Sync
      setRefreshData(prevState => !prevState);
    } else {
      //Case 2 - Refresh data
      mutate();
    }
  };

  const filterManager = createFilterManager(
    getFilterQuery,
    [
      { key: 'status', mode: 'single' },
      { key: 'type', mode: 'single' },
    ],
    filters,
    undefined,
    router,
  );

  const clearAllFilters = () => {
    const basePath = router.asPath.split('?')[0];
    router.replace({
      pathname: basePath,
      query: {
        pageNo: 1,
        pageSize: 10,
        sortBy: 'createdAt',
        sortType: '-',
      },
    });
  };

  const columns = getCohortColumn({
    hasAudienceEditAccess,
    getParsedDate,
    showStatusConfirmation,
    router,
  });

  const handlePaginationChange = (pageNo: number, pageSize: number, sort: any) => {
    updateRegularQuery(
      {
        pageNo,
        pageSize,
        sortBy: sort?.[0]?.id || 'createdAt',
        sortType: sort?.[0]?.desc ? '-' : '+',
      },
      { resetPage: false },
    );
  };

  return (
    <div className={styles.container}>
      <div className={styles.section_head}>
        <div className={styles.audience_actions}>
          <div className={styles.filters}>
            <div className={styles.left_filters}>
              <SearchInput
                key="search-cohort"
                data-testid="search-cohort"
                placeholder="Search for audiences"
                debounceTime={1000}
                initialValue={filters.search}
                onSearch={search => updateRegularQuery({ search })}
              />
              <PriorityFilters
                key={`status-${router.asPath}`}
                data-testid="cohort-status"
                placeholder="Select Status"
                options={PARTIAL_STATUS_OPTIONS}
                mode="single"
                initialValue={getFilterQuery('status')}
                onChange={selected => updateFilterQuery('status', selected)}
              />
              <PriorityFilters
                key={`type-${router.asPath}`}
                data-testid="cohort-type"
                mode="single"
                placeholder="Select Cohort Type"
                initialValue={getFilterQuery('type')}
                onChange={selected => updateFilterQuery('type', selected)}
                options={AUDIENCE_TYPE_OPTIONS}
              />
            </div>
            <div className={styles.end_controls}>
              <ToggleButtonGroup
                exclusive
                size="small"
                color="primary"
                value={refreshData ? 'toggle' : ''}
                onChange={(e, value) => {
                  onToggleSyncDataHandler(value);
                }}
              >
                <ToggleButton value="toggle" aria-label="enable disable sync">
                  <RMNToolTip title="Toggle periodic refresh every 10 seconds">
                    <span className={styles.sync_action}>
                      {refreshData ? <Sync size={16} aria-label="drg" /> : ''}
                      {!refreshData ? <SyncOff size={16} aria-label="drg" /> : ''}
                    </span>
                  </RMNToolTip>
                </ToggleButton>
                <ToggleButton value="refresh" aria-label="refresh data">
                  <RMNToolTip title="Trigger refresh">
                    <Rotate size={16} />
                  </RMNToolTip>
                </ToggleButton>
              </ToggleButtonGroup>
              <ColumnToggle
                columns={columns}
                columnVisibility={columnVisibility}
                enableColumnHiding={enableColumnHiding}
                onColumnVisibilityChange={handleColumnVisibilityChange}
              />
              {filterManager.hasAnySelections() && (
                <ClearAllFilter onClearAll={clearAllFilters} className="custom-clear-all" />
              )}
            </div>
          </div>
        </div>
      </div>
      <div className={styles.section_content}>
        {segments && (
          <DataTable
            columns={columns}
            loading={isLoading || isValidating}
            data={segments.data ?? []}
            pagination={{
              pageNo: Number(filters.pageNo),
              pageSize: Number(filters.pageSize),
              totalCount: Number(segments.count),
              sort: [{ id: filters.sortBy ?? 'createdAt', desc: filters.sortType === '-' }],
            }}
            enableColumnHiding={enableColumnHiding}
            columnVisibility={columnVisibility}
            onColumnVisibilityChange={handleColumnVisibilityChange}
            onPaginationChange={handlePaginationChange}
            enableRowSelection={hasAudienceEditAccess}
            renderActionButton={(selected, rowInstance) => {
              if (selected.length) {
                {
                  selected.some(item => item.isActive) && selected.some(item => !item.isActive) && (
                    <Typography>No Actions Available</Typography>
                  );
                }
                const { resetRowSelection } = rowInstance;
                if (selected.every(item => item.isActive)) {
                  return (
                    <Button
                      label="Disable Audience"
                      variant="danger"
                      size="small"
                      onClick={() => handleMultipleSuspendClick({ selected, isActive: true, resetRowSelection })}
                    />
                  );
                }
                if (selected.every(item => !item.isActive)) {
                  return (
                    <Button
                      label="Enable Audience"
                      size="small"
                      onClick={() => handleMultipleSuspendClick({ selected, isActive: false, resetRowSelection })}
                    />
                  );
                }
                return <Typography>No actions available</Typography>;
              }
              return null;
            }}
          />
        )}
      </div>
      <Drawer
        data-testid="cohort-details-drawer"
        anchor="right"
        onClose={handleCloseDrawer}
        PaperProps={{
          style: {
            width: '33%',
          },
        }}
        open={isDrawerOpen}
      >
        {selectedCohortData && <CohortDetails selectedCohortData={selectedCohortData} onClose={handleCloseDrawer} />}
      </Drawer>
    </div>
  );
};

export default CohortListingComponent;
