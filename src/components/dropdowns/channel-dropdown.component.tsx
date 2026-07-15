import unionBy from 'lodash/unionBy';
import { useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import { SeatFilters } from 'types';
import { PriorityFilters, PriorityFiltersProps } from 'shyftlabs-dsl';
import { SelectList } from '@/types/common';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';

interface IChannelDropdown<Type> {
  filters?: SeatFilters;
  baseList?: Array<Record<'label' | 'value', Type>>;
  dropdownOptions: Omit<
    PriorityFiltersProps<Type, 'single'>,
    'placeholder' | 'options' | 'loading' | 'onSearch' | 'onFocus' | 'onBlur' | 'onScroll'
  >;
}

const ChannelDropdown = <Type,>(props: IChannelDropdown<Type>) => {
  const { dropdownOptions, filters = {}, baseList = [] } = props;
  const dspChannelsService = useMemo(() => new DSPChannelsService(), []);

  const [channelsList, setChannelsList] = useState<Array<SelectList>>(baseList);
  const [search, setSearch] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const blurTimeoutRef = useRef<ReturnType<typeof setTimeout>>();

  const { isLoading, isValidating } = useSWR(
    isFocused ? { key: 'channels-list-for-dropdown', extraFilters: filters } : null,
    payload =>
      dspChannelsService.getSeats(
        {
          filters: {
            isActive: true,
            ...payload.extraFilters,
          },
        },
        { silent: true },
      ),
    {
      dedupingInterval: 0,
      onSuccess: response => {
        const formattedList =
          response
            ?.filter(seat => seat?.channelCode)
            .map(seat => ({
              label: seat?.channelName as string,
              value: seat?.channelCode as string,
            })) ?? [];
        setChannelsList(prev => unionBy(prev, formattedList, 'value'));
      },
    },
  );

  const options = useMemo(() => {
    if (!search) {
      return channelsList;
    }
    const query = search.toLowerCase();
    return channelsList.filter(item => item.label?.toLowerCase().includes(query));
  }, [channelsList, search]);

  const handleSearch = (value?: string) => {
    setSearch(value ?? '');
  };

  return (
    <PriorityFilters
      loading={isLoading || isValidating}
      placeholder="Channels"
      fallback="All"
      options={options}
      onSearch={handleSearch}
      onFocus={() => {
        clearTimeout(blurTimeoutRef.current);
        setIsFocused(true);
      }}
      onBlur={() => {
        blurTimeoutRef.current = setTimeout(() => setIsFocused(false), 500);
      }}
      {...dropdownOptions}
    />
  );
};

export default ChannelDropdown;
