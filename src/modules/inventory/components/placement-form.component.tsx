import React, { useState, useMemo } from 'react';
import useSWR from 'swr';
import { useRouter } from 'next/router';
import { useFormik } from 'formik';
import { AdSlot, SlotType } from 'types';
import { Button, carterColors, CarterInput, Chip, DataTable, SearchInput, Typography } from 'shyftlabs-dsl';
import isEqual from 'lodash/isEqual';
import useUser from '@/contexts/user-data/user-data.hook';
import PageHeader from '@/components/page-header/page-header.component';
import useAlert from '@/contexts/alert/alert.hook';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import { Drawer } from '@/lib/material-ui';
import AdSlotService from '@/services/inventory/graphql/adSlot/adSlot.service';
import PlacementService from '@/services/inventory/graphql/placement/placement.service';
import { convertToTitleCase, truncateString } from '@/common/helpers';
import { addPlacementSchema } from '@/common/schemas.yup';
import ROUTES from '@/common/routes';
import { useQueryHelper } from '@/common/query-helper.hook';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import PlatformService from '@/services/inventory/graphql/platform/platform.service';
import logger from '@/common/logger';
import styles from '../styles/placement-form.module.scss';
import { getPlacementAdUnitColumns } from '../helpers/inventory-column.helper';
import { getPlatformsWithAssets, getSlotTypesWithAssets } from '../helpers/ad-unit-list.helper';
import DetailsDrawer from './details-drawer.component';
import InventoryRadioGroup from './inventory-radio-group/inventory-radioGroup.component';

interface PlacementFormValues {
  name: string;
  platformId: string;
  slotType: SlotType;
  adSlotIds: string[];
  adSlotItems: AdSlot[];
}

const PlacementForm = () => {
  const router = useRouter();
  const placementId = router.query.id as string;
  const isEditMode = !!placementId;
  const { showAlert } = useAlert();
  const { user } = useUser();
  const { adAssets, platformsImgAsset, enableColumnHiding } = useConfigs();
  const adSlotOptions = getSlotTypesWithAssets({ adAssets });
  const { getQueriesForAPI, updateFilterQuery, getRegularQuery, updateRegularQuery } = useQueryHelper();

  const adSlotService = useMemo(() => new AdSlotService(), []);
  const placementService = useMemo(() => new PlacementService(), []);
  const platformService = useMemo(() => new PlatformService(), []);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [adUnitDetailId, setAdUnitDetailId] = useState('');
  const [initialValues, setInitialValues] = useState<Partial<PlacementFormValues>>({
    name: '',
    platformId: '',
    slotType: undefined,
    adSlotIds: [],
    adSlotItems: [],
  });

  const { data: platformListResponse } = useSWR({ key: 'platform-list-placement-drawer' }, () =>
    platformService.getPlatforms(),
  );

  const platformList = getPlatformsWithAssets({
    platformList: platformListResponse?.content ?? [],
    assets: platformsImgAsset,
  });

  const placementFormInput = useFormik<Partial<PlacementFormValues>>({
    initialValues,
    enableReinitialize: true,
    validationSchema: addPlacementSchema,
    onSubmit: async values => {
      const adSlotIds = values.adSlotItems?.map(item => item.id) ?? [];
      if (user) {
        if (isEditMode) {
          const response = await placementService.updatePlacement(
            placementId,
            adSlotIds,
            values as PlacementFormValues,
          );
          if (response.data?.updatePlacement) {
            showAlert(`Placement successfully updated!`, AlertVariant.SUCCESS);
          }
        } else {
          const response = await placementService.createPlacement(values as PlacementFormValues, adSlotIds);
          if (response.data?.createPlacement) {
            showAlert(`Placement successfully created!`, AlertVariant.SUCCESS);
          }
        }
      }
      setTimeout(() => {
        router.push({
          pathname: ROUTES.INVENTORY.BASE,
          query: {
            tab: 'placements',
          },
        });
      }, 500);
    },
  });

  const { dirty, errors, isValid, values, setValues, handleChange, handleSubmit } = placementFormInput;

  // AdSlot API filters and filter update function
  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'name' },
    { key: 'slotTypeId', defaultValue: initialValues.slotType },
    { key: 'platformId', defaultValue: initialValues.platformId },
  ] as const);

  // AdSlot API call for Ad Slot List
  const {
    data: adSlotData,
    isLoading,
    isValidating,
  } = useSWR({ key: 'adUnits', filters }, () => {
    const { pageNo, pageSize, name, slotTypeId: slotType, platformId } = filters;
    return adSlotService.getAllAdSlots(
      {
        page: Number(pageNo),
        pageSize: Number(pageSize),
        filters: {
          name: name,
          platformId,
          slotType: (slotType as SlotType) ?? null,
        },
        sort: '+name',
      },
      { silent: true },
    );
  });

  // Placement API calls for existing data
  useSWR(
    { key: 'getPlacementById', placementId },
    payload => (payload.placementId ? placementService.getPlacementById(payload.placementId) : undefined),
    {
      onSuccess: async res => {
        if (res?.placementById) {
          const prevData = res.placementById;

          const newInitialValues = {
            name: prevData.name ?? '',
            platformId: prevData.platformId ?? '1',
            slotType: prevData.slotType ?? SlotType.Display,
            adSlotIds: prevData.adSlotIds ?? [],
            adSlotItems: [],
          };

          if (!isEqual(newInitialValues, initialValues)) {
            let adSlotItems: any[] = [];
            if (prevData.adSlotIds) {
              try {
                adSlotItems = await adSlotService.getAdSlotsById(prevData?.adSlotIds ?? []);
              } catch (error) {
                logger.error(error);
                adSlotItems = [];
              }
            }

            adSlotItems = adSlotItems.filter(item => item);

            setInitialValues({
              ...newInitialValues,
              adSlotItems,
            });
          }
        }
      },
    },
  );

  const handleFormChange = (field: string, selected: { label: string; value: any }) => {
    setValues(prev => ({
      ...prev,
      adSlotItems: [],
      [field]: selected ? selected.value : undefined,
    }));
    const platformField = field === 'platformId' ? 'platform' : null;
    updateFilterQuery(platformField ?? field, selected);
  };

  const setSelectedAdUnits = (adUnits: AdSlot[]) => {
    setValues(prev => ({
      ...prev,
      adSlotItems: adUnits,
    }));
  };

  const deleteSingleAdUnit = (item: string) => {
    const updatedList = values.adSlotItems?.filter(adUnit => {
      return adUnit.name !== item;
    });
    setValues(prev => ({
      ...prev,
      adSlotItems: updatedList,
    }));
  };

  const handleDrawerClose = () => {
    setDrawerOpen(false);
  };

  const onAdUnitDetailsClick = (prop: AdSlot) => {
    setAdUnitDetailId(prop.id);
    setDrawerOpen(true);
  };

  const columns = getPlacementAdUnitColumns({
    createEditForm: true,
    onAdUnitDetailsClick,
  });

  return (
    <form onSubmit={handleSubmit}>
      <PageHeader
        title={`${isEditMode ? 'Edit Placement' : 'Create Placement'}`}
        showBackButton={!isEditMode}
        ActionComponent={() => (
          <div className={styles.headCreateForm}>
            <Button
              label="Cancel"
              variant="text-only"
              type="button"
              onClick={() =>
                router.push({
                  pathname: ROUTES.INVENTORY.BASE,
                  query: {
                    tab: 'placements',
                  },
                })
              }
            />
            <Button
              variant="primary"
              disabled={!isValid || !dirty}
              label="Submit"
              type="submit"
              data-testid="confirm-action"
            />
          </div>
        )}
      />
      <div className={styles.formContainer}>
        <div className={styles.detailsContainer}>
          <CarterInput
            name="name"
            type="text"
            placeholder="Enter a name for the Placement"
            labelProps={{
              label: 'Name of Placement',
              required: true,
            }}
            value={values.name}
            width={`${50}%`}
            autoComplete="off"
            error={!!errors.name}
            errorMessage={errors.name}
            onChange={handleChange}
          />
          <InventoryRadioGroup
            options={platformList}
            labelProps={{
              label: 'Platform',
              variant: 'body-medium',
            }}
            error={{
              isError: !!errors.platformId,
              message: errors.platformId ?? '',
            }}
            required
            disabled={isEditMode}
            selectedValue={values.platformId ?? ''}
            handleChange={selected => handleFormChange('platformId', selected)}
          />
          <InventoryRadioGroup
            options={adSlotOptions}
            labelProps={{
              label: 'Slot Type',
              variant: 'body-medium',
            }}
            error={{
              isError: !!errors.slotType,
              message: errors.slotType ?? '',
            }}
            required
            disabled={isEditMode}
            selectedValue={values.slotType ?? ''}
            handleChange={selected => handleFormChange('slotType', selected)}
          />
        </div>
        <div className={styles.adUnitsContainer}>
          <Typography variant="body-large-semibold" color={carterColors['text-900']}>
            Add Ad Unit
          </Typography>
          <div className={styles.filterGroup}>
            <SearchInput
              initialValue={getRegularQuery('name')}
              debounceTime={1000}
              autoComplete="off"
              placeholder="Search for ad unit(s)"
              onSearch={search => updateRegularQuery({ name: search })}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                }
              }}
            />
          </div>
          {values.adSlotItems?.length ? (
            <div className={styles.selectedAdUnits}>
              {values.adSlotItems.map(adUnit => (
                <Chip
                  key={adUnit.id}
                  label={adUnit.name}
                  getLabel={option =>
                    `${truncateString(option, 15)} | ${adUnit.platformName} | ${
                      adUnit.slotType === SlotType.Display
                        ? adUnit.adSize
                        : convertToTitleCase(adUnit.slotType as string)
                    }`
                  }
                  onRemove={item => (item !== null ? deleteSingleAdUnit(item) : null)}
                />
              ))}
            </div>
          ) : (
            <DataTable
              columns={columns}
              data={(adSlotData?.data.adSlots.content as AdSlot[]) ?? []}
              loading={isLoading || isValidating}
              enableColumnHiding={enableColumnHiding}
              enableRowSelection
              renderActionButton={selectedItems => {
                if (selectedItems.length > 0 || values.adSlotItems?.length) {
                  return (
                    <Button
                      label={selectedItems.length > 0 ? 'Set selected' : 'Reset selected'}
                      variant="primary"
                      size="small"
                      type="button"
                      onClick={() => setSelectedAdUnits(selectedItems)}
                    />
                  );
                } else {
                  return null;
                }
              }}
              // fallback={{
              //   title: PLACEMENT_STATIC_MESSAGES.adUnitFallback.title,
              //   description: PLACEMENT_STATIC_MESSAGES.adUnitFallback.description,
              // }}
              pagination={{
                pageNo: Number(filters.pageNo),
                pageSize: Number(filters.pageSize),
                totalCount: Number(adSlotData?.data?.adSlots?.totalCount),
              }}
              onPaginationChange={(pageNo, pageSize) => {
                updateRegularQuery(
                  {
                    pageNo: `${pageNo}`,
                    pageSize: `${pageSize}`,
                  },
                  { resetPage: false },
                );
              }}
            />
          )}
        </div>
      </div>
      <Drawer anchor="right" onClose={handleDrawerClose} open={drawerOpen}>
        <DetailsDrawer handleClose={handleDrawerClose} adUnit={adUnitDetailId} />
      </Drawer>
    </form>
  );
};

export default PlacementForm;
