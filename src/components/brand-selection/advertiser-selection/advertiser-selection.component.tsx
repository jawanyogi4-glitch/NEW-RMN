import React, { useMemo, useState } from 'react';
import useSWR from 'swr';
import { AdvertisersQueryVariables, StatusType, Advertiser } from 'types';
import AdvertiserService from '@/services/advertisers/advertisers.service';
import useUser from '@/contexts/user-data/user-data.hook';
import SelectionTable from '../../selection-field/selection-table/selection-table.component';
import { BrandSelectionOption, BrandSelectionType } from '../brand-selection.types';
import { getAdvertiserColumns } from '../brand-selection.helpers';

interface IAdvertiserSelection {
  selectedItems: Array<BrandSelectionOption>;
  handleAddClick: (item: BrandSelectionOption) => void;
}

const AdvertiserSelection: React.FC<IAdvertiserSelection> = props => {
  const { selectedItems, handleAddClick } = props;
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

  const { data, isLoading, isValidating } = useSWR({ key: 'advertisers', filters }, payload =>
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

  const columns = getAdvertiserColumns({
    handleAddClick: handleAddButtonClick,
    isAlreadyAdded,
  });

  const handleSearch = (name: string) => {
    setFilters(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        name,
      },
    }));
  };

  const handlePaginationChange = (page: number, pageSize: number) => {
    setFilters(prev => ({
      ...prev,
      page,
      pageSize,
    }));
  };

  return (
    <SelectionTable
      data={data?.data?.advertisers?.content?.filter((item): item is Advertiser => item !== null) ?? []}
      columns={columns}
      loading={isLoading || isValidating}
      config={{
        searchPlaceholder: 'Search Advertiser',
        pageSize: filters.pageSize || undefined,
        pageSizeOptions: [5],
        testId: 'advertiser-selection',
      }}
      pagination={{
        pageNo: filters.page || 1,
        pageSize: filters.pageSize || 5,
        totalCount: Number(data?.data?.advertisers?.totalCount) || 0,
      }}
      onSearch={handleSearch}
      onPaginationChange={handlePaginationChange}
    />
  );
};

export default AdvertiserSelection;
