import unionBy from 'lodash/unionBy';
import { useMemo, useState, useEffect } from 'react';
import useSWR from 'swr';
import { AdvertisersQueryVariables } from 'types';
import { carterColors, PriorityFilters, PriorityFiltersProps } from 'shyftlabs-dsl';
import { SelectList } from '@/types/common';
import AdvertiserService from '@/services/advertisers/advertisers.service';

type IAdvertiserDropdown<Type> = Omit<
  PriorityFiltersProps<Type, 'multiple'>,
  'placeholder' | 'options' | 'loading' | 'onSearch' | 'onFocus' | 'onBlur' | 'onScroll'
> & {
  parentCompanyId?: string;
  hideLiveIndicator?: boolean;
};

const AdvertiserDropdown = <Type,>(props: IAdvertiserDropdown<Type>) => {
  const { parentCompanyId, hideLiveIndicator = false, ...restProps } = props;
  const advertiserService = useMemo(() => new AdvertiserService(), []);

  const [advertiserList, setAdvertiserList] = useState<Array<SelectList>>([]);

  const [advertiserFilters, setAdvertiserFilters] = useState<AdvertisersQueryVariables>({
    page: 1,
  });
  const { data, isLoading, isValidating } = useSWR(
    { key: 'advertiserList', filters: advertiserFilters, parentCompanyId },
    payload => {
      const apiParams = {
        ...payload.filters,
        pageSize: 10,
        sort: '+name',
        ...(payload.parentCompanyId && { filters: { parentCompanyIds: [payload.parentCompanyId] } }),
      };
      return advertiserService.getAdvertisersList(apiParams, { silent: false });
    },
    {
      onSuccess: response => {
        const formattedList =
          response?.advertisers?.content.map(item => ({
            label: item?.name as string,
            value: item?.id as string,
            isLive: item?.isLive as boolean,
          })) ?? [];

        setAdvertiserList(prev => {
          const newList = advertiserFilters.page === 1 ? formattedList : unionBy(prev, formattedList, 'value');
          return newList;
        });
      },
    },
  );

  const handleSearch = (name?: string) => {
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
    if (Number(data?.advertisers.totalCount) > advertiserList.length) {
      setAdvertiserFilters(prev => ({
        ...prev,
        page: Number(prev.page) + 1,
      }));
    }
  };

  useEffect(() => {
    if (data?.advertisers?.content && advertiserList.length === 0 && !isLoading && !isValidating) {
      const formattedList = data.advertisers.content.map(item => ({
        label: item?.name as string,
        value: item?.id as string,
        isLive: item?.isLive as boolean,
      }));

      setAdvertiserList(formattedList);
    }
  }, [data, advertiserList.length, isLoading, isValidating]);

  const renderPrefixWithLiveIndicator = (value: Type) => {
    const option = advertiserList.find(o => o.value === value);

    if (hideLiveIndicator) {
      return props.renderPrefix?.(value);
    }

    return (
      <>
        {props.renderPrefix?.(value)}
        {typeof option?.isLive !== 'undefined' && (
          <span
            style={{
              display: 'inline-block',
              width: '2px',
              height: '21px',
              borderRadius: '5%',
              backgroundColor: option.isLive ? carterColors['green-500'] : carterColors['red-500'],
            }}
          />
        )}
      </>
    );
  };

  return (
    <PriorityFilters
      loading={isLoading || isValidating}
      placeholder="Advertisers"
      fallback="All Advertisers"
      options={advertiserList}
      onSearch={handleSearch}
      onScroll={handleScroll}
      testId={restProps.testId}
      searchInputProps={{
        'data-testid': 'campaign-advertiser-filter-first',
      }}
      clearButtonProps={{
        'data-testid': 'campaign-advertiser-filter-last',
      }}
      {...restProps}
      renderPrefix={renderPrefixWithLiveIndicator}
    />
  );
};

export default AdvertiserDropdown;
