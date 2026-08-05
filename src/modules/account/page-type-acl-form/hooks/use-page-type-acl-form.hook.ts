import { useEffect, useMemo, useState } from 'react';
import useSWR from 'swr';
import unionBy from 'lodash/unionBy';
import { AdvertisersQueryVariables } from 'types';
import usePlatform from '@/contexts/platform/platform.hook';
import PageTypeService from '@/services/page-type/page-type.service';
import useUser from '@/contexts/user-data/user-data.hook';
import AdvertiserService from '@/services/advertisers/advertisers.service';

export type AdvertiserOption = {
  label: string;
  value: string;
};

export type PageTypeAclFormValues = {
  name: string;
  platformId: string;
  advertiserEligible: boolean;
  advertiserIds: AdvertiserOption[];
};

type SetValues = (values: PageTypeAclFormValues | ((prev: PageTypeAclFormValues) => PageTypeAclFormValues)) => void;

type UsePageTypeAclFormHelpersParams = {
  values: PageTypeAclFormValues;
  setValues: SetValues;
  setFieldValue: (field: string, value: unknown) => void;
  setCategoryID: (id: string) => void;
};

export const ADVERTISER_ACCESS_OPTIONS = [
  { label: 'Allow access to all Advertisers', value: 'true' },
  { label: 'Limit access to specific Advertisers', value: 'false' },
];

export const usePageTypeAclFormHelpers = ({
  values,
  setValues,
  setFieldValue,
  setCategoryID,
}: UsePageTypeAclFormHelpersParams) => {
  const { permission, user } = useUser();
  const isViewOnly = permission?.ACCOUNT_SETUP?.viewAccess;
  const pageTypeService = useMemo(() => new PageTypeService(), []);
  const advertiserService = useMemo(() => new AdvertiserService(), []);

  const [advertiserList, setAdvertiserList] = useState<AdvertiserOption[]>([]);
  const [loadPlatformsData, setLoadPlatformsData] = useState(false);
  const [loadAdvertisersData, setLoadAdvertisersData] = useState(false);
  const [advertiserFilters, setAdvertiserFilters] = useState<AdvertisersQueryVariables>({
    page: 1,
    pageSize: 10,
    filters: {
      userId: !user?.allowAllAdvertisers ? user?.id : undefined,
    },
    sort: '+name',
  });

  const platformList = usePlatform({ blockAPI: !loadPlatformsData, silent: true });

  const { data: advertiserData, isLoading: isAdvertiserLoading } = useSWR(
    { ...advertiserFilters, loadAdvertisersData },
    payload => (payload.loadAdvertisersData ? advertiserService.getAllAdvertisers(payload, { silent: true }) : null),
    {
      onSuccess: response => {
        const advertiserListData =
          response?.data?.advertisers?.content?.map(item => ({
            label: item?.name ?? '',
            value: String(item?.id),
          })) || [];
        setAdvertiserList(prev =>
          advertiserFilters.page === 1 ? advertiserListData : unionBy(prev, advertiserListData, 'value'),
        );
      },
    },
  );

  const { data: pageTypeData } = useSWR({ key: 'page-type-mappings', platformId: values.platformId }, payload =>
    values.platformId
      ? pageTypeService.getPageTypeListWithId(
          {
            filters: {
              platformId: payload.platformId,
            },
          },
          { silent: true },
        )
      : null,
  );

  const pageTypeOptions =
    pageTypeData?.pageTypeMappings?.content?.map(item => ({
      label: item?.name ?? '',
      value: item?.name ?? '',
    })) ?? [];

  useEffect(() => {
    async function fetchPageTypeData() {
      if (!pageTypeData?.pageTypeMappings?.content) {
        return;
      }

      const selectedPageType = pageTypeData.pageTypeMappings.content.find(item => item?.name === values.name);
      if (!selectedPageType) {
        return;
      }

      const updatedData = await pageTypeService.getPageTypeListById({ id: selectedPageType.id ?? '' });
      const selectedAdvertiserData = updatedData?.pageTypeMappingById?.advertisersMapping?.map(item => ({
        label: item?.advertiserName ?? '',
        value: String(item?.id),
      }));

      setValues(prev => ({
        ...prev,
        advertiserIds: selectedAdvertiserData ?? [],
        advertiserEligible: !(selectedAdvertiserData && selectedAdvertiserData.length > 0),
      }));
      setCategoryID(selectedPageType.id ?? '');
    }

    fetchPageTypeData();
  }, [values.name]);

  const advertiserTotalCount = Number(advertiserData?.data?.advertisers?.totalCount) || advertiserList.length;

  const loadPlatforms = () => {
    if (!loadPlatformsData) {
      setLoadPlatformsData(true);
    }
  };

  const loadAdvertisers = () => {
    if (!loadAdvertisersData) {
      setLoadAdvertisersData(true);
    }
  };

  const handleAdvertiserSearch = (name?: string) => {
    if (name !== advertiserFilters.filters?.name) {
      setAdvertiserFilters(prev => ({
        ...prev,
        page: 1,
        filters: {
          ...prev.filters,
          name,
        },
      }));
    }
  };

  const handleAdvertiserPagination = () => {
    if (advertiserTotalCount > advertiserList.length) {
      setAdvertiserFilters(prev => ({
        ...prev,
        page: Number(prev.page) + 1,
      }));
    }
  };

  const handlePlatformChange = (platformId: string) => {
    setValues(prev => ({
      ...prev,
      platformId,
      name: '',
      advertiserIds: [],
    }));
    setCategoryID('');
  };

  const handleAdvertiserChange = (ids: string[]) => {
    const knownAdvertisers = unionBy(values.advertiserIds, advertiserList, 'value');
    setFieldValue(
      'advertiserIds',
      knownAdvertisers.filter(item => ids.includes(item.value)),
    );
  };

  const handleAccessChange = (value: string) => {
    setValues(prev => ({
      ...prev,
      advertiserEligible: value === 'true',
      advertiserIds: [],
    }));
  };

  return {
    isViewOnly,
    platformList,
    pageTypeOptions,
    advertiserList,
    advertiserTotalCount,
    isAdvertiserLoading,
    loadPlatforms,
    loadAdvertisers,
    handlePlatformChange,
    handleAdvertiserChange,
    handleAdvertiserSearch,
    handleAdvertiserPagination,
    handleAccessChange,
  };
};
