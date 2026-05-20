import React, { useState, useMemo } from 'react';
import useSWR from 'swr';
import { useRouter } from 'next/router';
import { useFormik } from 'formik';
import { AdSlot } from 'types';
import { Button, carterColors, CarterInput, TabularAutocomplete, Typography } from 'shyftlabs-dsl';
import PageHeader from '@/components/page-header/page-header.component';
import { Drawer } from '@/lib/material-ui';
import AdSlotService from '@/services/inventory/graphql/adSlot/adSlot.service';
import PlacementService from '@/services/inventory/graphql/placement/placement.service';
import { addPlacementSchema } from '@/common/schemas.yup';
import ROUTES from '@/common/routes';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import PlatformService from '@/services/inventory/graphql/platform/platform.service';
import { showAlert } from '@/redux/actions';
import styles from '../styles/placement-form.module.scss';
import { getPlacementAdUnitColumns } from '../helpers/inventory-column.helper';
import { getPlatformsWithAssets, getSlotTypesWithAssets } from '../helpers/ad-unit-list.helper';
import { PlacementFormInput, useAdUnitListForPlacementForm } from '../helpers/placement-form.helper';
import DetailsDrawer from './details-drawer.component';
import InventoryRadioGroup from './inventory-radio-group/inventory-radioGroup.component';

const PlacementForm = () => {
  const router = useRouter();
  const placementId = router.query.id as string;
  const isEditMode = !!placementId;
  const { adAssets, platformsImgAsset } = useConfigs();
  const adSlotOptions = getSlotTypesWithAssets({ adAssets });

  const adSlotService = useMemo(() => new AdSlotService(), []);
  const placementService = useMemo(() => new PlacementService(), []);
  const platformService = useMemo(() => new PlatformService(), []);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [adUnitDetailId, setAdUnitDetailId] = useState('');
  const [initialValues, setInitialValues] = useState<PlacementFormInput>({
    name: '',
    platformId: '',
    slotType: '',
    adSlotIds: [],
  });

  const { data: platformListResponse } = useSWR({ key: 'platform-list-placement-drawer' }, () =>
    platformService.getPlatforms(),
  );

  const platformList = getPlatformsWithAssets({
    platformList: platformListResponse?.content ?? [],
    assets: platformsImgAsset,
  });

  const { dirty, errors, isValid, values, setValues, setFieldValue, handleChange, handleSubmit } =
    useFormik<PlacementFormInput>({
      initialValues,
      enableReinitialize: true,
      validationSchema: addPlacementSchema,
      onSubmit: async values => {
        const { adSlotIds: adSlotIdsMapping, ...rest } = values;
        const adSlotIds = adSlotIdsMapping?.map(item => item.id) ?? [];
        const placement = {
          ...rest,
          adSlotIds,
        };
        let isCompleted = false;
        if (isEditMode) {
          const response = await placementService.updatePlacement({
            id: placementId,
            placement,
          });
          if (response?.updatePlacement) {
            isCompleted = true;
            showAlert({ title: `Placement successfully updated!`, variant: 'success' });
          }
        } else {
          const response = await placementService.createPlacement({ placement });
          if (response?.createPlacement) {
            isCompleted = true;
            showAlert({ title: `Placement successfully created!`, variant: 'success' });
          }
        }
        if (isCompleted) {
          router.push({
            pathname: ROUTES.INVENTORY.BASE,
            query: {
              tab: 'placements',
            },
          });
        }
      },
    });

  const isAdUnitDisabled = !values.slotType || !values.platformId;

  const {
    list: adUnitList,
    hasNextPage: hasMoreAdUnits,
    handleScroll: handleAdUnitListScroll,
    handleFilterChange: handleAdUnitFilterChange,
    isLoading: isAdUnitLoading,
  } = useAdUnitListForPlacementForm({ invokeAPI: !isAdUnitDisabled });

  // Placement API calls for existing data
  useSWR(
    placementId ? { key: 'placement-details-for-form', placementId } : null,
    payload => placementService.getPlacementById(payload.placementId),
    {
      onSuccess: async res => {
        if (res?.placementById) {
          const placementDetails = res.placementById;

          let adSlotIds: Array<AdSlot> = [];
          if (Number(placementDetails.adSlotIds?.length) > 0) {
            const response = await adSlotService.getAllAdSlots({
              page: 1,
              pageSize: Number(placementDetails.adSlotIds?.length),
              filters: {
                placementId,
              },
            });
            adSlotIds = (response.data.adSlots.content ?? []) as Array<AdSlot>;
          }

          if (placementDetails.platformId && placementDetails.slotType) {
            handleAdUnitFilterChange({
              platformId: placementDetails.platformId,
              slotType: placementDetails.slotType,
            });
          }

          setInitialValues(prev => ({
            ...prev,
            name: placementDetails.name ?? prev.name,
            platformId: placementDetails.platformId ?? prev.platformId,
            slotType: placementDetails.slotType ?? prev.slotType,
            adSlotIds,
          }));
        }
      },
    },
  );

  const handleFormChange = (field: 'slotType' | 'platformId', selected: { label: string; value: any }) => {
    setValues(prev => ({
      ...prev,
      [field]: selected ? selected.value : undefined,
      adSlotIds: [],
    }));
    handleAdUnitFilterChange({
      [field]: selected.value,
    });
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
    <form
      onSubmit={handleSubmit}
      onKeyDown={e => {
        if (e.key === 'Enter' && e.target instanceof HTMLInputElement) {
          // To Restrict the form submission whenever user clicks enter on any field
          e.preventDefault();
        }
      }}
    >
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
          {isAdUnitDisabled && (
            <Typography variant="caption-regular" color={carterColors['text-600']}>
              Note: Please make sure to select a platform and slot type before choosing an ad unit.
            </Typography>
          )}
        </div>
        {!isAdUnitDisabled && (
          <div className={styles.adUnitsContainer}>
            <Typography variant="body-large-semibold" color={carterColors['text-900']}>
              Add Ad Unit
            </Typography>
            <TabularAutocomplete
              columns={columns}
              loading={isAdUnitLoading}
              options={adUnitList as Array<AdSlot>}
              mode="multiple"
              enableRowSelection
              handleSearch={name => handleAdUnitFilterChange({ name })}
              hasNextPage={hasMoreAdUnits}
              onScroll={handleAdUnitListScroll}
              selectedOptions={values.adSlotIds}
              onSelectionChange={items => setFieldValue('adSlotIds', items)}
              inputProps={{
                placeholder: isAdUnitDisabled ? 'Select Platform and Slot Type' : 'Search For Ad Unit',
                disabled: isAdUnitDisabled,
              }}
            />
          </div>
        )}
      </div>
      <Drawer anchor="right" onClose={handleDrawerClose} sx={{ zIndex: 1400 }} open={drawerOpen}>
        <DetailsDrawer handleClose={handleDrawerClose} adUnit={adUnitDetailId} />
      </Drawer>
    </form>
  );
};

export default PlacementForm;
