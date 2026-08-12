import React, { ChangeEventHandler, useCallback, useMemo, useState } from 'react';
import useSWR from 'swr';
import { SearchField, Table, Typography, carterColors, type TablePaginationState } from 'carter-dsl';
import { AdvertisersQueryVariables, StatusType, Advertiser } from 'types';
import AdvertiserService from '@/services/advertisers/advertisers.service';
import useUser from '@/contexts/user-data/user-data.hook';
import { BrandSelectionOption, BrandSelectionType } from '../../../../../../helper/user-brand-selection.types';
import { getAdvertiserColumns } from '../../../../../../helper/user-brand-selection.helper';
import styles from '../../brand-selection-panel.module.scss';

export interface IAdvertiserSelection {
  selectedItems: Array<BrandSelectionOption>;
  handleAddClick: (item: BrandSelectionOption) => void;
  disabled?: boolean;
  testId?: string;
}

const AdvertiserSelection: React.FC<IAdvertiserSelection> = props => {
  const { selectedItems, handleAddClick, disabled = false, testId = 'advertiser-selection' } = props;
  const { user: loggedInUser } = useUser();
  const advertiserService = useMemo(() => new AdvertiserService(), []);

  const [filters, setFilters] = useState<AdvertisersQueryVariables>({
    page: 1,
    pageSize: 5,
    filters: {
      userId: loggedInUser?.id,
      status: StatusType.Active,
    },
    sort: '+name',
  });

  const { data, isLoading, isValidating } = useSWR({ key: 'user-form-advertisers', filters }, payload =>
    advertiserService.getAllAdvertisers(payload.filters, { silent: true }),
  );

  const handleAddButtonClick = (item: Advertiser) => {
    handleAddClick({
      id: item.id || '',
      type: BrandSelectionType.Advertiser,
      item: {
        name: item.name || '',
        status: item.status === StatusType.Active,
      },
    });
  };

  const isAlreadyAdded = (item: Advertiser) => selectedItems.some(selected => Number(selected.id) === Number(item.id));

  const columns = useMemo(
    () =>
      getAdvertiserColumns({
        handleAddClick: handleAddButtonClick,
        isAlreadyAdded,
        disabled,
        testId,
      }),
    [selectedItems, disabled, testId],
  );

  const handleSearchChange = useCallback<ChangeEventHandler<HTMLInputElement>>(event => {
    const name = event.target.value.trim() || undefined;
    setFilters(prev => {
      if (prev.filters?.name === name) {
        return prev;
      }
      return {
        ...prev,
        page: 1,
        filters: {
          ...prev.filters,
          name,
        },
      };
    });
  }, []);

  const handlePaginationChange = (next: TablePaginationState) => {
    setFilters(prev => ({
      ...prev,
      page: next.pageNo,
      pageSize: next.pageSize,
      sort: next.sort?.[0] ? `${next.sort[0].desc ? '-' : '+'}${next.sort[0].id}` : prev.sort,
    }));
  };

  const totalCount = Number(data?.data?.advertisers?.totalCount) || 0;

  return (
    <div className={styles.tab_content} data-testid={testId}>
      <div className={styles.search_row}>
        <SearchField
          className={styles.search_input}
          placeholder="Search advertiser"
          debounceMs={500}
          onChange={handleSearchChange}
          data-testid="user-search-brands-input"
        />
      </div>
      <Table
        columns={columns}
        data={data?.data?.advertisers?.content?.filter((item): item is Advertiser => item !== null) ?? []}
        loading={isLoading || isValidating}
        embedded
        pageSizeOptions={[5]}
        tableTitle={({ totalCount: count }) => (
          <Typography variant="body-strong" color={carterColors['neutral-500']}>
            Items Found: {count}
          </Typography>
        )}
        pagination={{
          pageNo: filters.page || 1,
          pageSize: filters.pageSize || 5,
          totalCount,
          sort: [{ id: 'name', desc: Boolean(filters.sort?.startsWith('-')) }],
        }}
        onPaginationChange={handlePaginationChange}
        data-testid={`${testId}-table`}
      />
    </div>
  );
};

export default AdvertiserSelection;
