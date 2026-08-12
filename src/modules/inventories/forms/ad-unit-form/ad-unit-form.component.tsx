import { useMemo, useState, type FormEvent, type MouseEvent } from 'react';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import { useFormik } from 'formik';
import unionBy from 'lodash/unionBy';
import { AdServeType, AdSlot, SlotType } from 'types';
import {
  Button,
  ChoiceCard,
  PageHeader,
  RadioGroup,
  SectionCard,
  Select,
  TextField,
  Typography,
  carterColors,
  showSnackbar,
} from 'carter-dsl';
import { addAdUnitSchema } from '@/common/schemas.yup';
import useUser from '@/contexts/user-data/user-data.hook';
import { usePlacementForDropdown } from '@/contexts/placement/placement.hook';
import { useAdvertiserForDropdown } from '@/contexts/advertiser/adSlotForm/adSlotform-advertiser.hook';
import AdSlotService from '@/services/inventory/graphql/adSlot/adSlot.service';
import PageTypeService from '@/services/page-type/page-type.service';
import { Skeleton } from '@/lib/material-ui';
import {
  Bookmark,
  BoxIcon,
  CloseIcon,
  CopyIcon,
  PlusIcon,
  SearchIcon,
  SendToBackIcon,
  SettingsIcon,
} from '@/lib/icons';
import ROUTES from '@/common/routes';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import PlatformService from '@/services/inventory/graphql/platform/platform.service';
import { handleNavigateBack } from '@/common/routing-helper';
import { getTouchedFieldError } from '@/common/form-helper';
import {
  getPlatformsWithAssets,
  getSlotTypesWithAssets,
} from '@/modules/inventories/inventory/helper/ad-unit-list.helper';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import FormField from '@/components/form-field/form-field.component';
import { NextPageWithLayout } from '@/types/common';
import {
  AdUnitFormInitialValues,
  AdUnitFormValues,
  AdUnitSelectOption,
  getAdUnitFormInitialValues,
  toAdSlotInput,
  withPlatformDescriptions,
  withSlotTypeDescriptions,
} from './helper/ad-unit-form.helper';
import PlacementFormDrawer from './placement-form-drawer/placement-form-drawer.component';
import styles from './ad-unit-form.module.scss';

const AdUnitForm: NextPageWithLayout = () => {
  const router = useRouter();
  const { user } = useUser();
  const { adAssets, platformsImgAsset } = useConfigs();
  const adSlotService = useMemo(() => new AdSlotService(), []);
  const pageTypeService = useMemo(() => new PageTypeService(), []);
  const platformService = useMemo(() => new PlatformService(), []);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const adUnitId = typeof router.query.id === 'string' ? router.query.id : undefined;
  const isEditMode = router.pathname.includes(ROUTES.INVENTORY.EDIT_AD_UNIT) || !!adUnitId;
  const adSlotOptions = withSlotTypeDescriptions(getSlotTypesWithAssets({ adAssets }));
  const pageTitle = isEditMode ? 'Edit Ad Unit' : 'Create Ad Unit';

  const { data: editFormValues, isLoading: isLoadingEditData } = useSWR(
    isEditMode && adUnitId ? { key: 'ad-slot-by-id-for-form', id: adUnitId } : null,
    async ({ id }) => {
      const res = await adSlotService.getAdSlotById({ id }, { silent: true });
      return getAdUnitFormInitialValues(res?.adSlotById as AdSlot);
    },
  );

  const isInitializing = isEditMode && !editFormValues && (isLoadingEditData || !adUnitId);

  const adUnitFormInput = useFormik<AdUnitFormValues>({
    initialValues: editFormValues ?? AdUnitFormInitialValues,
    validationSchema: addAdUnitSchema,
    enableReinitialize: true,
    onSubmit: async values => {
      if (user) {
        const adSlot = toAdSlotInput(values);
        if (isEditMode && adUnitId) {
          const response = await adSlotService.updateAdSlot({
            id: adUnitId,
            adSlot,
          });
          if (response?.updateAdSlot) {
            showSnackbar({ message: `Successfully updated ${values.name}`, type: 'success' });
          }
        } else {
          const response = await adSlotService.createAdSlot({ adSlot });
          if (response?.createAdSlot) {
            showSnackbar({
              message: 'Successfully created new ad unit',
              type: 'success',
              testId: 'inventory-adunit-success-message',
            });
          }
        }
        navigateBack();
      }
    },
  });
  const { errors, touched, values, isValid, dirty, handleChange, handleSubmit, setFieldValue } = adUnitFormInput;

  const { data: platformListResponse } = useSWR({ key: 'platform-list' }, () =>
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

  const nameError = getTouchedFieldError(touched, errors, 'name');
  const adWidthError = getTouchedFieldError(touched, errors, 'adWidth');
  const adHeightError = getTouchedFieldError(touched, errors, 'adHeight');
  const pageTypeError = getTouchedFieldError(touched, errors, 'pageType');
  const floorPriceError = getTouchedFieldError(touched, errors, 'floorPrice');
  const tileNumberError = getTouchedFieldError(touched, errors, 'tileNumber');

  const {
    placementList,
    totalCount: placementTotalCount,
    isLoading: isPlacementLoading,
    handleSearch: handlePlacementSearch,
    handleTabularScroll: handlePlacementScroll,
  } = usePlacementForDropdown({
    platformId: values.platformId ?? '',
    slotType: values.slotType || undefined,
  });

  const {
    advertiserList,
    totalCount: advertiserTotalCount,
    isLoading: isAdvertiserLoading,
    handleScroll: handleAdvScroll,
    handleSearch: handleAdvSearch,
  } = useAdvertiserForDropdown();

  const placementSelectOptions: AdUnitSelectOption[] = useMemo(
    () =>
      placementList.map(placement => ({
        label: placement.name ?? '',
        value: String(placement.id),
      })),
    [placementList],
  );

  const advertiserSelectOptions: AdUnitSelectOption[] = useMemo(
    () =>
      advertiserList.map(advertiser => ({
        label: advertiser.name ?? '',
        value: String(advertiser.id),
      })),
    [advertiserList],
  );

  const { data: pageTypeData, isLoading: isLoadingPageType } = useSWR(
    { key: 'page-type-mappings', platform: values.platformId },
    payload =>
      pageTypeService.getPageTypeList(
        {
          filters: {
            platformId: payload.platform,
          },
        },
        { silent: true },
      ),
  );

  const pageTypeOptions =
    pageTypeData?.pageTypeMappingsWithDistinctNames?.map(item => ({ label: item ?? '', value: item ?? '' })) ?? [];

  const handleFormChange = (field: keyof AdUnitFormValues, value: unknown) => {
    setFieldValue(field, value);
  };

  const handlePlacementsChange = (ids: string[]) => {
    const known = unionBy(values.placements, placementSelectOptions, 'value');
    setFieldValue('placementIds', ids);
    setFieldValue(
      'placements',
      known.filter(item => ids.includes(item.value)),
    );
  };

  const handleAdvertisersChange = (ids: string[]) => {
    const known = unionBy(values.advertisers, advertiserSelectOptions, 'value');
    setFieldValue('advertiserIds', ids);
    setFieldValue(
      'advertisers',
      known.filter(item => ids.includes(item.value)),
    );
  };

  const handleDrawer = (e?: MouseEvent | FormEvent) => {
    e?.preventDefault();
    setDrawerOpen(prev => !prev);
  };

  const navigateBack = () => handleNavigateBack(router, ROUTES.INVENTORY.BASE);

  return (
    <form className={styles.container} onSubmit={handleSubmit} noValidate>
      <PageHeader
        title={pageTitle}
        sticky
        loading={isInitializing}
        onBack={navigateBack}
        breadcrumbs={[{ label: 'Inventory', href: ROUTES.INVENTORY.BASE }, { label: pageTitle }]}
        actions={
          <div className={styles.actions_container}>
            <Button type="button" variant="secondary" onClick={navigateBack}>
              Cancel
            </Button>
            <Button
              data-testid="inventory-submit-button"
              type="submit"
              variant="primary"
              size="small"
              disabled={isInitializing || !isValid || !dirty}
            >
              {isEditMode ? 'Update Ad Unit' : 'Create Ad Unit'}
            </Button>
          </div>
        }
      />

      {isInitializing ? (
        <div className={styles.form_group} aria-busy="true" aria-label="Loading ad unit form">
          <SectionCard icon={<BoxIcon size={24} />} label="Ad Unit Details">
            <div className={styles.half_field}>
              <Skeleton variant="rounded" height={16} width={140} animation="wave" />
              <Skeleton variant="rounded" height={40} width="100%" animation="wave" className={styles.skeleton_gap} />
            </div>
          </SectionCard>

          <SectionCard icon={<SendToBackIcon size={24} />} label="Unit Detail *">
            <div className={styles.unit_detail_section}>
              <div>
                <Skeleton variant="rounded" height={16} width={80} animation="wave" />
                <div className={styles.choice_row}>
                  {[1, 2, 3].map(key => (
                    <Skeleton key={key} variant="rounded" height={88} className={styles.choice_card} animation="wave" />
                  ))}
                </div>
              </div>
              <div>
                <Skeleton variant="rounded" height={16} width={70} animation="wave" />
                <div className={styles.choice_row}>
                  {[1, 2, 3, 4].map(key => (
                    <Skeleton key={key} variant="rounded" height={88} className={styles.choice_card} animation="wave" />
                  ))}
                </div>
              </div>
              <div className={styles.page_type_select}>
                <div className={styles.field}>
                  <Skeleton variant="rounded" height={16} width={90} animation="wave" />
                  <Skeleton variant="rounded" height={40} width="100%" animation="wave" className={styles.skeleton_gap} />
                </div>
                <div className={styles.field} />
              </div>
            </div>
          </SectionCard>

          <SectionCard icon={<SettingsIcon size={24} />} label="Advanced Settings (Optional)">
            <div className={styles.advanced_input}>
              {[1, 2, 3, 4].map(key => (
                <div key={key}>
                  <Skeleton variant="rounded" height={16} width={160} animation="wave" />
                  <Skeleton variant="rounded" height={40} width="100%" animation="wave" className={styles.skeleton_gap} />
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      ) : (
      <div className={styles.form_group}>
          <SectionCard icon={<BoxIcon size={24} />} label="Ad Unit Details">
            <div className={styles.half_field}>
              <TextField
                type="text"
                id="name"
                name="name"
                value={values.name}
                onChange={handleChange}
                label={{ label: 'Name of Ad Unit', required: true }}
                validationState={nameError ? 'error' : 'none'}
                helperText={nameError}
                data-testid="inventory-name-input"
                autoComplete="off"
              />
            </div>
          </SectionCard>

          {values.adTag && (
            <SectionCard icon={<Bookmark size={24} />} label="Ad Tags">
              <div className={styles.ad_tag_content}>
                <Typography variant="body-medium" className={styles.ad_tag}>
                  {values.adTag}
                </Typography>
                <Button
                  variant="secondary"
                  size="small"
                  type="button"
                  startIcon={<CopyIcon color={carterColors['brand-600']} />}
                  onClick={() => {
                    navigator.clipboard.writeText(values.adTag ?? '');
                    showSnackbar({ message: 'Ad tag copied to clipboard', type: 'success' });
                  }}
                >
                  Copy Tag
                </Button>
              </div>
            </SectionCard>
          )}
          <SectionCard icon={<SendToBackIcon size={24} />} label="Unit Detail *">
            <div className={styles.unit_detail_section}>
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
                      onClick={() => handleFormChange('platformId', opt.value)}
                    />
                  ))}
                </div>
              </FormField>

              <FormField title="Ad Type" required errorMessage={errors.slotType}>
                <div className={styles.choice_row} role="radiogroup" aria-label="Ad Type">
                  {adSlotOptions.map(opt => (
                    <ChoiceCard
                      key={opt.value}
                      className={styles.choice_card}
                      title={opt.label}
                      description={opt.description}
                      imageSrc={opt.image}
                      selected={values.slotType === opt.value}
                      disabled={isEditMode}
                      onClick={() => handleFormChange('slotType', opt.value)}
                    />
                  ))}
                </div>
              </FormField>

              {values.slotType === SlotType.Display && (
                <FormField title="Ad Size" required errorMessage={adWidthError || adHeightError}>
                  <div className={styles.ad_size_section}>
                    <TextField
                      className={styles.ad_size_input}
                      id="adWidth"
                      name="adWidth"
                      type="number"
                      min={0}
                      disabled={isEditMode}
                      value={values.adWidth !== undefined && values.adWidth !== null ? String(values.adWidth) : ''}
                      onChange={value => handleFormChange('adWidth', parseInt(value.target.value, 10))}
                      validationState={adWidthError ? 'error' : 'none'}
                      data-testid="adSize-width-input"
                    />
                    <CloseIcon color={carterColors['text-primary']} size={14} />
                    <TextField
                      className={styles.ad_size_input}
                      id="adHeight"
                      name="adHeight"
                      type="number"
                      min={0}
                      disabled={isEditMode}
                      value={values.adHeight !== undefined && values.adHeight !== null ? String(values.adHeight) : ''}
                      onChange={value => handleFormChange('adHeight', parseInt(value.target.value, 10))}
                      validationState={adHeightError ? 'error' : 'none'}
                      data-testid="adSize-height-input"
                    />
                  </div>
                </FormField>
              )}
              <div className={styles.page_type_select}>
                <div className={styles.field}>
                  <Select
                    type="single"
                    label={{ label: 'Page Type' }}
                    placeholder="Search Page"
                    readOnly
                    disabled={isEditMode || !values.platformId}
                    value={values.pageType ?? ''}
                    knownOptions={values.pageType ? [{ label: values.pageType, value: String(values.pageType) }] : []}
                    onValueChange={value => handleFormChange('pageType', value)}
                    validationState={pageTypeError ? 'error' : 'none'}
                    helperText={pageTypeError}
                    data-testid="inventory-pagetype-input"
                    list={
                      {
                        loading: isLoadingPageType,
                        options: pageTypeOptions.map(option => ({
                          label: option.label,
                          value: String(option.value),
                        })),
                        totalCount: pageTypeOptions.length,
                      } as never
                    }
                  />
                </div>
                <div className={styles.field} />
              </div>
            </div>
          </SectionCard>

          <SectionCard icon={<SettingsIcon size={24} />} label="Advanced Settings (Optional)">
            <div className={styles.advanced_input}>
              <FormField
                title="Add to Existing Placement"
                action={
                  <Button
                    className={styles.placement_button}
                    startIcon={<PlusIcon color={carterColors['brand-600']} />}
                    variant="tertiary"
                    size="small"
                    type="button"
                    onClick={handleDrawer}
                  >
                    Create New Placement
                  </Button>
                }
              >
                <Select
                  type="multi"
                  placeholder="Search Placements"
                  leadingIcon={<SearchIcon size={16} />}
                  value={(values.placementIds ?? []).map(String)}
                  knownOptions={values.placements}
                  onValueChange={handlePlacementsChange}
                  data-testid="placement-input"
                  list={
                    {
                      options: placementSelectOptions,
                      totalCount: placementTotalCount || placementSelectOptions.length,
                      loading: isPlacementLoading,
                      onSearch: handlePlacementSearch,
                      onLoadMore:
                        placementTotalCount > placementSelectOptions.length ? handlePlacementScroll : undefined,
                    } as never
                  }
                />
              </FormField>

              <RadioGroup
                name="roadblockEligible"
                label={{ label: 'Conquest Eligible' }}
                orientation="horizontal"
                variant="container"
                value={values.roadblockEligible ? 'true' : 'false'}
                options={[
                  { label: 'Yes', value: 'true' },
                  { label: 'No', value: 'false' },
                ]}
                onValueChange={value => handleFormChange('roadblockEligible', value === 'true')}
                data-testid="roadblock-input"
              />

              <FormField title="Limit to Certain Advertisers">
                <Select
                  type="multi"
                  placeholder="Search Advertiser"
                  leadingIcon={<SearchIcon size={16} />}
                  value={(values.advertiserIds ?? []).map(String)}
                  knownOptions={values.advertisers}
                  onValueChange={handleAdvertisersChange}
                  data-testid="advertiser-input"
                  list={
                    {
                      options: advertiserSelectOptions,
                      totalCount: advertiserTotalCount || advertiserSelectOptions.length,
                      loading: isAdvertiserLoading,
                      onSearch: handleAdvSearch,
                      onLoadMore: advertiserTotalCount > advertiserSelectOptions.length ? handleAdvScroll : undefined,
                    } as never
                  }
                />
              </FormField>

              <div className={styles.input}>
                <RadioGroup
                  name="targetWindow"
                  label={{ label: 'Target Window' }}
                  orientation="horizontal"
                  variant="container"
                  value={values.targetWindow ?? undefined}
                  options={[
                    { value: 'default', label: 'Default' },
                    { value: 'blank_', label: 'New Window' },
                  ]}
                  onValueChange={value => handleFormChange('targetWindow', value)}
                  validationState={errors.targetWindow ? 'error' : 'none'}
                  helperText={errors.targetWindow ?? undefined}
                  data-testid="targetWindow-input"
                />
              </div>

              <div className={styles.input}>
                <RadioGroup
                  name="preview"
                  label={{ label: 'Show Preview' }}
                  orientation="horizontal"
                  variant="container"
                  value={values.preview ? 'true' : 'false'}
                  options={[
                    { label: 'Yes', value: 'true' },
                    { label: 'No', value: 'false' },
                  ]}
                  onValueChange={value => handleFormChange('preview', value === 'true')}
                  data-testid="showPreview-input"
                />
              </div>

              <div className={styles.input}>
                <RadioGroup
                  name="adServeType"
                  label={{ label: 'Ad Serve Type' }}
                  orientation="horizontal"
                  variant="container"
                  value={values.adServeType ?? undefined}
                  options={[
                    { label: 'Fixed Bid', value: AdServeType.Fixed },
                    { label: 'Auction', value: AdServeType.Auction },
                  ]}
                  onValueChange={value => handleFormChange('adServeType', value)}
                  data-testid="adServe-input"
                />
              </div>

              <div className={styles.input}>
                <TextField
                  id="floorPrice"
                  name="floorPrice"
                  autoComplete="off"
                  className={styles.input_box_style}
                  min={0}
                  placeholder="Select floor price"
                  type="number"
                  step="any"
                  label={{ label: 'Floor Price' }}
                  value={values.floorPrice !== null && values.floorPrice !== undefined ? String(values.floorPrice) : ''}
                  leadingIcon="$"
                  trailingIcon="USD"
                  validationState={floorPriceError ? 'error' : 'none'}
                  helperText={floorPriceError}
                  onChange={value => handleFormChange('floorPrice', parseFloat(value.target.value))}
                  data-testid="inventory-floorprice-input"
                />
              </div>

              {values.slotType === SlotType.Product && (
                <div className={styles.input}>
                  <TextField
                    autoComplete="off"
                    id="tileNumber"
                    name="tileNumber"
                    className={styles.input_box_style}
                    placeholder="e.g 1,2,3"
                    type="text"
                    label={{ label: 'Tile Input' }}
                    value={values.tileNumber ?? ''}
                    validationState={tileNumberError ? 'error' : 'none'}
                    helperText={tileNumberError}
                    onChange={handleChange}
                    data-testid="tile-input"
                  />
                </div>
              )}
            </div>
          </SectionCard>

          <PlacementFormDrawer
            open={drawerOpen}
            platformId={values.platformId ?? undefined}
            slotType={(values.slotType || undefined) as SlotType | undefined}
            handleClose={() => setDrawerOpen(false)}
          />
        </div>
      )}
    </form>
  );
};

AdUnitForm.getLayout = page => {
  return <InternalLayout>{page}</InternalLayout>;
};

export default AdUnitForm;
