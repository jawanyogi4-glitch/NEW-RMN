import { useMemo, useRef, useState } from 'react';
import { DataTable, SearchInput } from 'shyftlabs-dsl';
import useSWR from 'swr';
import { GetAllPlacementsQueryVariables, Placement, PlacementFilters } from 'types';
import { useFormikContext } from 'formik';
import PlacementService from '@/services/inventory/graphql/placement/placement.service';
import { Drawer } from '@/lib/material-ui';
import { AdItemUnitType } from '@/common/constants';
import { getPlacementColumnForAdItemForm, PageAdUnitOption } from '../../../helper/ad-unit-placement-field.helper';
import styles from '../../../styles/sections/common/ad-unit-placement-selection.module.scss';
import { AdItemFormInput } from '../../../helper/ad-item-form-types';
import AdUnitListDrawer from './ad-unit-list-drawer.component';

interface IPlacementSelectionField {
  selectedItems: Array<PageAdUnitOption>;
  handleAddClick: (item: PageAdUnitOption) => void;
}

const PlacementSelectionField: React.FC<IPlacementSelectionField> = props => {
  const { selectedItems, handleAddClick } = props;
  const placementService = useMemo(() => new PlacementService(), []);
  const selectedPlacement = useRef<Placement>();
  const { values } = useFormikContext<AdItemFormInput>();
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);

  const baseFilters: PlacementFilters = {
    slotType: values.type as any,
    adSize: values.adSize?.map(item => item.value),
    pageType: values.pageType,
    platformIds: values.platformIds?.map(item => item.value),
    status: true,
    advertiserId: values.advertiserId,
  };

  const [placementFilters, setPlacementFilters] = useState<GetAllPlacementsQueryVariables>({
    page: 1,
    pageSize: 5,
    filters: {},
  });

  const { isLoading, isValidating, data } = useSWR({ key: 'placements', placementFilters, baseFilters }, payload => {
    return placementService.getPlacements(
      {
        ...payload.placementFilters,
        filters: {
          ...payload.placementFilters.filters,
          ...baseFilters,
        },
      },
      { silent: true },
    );
  });

  const handleAdUnitClick = (item: Placement) => {
    selectedPlacement.current = item;
    setIsDrawerOpen(true);
  };

  const handleDrawerClose = () => {
    setIsDrawerOpen(false);
  };

  const handleAddButtonClick = (item: Placement) => {
    handleAddClick({
      id: item.id,
      item: { id: item.id, name: item.name as string },
      type: AdItemUnitType.Placement,
    });
  };

  const isAlreadyAdded = (item: Placement) => selectedItems.some(selected => Number(selected.id) === Number(item.id));

  const columns = getPlacementColumnForAdItemForm({
    handleAdUnitClick,
    handleAddClick: handleAddButtonClick,
    isAlreadyAdded,
  });

  return (
    <div className={styles.container}>
      <SearchInput
        className={styles.search_input}
        placeholder="Search Placement"
        onSearch={name =>
          setPlacementFilters(prev => ({
            ...prev,
            page: 1,
            filters: {
              ...prev.filters,
              name,
            },
          }))
        }
      />
      <DataTable
        data={(data?.content as Array<Placement>) ?? []}
        columns={columns}
        loading={isLoading || isValidating}
        skeletonLength={placementFilters.pageSize}
        fixedColumns={{ left: 0, right: 0 }}
        pagination={{
          pageNo: placementFilters.page,
          pageSize: placementFilters.pageSize,
          totalCount: Number(data?.totalCount),
        }}
        onPaginationChange={(page, pageSize) => {
          setPlacementFilters(prev => ({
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
      <Drawer open={isDrawerOpen} anchor="right" onClose={handleDrawerClose}>
        <AdUnitListDrawer handleClose={handleDrawerClose} placement={selectedPlacement.current} />
      </Drawer>
    </div>
  );
};

export default PlacementSelectionField;
