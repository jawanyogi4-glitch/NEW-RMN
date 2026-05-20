import React, { useMemo, useState } from 'react';
import { ColumnToggle, DataTable, PriorityFilters, SearchInput } from 'shyftlabs-dsl';
import useSWR from 'swr';
import { Drawer } from '@mui/material';
import { MediaCatalog, MediaCatalogSizeType } from 'types';
import { useRouter } from 'next/router';
import { useQueryHelper } from '@/common/query-helper.hook';
import useUser from '@/contexts/user-data/user-data.hook';
import { SelectList } from '@/types/common';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { MEDIA_FILE_TYPE } from '@/common/picker-options';
import ParentCompanyDropdown from '@/components/dropdowns/parent-company-dropdown.component';
import AdvertiserDropdown from '@/components/dropdowns/advertiser-dropdown.component';
import { showDialog } from '@/redux/actions';
import logger from '@/common/logger';
import MediaLibraryService from '@/services/bulk/media-library/media-library.service';
import { getSortBy } from '@/common/data-table.helper';
import MediaLibraryDetailsDrawerContainer from '../container/media-library-details-drawer.container';
import { getMediaLibraryColumns } from '../helper/media-library-coulmn.helper';
import styles from '../styles/template-list.module.scss';
import MediaLibraryEditDrawerContainer from '../container/media-library-edit-drawer.container';

const MediaLibraryListComponent = () => {
  const { enableColumnHiding } = useConfigs();
  const router = useRouter();
  const { isPublisher } = useUser();
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();
  const {
    getQueriesForAPI,
    updateRegularQuery,
    getRegularQuery,
    updateFilterQuery,
    getFilterQuery,
    updateMultipleFilterQueries,
  } = useQueryHelper();
  const [selectedMediaCatalog, setSelectedMediaCatalog] = useState<string>('');
  const [drawerType, setDrawerType] = useState<'edit' | 'details' | undefined>(undefined);
  const [parentValue, setParentValue] = useState<SelectList | null>(null);
  const [advertiserValue, setAdvertiserValue] = useState<Array<SelectList>>([]);
  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'advertiserId' },
    { key: 'dimension' },
    { key: 'sizeTypeId' },
    { key: 'sortType', defaultValue: '-' },
    { key: 'sortBy', defaultValue: 'createdAt' },
  ] as const);

  const mediaLibraryService = useMemo(() => new MediaLibraryService(), []);

  const {
    data,
    isLoading,
    isValidating,
    mutate: getAllMediaCatalog,
  } = useSWR({ key: 'media-library-list', filters }, payload => {
    const { pageNo, pageSize, search, advertiserId, sizeTypeId, sortBy, sortType } = payload.filters;
    return mediaLibraryService.getMediaCatalog(
      {
        page: Number(pageNo),
        pageSize: Number(pageSize),
        sort: getSortBy(columns, sortType as string, sortBy as string, 'createdAt'),
        filters: {
          search,
          ...(advertiserId?.split(',').length && {
            advertiserIds: advertiserId?.split(',')?.map(item => item),
          }),
          ...(sizeTypeId && { sizeType: sizeTypeId as MediaCatalogSizeType }),
        },
      },
      { silent: true },
    );
  });

  const onDetailsClick = (mediaCatalog: MediaCatalog) => {
    setSelectedMediaCatalog(mediaCatalog?.id ?? '');
    setDrawerType('details');
  };

  const onEditClick = (mediaCatalog: MediaCatalog) => {
    setDrawerType('edit');
    setSelectedMediaCatalog(mediaCatalog?.id ?? '');
  };

  const onSuspendClick = (mediaCatalog: MediaCatalog) => {
    showDialog({
      title: 'Disable Media File ?',
      description: `This action will delete ${mediaCatalog.name}.`,
      variant: 'danger',
      confirmButtonProps: {
        label: 'Yes, Delete',
        onClick: () =>
          mediaLibraryService
            .deleteMediaCatalog({ id: mediaCatalog.id ?? '' })
            .then(() => {
              getAllMediaCatalog();
            })
            .catch(err => {
              logger.error(err);
            }),
      },
      rejectButtonProps: {
        label: 'Cancel',
      },
    });
  };

  const handleDrawerClose = () => setDrawerType(undefined);

  const columns = getMediaLibraryColumns({
    onDetailsClick,
    onEditClick,
    onSuspendClick: mediaCatalog => onSuspendClick(mediaCatalog),
  });

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div className={styles.filters_container}>
          <SearchInput
            placeholder="Search for Templates"
            initialValue={getRegularQuery('search')}
            onSearch={search => {
              updateRegularQuery({ search });
            }}
            data-testid="creative-template-search-input"
          />
          {isPublisher && (
            <ParentCompanyDropdown
              mode="single"
              initialValue={parentValue || undefined}
              onChange={(value: any, advertiserMappings: any) => {
                setParentValue(value);
                setAdvertiserValue(advertiserMappings);
                updateMultipleFilterQueries([
                  { key: 'parent', value: value ? [value] : undefined },
                  { key: 'advertiser', value: advertiserMappings || undefined },
                ]);
              }}
            />
          )}
          <AdvertiserDropdown
            key={`advertiser-${parentValue?.value || 'none'}-${router.asPath}`}
            mode="multiple"
            initialValue={advertiserValue.length > 0 ? advertiserValue : getFilterQuery('advertiser', 'multiple')}
            parentCompanyId={parentValue?.value}
            onChange={value => updateFilterQuery('advertiser', value)}
          />
          <PriorityFilters
            mode="single"
            placeholder="Type"
            fallback="All Types"
            options={MEDIA_FILE_TYPE}
            initialValue={getFilterQuery('sizeType')}
            onChange={selected => updateFilterQuery('sizeType', selected)}
          />
        </div>

        <ColumnToggle
          columnVisibility={columnVisibility}
          columns={columns}
          enableColumnHiding={enableColumnHiding}
          onColumnVisibilityChange={handleColumnVisibilityChange}
        />
      </div>
      <DataTable
        loading={isLoading || isValidating}
        columns={columns}
        data={data?.content ?? []}
        columnVisibility={columnVisibility}
        onColumnVisibilityChange={handleColumnVisibilityChange}
        enableColumnHiding={enableColumnHiding}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.totalCount),
          sort: [{ desc: filters.sortType === '-', id: filters.sortBy ?? 'createdAt' }],
        }}
        onPaginationChange={(pageNo, pageSize, sort) => {
          updateRegularQuery(
            {
              pageNo,
              pageSize,
              sortBy: sort?.[0]?.id,
              sortType: sort?.[0]?.desc ? '-' : '+',
            },
            { resetPage: false },
          );
        }}
      />
      <Drawer anchor="right" onClose={handleDrawerClose} open={drawerType === 'details'}>
        <MediaLibraryDetailsDrawerContainer
          mediaCatalogId={selectedMediaCatalog as string}
          getAllMediaCatalog={() => getAllMediaCatalog()}
          handleDrawerClose={() => handleDrawerClose()}
        />
      </Drawer>
      <Drawer anchor="right" onClose={handleDrawerClose} open={drawerType === 'edit'}>
        <MediaLibraryEditDrawerContainer
          mediaCatalogId={selectedMediaCatalog as string}
          getAllMediaCatalog={() => getAllMediaCatalog()}
          handleDrawerClose={() => handleDrawerClose()}
        />
      </Drawer>
    </div>
  );
};

export default MediaLibraryListComponent;
