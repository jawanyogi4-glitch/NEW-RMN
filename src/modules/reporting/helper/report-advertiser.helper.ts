import { useMemo, useState } from 'react';
import useSWR from 'swr';
import unionBy from 'lodash/unionBy';
import { AdvertisersQueryVariables, ParentCompaniesQueryVariables } from 'types';
import ParentCompanyService from '@/services/parent-company/parent-company.service';
import useUser from '@/contexts/user-data/user-data.hook';
import AdvertiserService from '@/services/advertisers/advertisers.service';
import { getCreateReportColumns } from './report-list.helper';
import { AdvertiserWithId, ParentCompanyWithId } from './report';

export const useParentCompanyListForReportForm = (config: { isAPIEnabled: boolean }) => {
  const parentCompanyService = useMemo(() => new ParentCompanyService(), []);

  const [parentCompanyFilters, setParentCompanyFilters] = useState<ParentCompaniesQueryVariables>({
    page: 1,
    pageSize: 10,
    sort: '+name',
  });

  const [parentCompaniesList, setParentCompaniesList] = useState<Array<ParentCompanyWithId>>([]);

  const { data, isLoading } = useSWR(
    config.isAPIEnabled
      ? { key: 'parentCompanies-for-report', setParentCompaniesList, filters: parentCompanyFilters }
      : null,
    payload => parentCompanyService.getParentCompanies(payload.filters, { silent: true }),
    {
      onSuccess: response => {
        const list = (response.data?.parentCompanies?.content || []) as ParentCompanyWithId[];
        setParentCompaniesList(prev => (parentCompanyFilters.page === 1 ? list : unionBy(prev, list, 'id')));
      },
    },
  );

  const handleSearch = (name: string) => {
    setParentCompanyFilters(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        name,
      },
    }));
  };

  const handleScroll = () => {
    setParentCompanyFilters(prev => ({
      ...prev,
      page: Number(prev.page) + 1,
    }));
  };

  const getAdvertisers = (parent: ParentCompanyWithId[]) => {
    const adv = parent.reduce(
      (acc, curr) => acc.concat((curr.advertiserMappings as AdvertiserWithId[]) ?? []),
      [] as AdvertiserWithId[],
    );
    return adv;
  };

  return {
    isLoading,
    list: parentCompaniesList,
    columns: getCreateReportColumns('parent'),
    hasNextPage: Number(data?.data?.parentCompanies?.totalCount) > Number(parentCompaniesList.length),
    handleSearch,
    handleScroll,
    getAdvertisers,
  };
};

export const useAdvertiserListForReportForm = (config: { isAPIEnabled: boolean }) => {
  const { user } = useUser();
  const advertiserService = useMemo(() => new AdvertiserService(), []);
  const [advertiserFilters, setAdvertiserFilters] = useState<AdvertisersQueryVariables>({
    page: 1,
    pageSize: 10,
    filters: {
      userId: user?.id,
    },
    sort: '+name',
  });

  const [advertisersList, setAdvertisersList] = useState<AdvertiserWithId[]>([]);

  const { data, isLoading } = useSWR(
    config.isAPIEnabled ? { key: 'advertisers-for-report', filters: advertiserFilters } : null,
    payload => advertiserService.getAllAdvertisers(payload.filters, { silent: true }),
    {
      onSuccess: response => {
        if (!response) {
          setAdvertisersList([]);
          return;
        }
        const list = (response.data?.advertisers.content || []) as AdvertiserWithId[];
        setAdvertisersList(prev => (advertiserFilters.page === 1 ? list : unionBy(prev, list, 'id')));
      },
    },
  );

  const handleSearch = (name: string) => {
    setAdvertiserFilters(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        name,
      },
    }));
  };

  const handleScroll = () => {
    setAdvertiserFilters(prev => ({
      ...prev,
      page: Number(prev.page) + 1,
    }));
  };

  return {
    isLoading,
    list: advertisersList,
    columns: getCreateReportColumns('advertiser'),
    hasNextPage: Number(data?.data?.advertisers?.totalCount) > Number(advertisersList.length),
    handleSearch,
    handleScroll,
  };
};
