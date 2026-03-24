import { DataTable, SearchInput } from 'shyftlabs-dsl';
import { useMemo, useState } from 'react';
import { AdSlot, AdSlotFilters, GetAdSlotsQueryVariables } from 'types';
import useSWR from 'swr';
import { useFormikContext } from 'formik';
import AdSlotService from '@/services/inventory/graphql/adSlot/adSlot.service';
import { AdItemUnitType } from '@/common/constants';
import { getAdUnitColumnsForAdItemForm, PageAdUnitOption } from '../../../helper/ad-unit-placement-field.helper';
import styles from '../../../styles/sections/common/ad-unit-placement-selection.module.scss';
import { AdItemFormInput } from '../../../helper/ad-item-form-types';

interface IAdUnitSelectionField {
  selectedItems: Array<PageAdUnitOption>;
  handleAddClick: (item: PageAdUnitOption) => void;
}

const AdUnitSelectionField: React.FC<IAdUnitSelectionField> = props => {
  const { selectedItems, handleAddClick } = props;
  const adSlotService = useMemo(() => new AdSlotService(), []);
  const { values } = useFormikContext<AdItemFormInput>();

  const baseFilters: AdSlotFilters = {
    adSize: values.adSize?.map(item => item.value),
    platformIds: values.platformIds?.map(item => item.value),
    pageType: values.pageType as string[],
    advertiserId: values.advertiserId,
    slotType: values.type as any,
  };

  const [adUnitFilters, setAdUnitFilters] = useState<GetAdSlotsQueryVariables>({
    page: 1,
    pageSize: 5,
    filters: {},
  });

  const handleAddButtonClick = (item: AdSlot) => {
    handleAddClick({
      id: item.id,
      item: { id: item.id, name: item.name as string, status: !!item.status },
      type: AdItemUnitType.AdSlot,
    });
  };

  const isAlreadyAdded = (item: AdSlot) => selectedItems.some(selected => Number(selected.id) === Number(item.id));

  const { data, isLoading, isValidating } = useSWR(
    { key: 'ad-slot-list', filters: adUnitFilters, baseFilters },
    payload =>
      adSlotService.getAllAdSlots(
        {
          ...payload.filters,
          filters: {
            ...payload.filters.filters,
            ...payload.baseFilters,
          },
        },
        {
          silent: true,
        },
      ),
  );

  const columns = getAdUnitColumnsForAdItemForm({ handleAddClick: handleAddButtonClick, isAlreadyAdded });

  return (
    <div className={styles.container}>
      <SearchInput
        placeholder="Search Ad Unit"
        className={styles.search_input}
        onSearch={name =>
          setAdUnitFilters(prev => ({
            ...prev,
            page: 1,
            filters: {
              ...prev.filters,
              name,
            },
          }))
        }
        data-testid='aditem-search-adunit-input'
      />
      <DataTable
        data={(data?.data?.adSlots?.content as Array<AdSlot>) ?? []}
        columns={columns}
        loading={isLoading || isValidating}
        skeletonLength={adUnitFilters.pageSize ?? 5}
        fixedColumns={{ left: 0, right: 0 }}
        pagination={{
          pageNo: Number(adUnitFilters.page),
          pageSize: Number(adUnitFilters.pageSize),
          totalCount: Number(data?.data.adSlots?.totalCount),
        }}
        onPaginationChange={(page, pageSize) => {
          setAdUnitFilters(prev => ({
            ...prev,
            page,
            pageSize,
          }));
        }}
        pageSizeOptions={[5]}
        paginationButton={{
          showFirstPageButton: false,
          showLastPageButton: false,
        }}
      />
    </div>
  );
};

export default AdUnitSelectionField;
