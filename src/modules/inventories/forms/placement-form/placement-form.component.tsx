import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { useRouter } from 'next/router';
import { useFormik } from 'formik';
import unionBy from 'lodash/unionBy';
import { AdSlot } from 'types';
import {
  Button,
  ChoiceCard,
  PageHeader,
  SectionCard,
  Select,
  TextField,
  Typography,
  carterColors,
  showSnackbar,
} from 'carter-dsl';
import AdSlotService from '@/services/inventory/graphql/adSlot/adSlot.service';
import PlacementService from '@/services/inventory/graphql/placement/placement.service';
import { addPlacementSchema } from '@/common/schemas.yup';
import ROUTES from '@/common/routes';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import PlatformService from '@/services/inventory/graphql/platform/platform.service';
import { handleNavigateBack } from '@/common/routing-helper';
import { getTouchedFieldError } from '@/common/form-helper';
import { LayersIcon, SearchIcon, SendToBackIcon } from '@/lib/icons';
import { getPlacementAdUnitColumns } from '@/modules/inventories/inventory/helper/placement-list.helper';
import {
  getPlatformsWithAssets,
  getSlotTypesWithAssets,
} from '@/modules/inventories/inventory/helper/ad-unit-list.helper';
import AdUnitDrawer from '@/modules/inventories/inventory/components/ad-unit-drawer/ad-unit-drawer.component';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import FormField from '@/components/form-field/form-field.component';
import { NextPageWithLayout } from '@/types/common';
import {
  withPlatformDescriptions,
  withSlotTypeDescriptions,
} from '@/modules/inventories/forms/ad-unit-form/helper/ad-unit-form.helper';
import {
  PlacementFormInitialValues,
  PlacementFormValues,
  useAdUnitListForPlacementForm,
} from './helper/placement-form.helper';
import styles from './placement-form.module.scss';

const PlacementForm: NextPageWithLayout = () => {
  const router = useRouter();
  const placementId = typeof router.query.id === 'string' ? router.query.id : undefined;
  const isEditMode = !!placementId;
  const { adAssets, platformsImgAsset } = useConfigs();
  const adSlotOptions = withSlotTypeDescriptions(getSlotTypesWithAssets({ adAssets }));
  const pageTitle = isEditMode ? 'Edit Placement' : 'Create Placement';

  const adSlotService = useMemo(() => new AdSlotService(), []);
  const placementService = useMemo(() => new PlacementService(), []);
  const platformService = useMemo(() => new PlatformService(), []);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [adUnitMenuOpen, setAdUnitMenuOpen] = useState(false);
  const [adUnitDetailId, setAdUnitDetailId] = useState('');
  const [initialValues, setInitialValues] = useState<PlacementFormValues>(PlacementFormInitialValues);

  const { data: platformListResponse } = useSWR({ key: 'platform-list-placement-form' }, () =>
    platformService.getPlatforms({ silent: true }),
  );

  const platformTypesById = useMemo(() => {
    const map: Record<string, string> = {};
    platformListResponse?.content?.forEach(item => {
      if (item?.id && item?.type) map[item.id] = item.type;
    });
    return map;
  }, [platformListResponse?.content]);

  const platformList = withPlatformDescriptions(
    getPlatformsWithAssets({
      platformList: platformListResponse?.content ?? [],
      assets: platformsImgAsset,
    }),
    platformTypesById,
  );

  const navigateBack = () => handleNavigateBack(router, `${ROUTES.INVENTORY.BASE}?tab=placements`);

  const { dirty, errors, touched, isValid, values, setValues, setFieldValue, handleChange, handleSubmit } =
    useFormik<PlacementFormValues>({
      initialValues,
      enableReinitialize: true,
      validationSchema: addPlacementSchema,
      onSubmit: async formValues => {
        const { adSlotIds: adSlotIdsMapping, ...rest } = formValues;
        const placement = {
          ...rest,
          adSlotIds: adSlotIdsMapping?.map(item => item.id) ?? [],
        };
        let isCompleted = false;
        if (isEditMode && placementId) {
          const response = await placementService.updatePlacement({
            id: placementId,
            placement,
          });
          if (response?.updatePlacement) {
            isCompleted = true;
            showSnackbar({ message: 'Placement successfully updated!', type: 'success' });
          }
        } else {
          const response = await placementService.createPlacement({ placement });
          if (response?.createPlacement) {
            isCompleted = true;
            showSnackbar({ message: 'Placement successfully created!', type: 'success' });
          }
        }
        if (isCompleted) {
          navigateBack();
        }
      },
    });

  const nameError = getTouchedFieldError(touched, errors, 'name');
  const isAdUnitDisabled = !values.slotType || !values.platformId;

  const {
    list: adUnitList,
    totalCount: adUnitTotalCount,
    hasNextPage: hasMoreAdUnits,
    handleScroll: handleAdUnitListScroll,
    handleFilterChange: handleAdUnitFilterChange,
    isLoading: isAdUnitLoading,
  } = useAdUnitListForPlacementForm({ invokeAPI: !isAdUnitDisabled });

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

  const handleChoiceChange = (field: 'slotType' | 'platformId', value: string | null | undefined) => {
    setValues(prev => ({
      ...prev,
      [field]: value ?? '',
      adSlotIds: [],
    }));
    handleAdUnitFilterChange({
      [field]: value,
    });
  };

  const handleAdUnitsChange = (ids: string[]) => {
    const known = unionBy(values.adSlotIds ?? [], adUnitList, 'id');
    setFieldValue(
      'adSlotIds',
      known.filter(item => ids.includes(String(item.id))),
    );
  };

  const onAdUnitDetailsClick = (prop: AdSlot) => {
    // The dropdown renders above the drawer, so close it before showing the details
    setAdUnitMenuOpen(false);
    setAdUnitDetailId(prop.id);
    setDrawerOpen(true);
  };

  const columns = getPlacementAdUnitColumns({
    createEditForm: true,
    onAdUnitDetailsClick,
  });

  return (
    <form className={styles.container} onSubmit={handleSubmit} noValidate>
      <PageHeader
        title={pageTitle}
        sticky
        onBack={navigateBack}
        breadcrumbs={[{ label: 'Inventory', href: ROUTES.INVENTORY.BASE }, { label: pageTitle }]}
        actions={
          <div className={styles.actions_container}>
            <Button type="button" variant="secondary" onClick={navigateBack}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="small"
              disabled={!isValid || !dirty}
              type="submit"
              data-testid="confirm-action"
            >
              {isEditMode ? 'Update Placement' : 'Create Placement'}
            </Button>
          </div>
        }
      />

      <div className={styles.form_group}>
        <SectionCard icon={<SendToBackIcon size={24} />} label="Unit Detail">
          <div className={styles.unit_detail_section}>
            <div className={styles.half_field}>
              <TextField
                id="name"
                name="name"
                type="text"
                placeholder="Enter a name for placement"
                label={{
                  label: 'Name of Placement',
                  required: true,
                }}
                value={values.name}
                autoComplete="off"
                validationState={nameError ? 'error' : 'none'}
                helperText={nameError}
                onChange={handleChange}
              />
            </div>

            <FormField title="Platform" required errorMessage={errors.platformId}>
              <div className={styles.choice_row} role="radiogroup" aria-label="Platform">
                {platformList.map(opt => (
                  <ChoiceCard
                    key={opt.value ?? opt.id}
                    className={styles.choice_card}
                    title={opt.label ?? ''}
                    description={opt.description}
                    imageSrc={opt.image}
                    selected={values.platformId === opt.value}
                    disabled={isEditMode}
                    onClick={() => handleChoiceChange('platformId', opt.value)}
                  />
                ))}
              </div>
            </FormField>

            <FormField title="Slot Type" required errorMessage={errors.slotType}>
              <div className={styles.choice_row} role="radiogroup" aria-label="Slot Type">
                {adSlotOptions.map(opt => (
                  <ChoiceCard
                    key={opt.value}
                    className={styles.choice_card}
                    title={opt.label}
                    description={opt.description}
                    imageSrc={opt.image}
                    selected={values.slotType === opt.value}
                    disabled={isEditMode}
                    onClick={() => handleChoiceChange('slotType', opt.value)}
                  />
                ))}
              </div>
            </FormField>

            {isAdUnitDisabled && (
              <Typography variant="label-default" color={carterColors['text-secondary']}>
                Note: Please make sure to select a platform and slot type before choosing an ad unit.
              </Typography>
            )}
          </div>
        </SectionCard>

        <SectionCard icon={<LayersIcon size={24} />} label="Add Ad Unit">
          <div className={styles.ad_units_container}>
            <Select
              type="table"
              label={{ label: 'Add Ad Unit' }}
              placeholder="Search ad unit"
              leadingIcon={<SearchIcon size={16} />}
              disabled={isAdUnitDisabled}
              open={adUnitMenuOpen}
              onOpenChange={setAdUnitMenuOpen}
              value={(values.adSlotIds ?? []).map(item => String(item.id))}
              onValueChange={handleAdUnitsChange}
              knownData={values.adSlotIds ?? []}
              table={{
                columns,
                data: adUnitList,
                getRowId: row => String(row.id),
                getRowLabel: row => row.name ?? String(row.id),
                totalCount: adUnitTotalCount || adUnitList.length,
                loading: isAdUnitLoading,
                enableRowSelection: true,
                onSearch: name => handleAdUnitFilterChange({ name }),
                onLoadMore: hasMoreAdUnits ? handleAdUnitListScroll : undefined,
              }}
            />
          </div>
        </SectionCard>
      </div>

      <AdUnitDrawer open={drawerOpen} handleClose={() => setDrawerOpen(false)} adUnitId={adUnitDetailId} />
    </form>
  );
};

PlacementForm.getLayout = page => {
  return <InternalLayout>{page}</InternalLayout>;
};

export default PlacementForm;
