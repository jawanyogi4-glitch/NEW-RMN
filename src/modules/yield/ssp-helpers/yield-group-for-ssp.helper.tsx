import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { YieldGroupResource, YieldGroupsQueryVariables } from 'types';
import { Typography } from 'shyftlabs-dsl';
import useUser from '@/contexts/user-data/user-data.hook';
import YieldService from '@/services/yield/yield.service';
import { showAlert, showDialog } from '@/redux/actions';
import logger from '@/common/logger';
import { getYieldListColumns } from '../yield-helpers/yield-table.helpers';

const useYieldGroupsForSSPHelper = (options: { sspId: string }) => {
  const { sspId } = options;
  const { permission } = useUser();
  const yieldService = useMemo(() => new YieldService(), []);
  const [filters, setFilters] = useState<YieldGroupsQueryVariables>({
    page: 1,
    pageSize: 10,
    filters: {
      sspIds: sspId ? [sspId] : undefined,
    },
  });

  const {
    data,
    isLoading,
    mutate: refetchYieldGroups,
  } = useSWR(sspId ? { key: 'yield-groups-for-ssp', filters } : null, payload =>
    yieldService.getAllYields(payload.filters, { silent: true }),
  );

  const onStatusClick = async (row: YieldGroupResource, status: string) => {
    const title = `${status} Yield group`;
    showDialog({
      title,
      variant: 'warning',
      description: (
        <Typography>
          This action will {status}
          <strong>{row?.name}</strong> yield, Are you sure you would like to proceed?
        </Typography>
      ),
      confirmButtonProps: {
        label: `Yes, ${status}`,
        onClick: () => {
          yieldService
            .updateYieldStatus({ id: row.id, status })
            .then(resp => {
              if (resp?.updateYieldGroupStatus.id) {
                refetchYieldGroups();
                showAlert({
                  title: 'Yield group status updated successfully',
                  variant: 'success',
                });
              }
            })
            .catch(err => {
              logger.error(err);
            });
        },
      },
      rejectButtonProps: {
        label: 'Cancel',
      },
    });
  };

  const columns = getYieldListColumns({
    hasEditAccess: permission?.YIELD.fullAccess,
    onStatusClick,
  });

  const handlePagination = (page: number, pageSize: number, sort: any) => {
    setFilters(prev => ({
      ...prev,
      page,
      pageSize,
      ...((sort?.[0]?.id || sort?.[0]?.desc) && { sort: `${sort?.[0]?.desc ? '-' : '+'}${sort?.[0]?.id}` }),
    }));
  };

  const handleSearch = (search?: string) => {
    setFilters(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        search,
      },
    }));
  };

  return {
    loading: isLoading,
    columns,
    list: data?.content ?? [],
    pagination: {
      pageNo: Number(filters.page),
      pageSize: Number(filters.pageSize),
      totalCount: Number(data?.totalCount),
    },
    helpers: {
      handlePagination,
      handleSearch,
    },
  };
};

export default useYieldGroupsForSSPHelper;
