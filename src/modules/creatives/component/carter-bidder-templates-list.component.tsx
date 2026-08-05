import { useRouter } from 'next/router';
import { ColumnToggle, DataTable, SearchInput, PriorityFilters } from 'shyftlabs-dsl';
import { useMemo } from 'react';
import useSWR from 'swr';
import { DspChannel, EnumChannelStatus, OffsiteTemplateDto, StatusType } from 'types';
import { createFilterManager } from '@/common/helpers/filter-helper';
import { useQueryHelper } from '@/common/query-helper.hook';
import useDataTableVisibilityHelper, { getSortBy } from '@/common/data-table.helper';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import useUser from '@/contexts/user-data/user-data.hook';
import ClearAllFilter from '@/components/clear-all-filter/clear-all-filter.component';
import OffsiteNativeCreativeService from '@/services/unified-creatives/offsite-native-ad.services';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import ROUTES from '@/common/routes';
import { PlatformScope } from '@/common/constants';
import { showAlert } from '@/redux/actions';
import styles from '../styles/template-list.module.scss';
import { getCarterBidderTemplateColumns } from '../helper/carter-bidder-template-column.helper';

const CarterBidderTemplatesList = () => {
  const router = useRouter();
  const { permission } = useUser();
  const { enableColumnHiding } = useConfigs();
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();
  const { getQueriesForAPI, updateRegularQuery, getRegularQuery, getFilterQuery } = useQueryHelper();

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'channels', defaultValue: '' },
    { key: 'sortType', defaultValue: '-' },
    { key: 'sortBy', defaultValue: 'createdAt' },
  ] as const);

  const filterManager = createFilterManager(
    getFilterQuery,
    [{ key: 'channels', mode: 'multiple' }],
    filters,
    undefined,
    router,
  );

  const dspChannelsService = useMemo(() => new DSPChannelsService(), []);
  const templateService = useMemo(() => new OffsiteNativeCreativeService(), []);

  const { data: dspData } = useSWR(
    { key: 'carter-bidder-template-dsp-channels' },
    () =>
      dspChannelsService.getDSPChannels(
        {
          page: 1,
          pageSize: 100,
          sort: '',
          filters: {
            isActive: true,
            isEnabled: true,
          },
        },
        { silent: true },
      ),
    { revalidateOnFocus: false },
  );

  const activeDspChannels = useMemo(() => {
    const raw = dspData?.content?.filter((c): c is DspChannel => c != null) ?? [];
    return raw.filter(
      c => c.status === EnumChannelStatus.Active && c.isEnabled !== false && (c.totalActiveSeats ?? 0) > 0,
    );
  }, [dspData?.content]);

  const updateTemplateStatus = async (template: OffsiteTemplateDto, updateType: StatusType) => {
    const { createdAt: _createdAt, accountId: _accountId, __typename, ...finalPayload } = template;
    try {
      const updateStatus = await templateService?.updateOffsiteTemplate({
        input: {
          ...finalPayload,
          channels: finalPayload.channels?.map(channel => channel.code),
          enabled: updateType === StatusType.Active,
        },
      });
      if (updateStatus) {
        showAlert({ title: 'Template status updated successfully', variant: 'success' });
        getAllCarterBidderTemplates();
      }
    } catch (_err: any) {
      showAlert({ title: 'Failed to update template status', variant: 'danger' });
    }
  };

  const columns = getCarterBidderTemplateColumns({
    hasFullAccess: permission?.CREATIVE_TEMPLATE.fullAccess,
    onEditClick: (template: OffsiteTemplateDto) => {
      router.push({
        pathname: `${ROUTES.CREATIVE.EDIT_TEMPLATE}/${template.id}`,
        query: { destination: PlatformScope.OffSite },
      });
    },
    onStatusUpdate: (template: OffsiteTemplateDto, updateType: StatusType) =>
      updateTemplateStatus(template, updateType),
  });

  const {
    data,
    isLoading,
    isValidating,
    mutate: getAllCarterBidderTemplates,
  } = useSWR({ key: 'carter-bidder-template-list', filters }, payload => {
    const { pageNo, pageSize, search, channels, sortType, sortBy } = payload.filters;
    const channelsArray = channels && channels !== '' ? channels.split(',').filter(Boolean) : undefined;
    return templateService.getOffsiteTemplates(
      {
        page: Number(pageNo),
        pageSize: Number(pageSize),
        sort: getSortBy(columns, sortType as string, sortBy, 'createdAt'),
        filters: {
          search,
          channels: channelsArray,
        },
      },
      { silent: true },
    );
  });

  const clearAllFilters = filterManager.createClearAllFilters(['tab'], {}, []);

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div className={styles.filters_container}>
          <SearchInput
            key="search-creative-templates"
            placeholder="Search for Unified Templates"
            initialValue={getRegularQuery('search')}
            onSearch={search => {
              updateRegularQuery({ search });
            }}
            data-testid="creative-template-search-input"
          />
          <PriorityFilters
            key={`platform-${router.asPath}`}
            mode="multiple"
            placeholder="Channels"
            fallback="All Channels"
            options={activeDspChannels.map((channel: DspChannel) => ({
              label: channel.name,
              value: channel.code,
            }))}
            initialValue={
              filters.channels && filters.channels !== ''
                ? filters.channels.split(',').map((code: string) => {
                    const channel = activeDspChannels.find(c => c.code === code);
                    return {
                      label: channel?.name || code,
                      value: code,
                    };
                  })
                : undefined
            }
            onChange={selected => {
              const channelValues = Array.isArray(selected)
                ? selected.map(s => s.value).join(',')
                : (selected as { value?: string })?.value || '';
              updateRegularQuery({ channels: channelValues });
            }}
          />
        </div>
        <div className={styles.table_actions}>
          <ColumnToggle
            columnVisibility={columnVisibility}
            columns={columns}
            enableColumnHiding={enableColumnHiding}
            onColumnVisibilityChange={handleColumnVisibilityChange}
          />
          {filterManager.hasAnySelections() && (
            <ClearAllFilter onClearAll={clearAllFilters} className="custom-clear-all" />
          )}
        </div>
      </div>
      <DataTable
        loading={isLoading || isValidating}
        columns={columns}
        data={(data?.content as Array<OffsiteTemplateDto>) ?? []}
        columnVisibility={columnVisibility}
        onColumnVisibilityChange={handleColumnVisibilityChange}
        enableColumnHiding={enableColumnHiding}
        pagination={{
          pageNo: Number(filters.pageNo),
          pageSize: Number(filters.pageSize),
          totalCount: Number(data?.totalCount),
          sort: filters.sortBy ? [{ id: filters.sortBy, desc: filters.sortType === '-' }] : undefined,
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
    </div>
  );
};

export default CarterBidderTemplatesList;
