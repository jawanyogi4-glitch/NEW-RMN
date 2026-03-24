import { useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import { useFormik } from 'formik';
import { AdServeType, SlotType } from 'types';
import {
  carterColors,
  CarterInput,
  CarterRadioGroup,
  CarterSelect,
  TabularAutocomplete,
  Typography,
  Button as CarterButton,
} from 'shyftlabs-dsl';
import { addAdUnitSchema } from '@/common/schemas.yup';
import { Drawer } from '@/lib/material-ui';
import useUser from '@/contexts/user-data/user-data.hook';
import { usePlacementForDropdown } from '@/contexts/placement/placement.hook';
import { useAdvertiserForDropdown } from '@/contexts/advertiser/adSlotForm/adSlotform-advertiser.hook';
import PageHeader from '@/components/page-header/page-header.component';
import AdSlotService from '@/services/inventory/graphql/adSlot/adSlot.service';
import PlacementService from '@/services/inventory/graphql/placement/placement.service';
import PageTypeService from '@/services/page-type/page-type.service';
import { CloseIcon, CopyIcon, PlusIcon } from '@/lib/icons';
import { colors } from '@/lib/material-ui/theme';
import AdvertiserService from '@/services/advertisers/advertisers.service';
import ROUTES from '@/common/routes';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import PlatformService from '@/services/inventory/graphql/platform/platform.service';
import { showAlert } from '@/redux/actions';
import { AdUnitFormInitialValues } from '../interface/initialValues';
import styles from '../styles/ad-unit-form.module.scss';
import { getAdvertiserColumns, getPlacementColumns } from '../helpers/inventory-column.helper';
import { getPlatformsWithAssets, getSlotTypesWithAssets } from '../helpers/ad-unit-list.helper';
import InventoryRadioGroup from './inventory-radio-group/inventory-radioGroup.component';
import PlacementDrawer from './placement-drawer.component';

const AdUnitForm = () => {
  const router = useRouter();
  const { user } = useUser();
  const { adAssets, platformsImgAsset } = useConfigs();
  const adSlotService = useMemo(() => new AdSlotService(), []);
  const placementService = useMemo(() => new PlacementService(), []);
  const advertiserService = useMemo(() => new AdvertiserService(), []);
  const pageTypeService = useMemo(() => new PageTypeService(), []);
  const platformService = useMemo(() => new PlatformService(), []);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [initialValues, setInitialValues] = useState(AdUnitFormInitialValues);
  const isEditMode = !!router?.query?.id;
  const adSlotOptions = getSlotTypesWithAssets({ adAssets });

  const { data: existingData } = useSWR(
    { key: 'getAdSlotById', ...router.query, keepPreviousData: true },
    () => (router.query?.id ? adSlotService.getAdSlotById(router.query.id as string) : undefined),
    {
      onSuccess: async res => {
        if (res) {
          const {
            name,
            platformId,
            slotType,
            adSize,
            pageType,
            placementIds,
            status,
            roadblockEligible,
            auctionEligible,
            advertiserEligible,
            advertiserIds,
            targetWindow,
            adServeType,
            floorPrice,
            adTag,
            preview,
            tileNumber,
          } = res;
          const item: any = {
            name,
            platformId,
            slotType,
            adWidth: slotType === SlotType.Display && adSize ? parseInt(adSize.split('x')[0], 10) : 0,
            adHeight: slotType === SlotType.Display && adSize ? parseInt(adSize.split('x')[1], 10) : 0,
            pageType,
            placementIds,
            placements: [],
            roadblockEligible: roadblockEligible ? roadblockEligible.toString() : 'false',
            auctionEligible,
            advertiserEligible,
            status,
            advertiserIds,
            advertisers: [],
            targetWindow: targetWindow || 'default',
            adServeType: adServeType || AdServeType.Fixed,
            floorPrice: floorPrice || 0,
            adTag,
            preview: preview ? preview.toString() : 'false',
          };

          if (res.slotType === SlotType.Product) {
            item.tileNumber = tileNumber ? tileNumber.join() : '';
          }
          if (res?.placementIds.length) {
            const placements = await placementService.getPlacementsByIds(res?.placementIds);
            item.placements = placements.data?.placementsByIds;
          }
          if (res?.advertiserIds.length) {
            const advertisers = await advertiserService.getAdvertisersByIds(res.advertiserIds);
            item.advertisers = advertisers.data?.advertisersByIds;
          }
          setInitialValues(prev => ({
            ...prev,
            ...item,
          }));
        }
      },
    },
  );

  const { data: platformListResponse } = useSWR({ key: 'platform-list' }, () => platformService.getPlatforms());

  const platformList = getPlatformsWithAssets({
    platformList: platformListResponse?.content ?? [],
    assets: platformsImgAsset,
  });

  const adUnitFormInput = useFormik({
    initialValues,
    validationSchema: addAdUnitSchema,
    enableReinitialize: true,
    onSubmit: async values => {
      if (user) {
        // TODO: Values should be of type AdSlotInput, and No manipulation should occur at service layer
        if (existingData && router.query.id) {
          const response = await adSlotService.updateAdSlot(values as any, router.query.id as string);
          if (response.data?.updateAdSlot) {
            showAlert({ title: `Successfully updated ${values.name}`, variant: 'success' });
          }
        } else {
          const response = await adSlotService.createAdSlot(values as any);
          if (response.data?.createAdSlot) {
            showAlert({
              title: 'Successfully created new ad unit',
              variant: 'success',
              testId: 'inventory-adunit-success-message',
            });
          }
        }
        router.push(ROUTES.INVENTORY.BASE);
      }
    },
  });
  const { errors, values, isValid, dirty, handleChange, handleSubmit, setFieldValue } = adUnitFormInput;

  const {
    placementList,
    totalCount: placementTotalCount,
    isLoading: isPlacementLoading,
    handleSearch: handlePlacementSearch,
    handleTabularScroll: handlePlacementScroll,
  } = usePlacementForDropdown({
    platformId: values.platformId ?? '',
    slotType: values.slotType ?? undefined,
  });

  const {
    advertiserList,
    totalCount: advertiserTotalCount,
    isLoading: isAdvertiserLoading,
    handleScroll: handleAdvScroll,
    handleSearch: handleAdvSearch,
  } = useAdvertiserForDropdown();

  const placementColumns = getPlacementColumns();
  const advertiserColumns = getAdvertiserColumns();

  const { data: pageTypeData } = useSWR({ key: 'page-type-mappings', platform: values.platformId }, payload =>
    pageTypeService.getPageTypeList({
      filters: {
        platformId: payload.platform,
      },
    }),
  );

  const pageTypeOptions =
    pageTypeData?.pageTypeMappingsWithDistinctNames?.map(item => ({ label: item ?? '', value: item ?? '' })) ?? [];

  const handleFormChange = (field: any, value: any) => {
    if (field === 'placements') {
      const mappedIds = value.map((el: any) => el.id);
      setFieldValue('placementIds', mappedIds);
    } else if (field === 'advertisers') {
      const mappedIds = value.map((el: any) => el.id);
      setFieldValue('advertiserIds', mappedIds);
    }

    setFieldValue(field, value);
  };

  const handleDrawer = (e: any) => {
    e.preventDefault();
    if (drawerOpen) {
      setDrawerOpen(false);
    } else {
      setDrawerOpen(true);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <PageHeader
        title={`${existingData ? 'Edit Ad Unit' : 'Create Ad Unit'}`}
        showBackButton={!isEditMode}
        ActionComponent={() => (
          <div className={styles.headActionForm}>
            <CarterButton
              label="Cancel"
              variant="text-only"
              type="button"
              onClick={() => router.push(ROUTES.INVENTORY.BASE)}
            />
            <CarterButton
              data-testid="inventory-submit-button"
              label={isEditMode ? 'Save Changes' : 'Submit'}
              disabled={!isValid || !dirty}
              type="submit"
              size="small"
            />
          </div>
        )}
      />
      <div className={styles.container}>
        <div className={styles.formGroup}>
          <div className={styles.detailsAdTagSection}>
            <div className={styles.sectionCard}>
              <Typography variant="body-large-semibold" color={carterColors['text-900']}>
                Ad Unit Details
              </Typography>
              <CarterInput
                type="text"
                name="name"
                required
                labelProps={{ label: 'Name of Ad Unit', required: true }}
                value={values.name}
                error={!!errors.name}
                errorMessage={errors.name}
                onChange={handleChange}
                data-testid="inventory-name-input"
                autoComplete="off"
              />
            </div>
            <div className={styles.sectionCard}>
              <Typography variant="body-large-semibold" color={carterColors['text-900']}>
                Ad Tags
              </Typography>
              <div className={styles.adTagContent}>
                <p className={styles.adTag}>{values.adTag ? values.adTag : 'Nothing to Display'}</p>
                {/* <Typography variant="body-regular">{values.adTag ? values.adTag : 'Nothing to Display'}</Typography> */}
                <CarterButton
                  className={styles.copyButton}
                  label="Copy Tag"
                  variant="tertiary"
                  icon={<CopyIcon color={carterColors['brand-600']} />}
                  iconPosition="left"
                  size="small"
                  type="button"
                  onClick={(e: any) => {
                    e.preventDefault();
                    navigator.clipboard.writeText(values.adTag);
                    showAlert({ title: 'Copied data to clipboard', variant: 'info' });
                  }}
                />
              </div>
            </div>
          </div>
          <div className={styles.unitDetailSection}>
            <Typography variant="body-large-semibold">Unit Detail&nbsp;&#x2a;</Typography>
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
              disabled={isEditMode}
              selectedValue={values.platformId}
              handleChange={value => handleFormChange('platformId', value.value)}
            />
            <InventoryRadioGroup
              options={adSlotOptions}
              labelProps={{
                label: 'Ad Type',
                variant: 'body-medium',
              }}
              error={{
                isError: !!errors.slotType,
                message: errors.slotType ?? '',
              }}
              disabled={isEditMode}
              selectedValue={values.slotType ?? ''}
              handleChange={value => handleFormChange('slotType', value.value)}
            />
            <div>
              {values.slotType === SlotType.Display && (
                <div className={styles.adSizeSection}>
                  <CarterInput
                    className={styles.adSizeInput}
                    name="adWidth"
                    type="number"
                    error={!!errors.adWidth}
                    errorMessage={errors.adWidth}
                    disabled={isEditMode}
                    value={values.adWidth}
                    onChange={value => handleFormChange('adWidth', parseInt(value.target.value, 10))}
                    data-testid="adSize-width-input"
                  />
                  <CloseIcon color={colors.textColorDark} size={14} />
                  <CarterInput
                    className={styles.adSizeInput}
                    name="adHeight"
                    type="number"
                    disabled={isEditMode}
                    error={!!errors.adHeight}
                    errorMessage={errors.adHeight}
                    value={values.adHeight}
                    onChange={value => handleFormChange('adHeight', parseInt(value.target.value, 10))}
                    data-testid="adSize-height-input"
                  />
                </div>
              )}
            </div>
            <div className={styles.pageTypeSelect}>
              <div className={styles.field}>
                <CarterSelect
                  id="pageType"
                  label="Page Type"
                  width="100%"
                  disabled={isEditMode || !values.platformId}
                  placeholder="Search Page"
                  errorMessage={errors.pageType ? errors.pageType : undefined}
                  options={pageTypeOptions}
                  value={values.pageType ?? undefined}
                  onChange={value => handleFormChange('pageType', value.target.value)}
                  testId="inventory-pagetype-input"
                />
              </div>
              <div className={styles.field} />
            </div>
          </div>
          <div className={styles.advancedDetailSection}>
            <Typography variant="h2-bold">Advanced Settings (Optional)</Typography>
            <div className={styles.advancedInput}>
              <div className={styles.section}>
                <div className={styles.placementSelect}>
                  <div className={styles.placementSectionTitle}>
                    <Typography variant="body-regular" color={carterColors['text-800']}>
                      Add to Existing Placement
                    </Typography>
                    <CarterButton
                      className={styles.placementButton}
                      icon={<PlusIcon color={carterColors['brand-600']} />}
                      iconPosition="left"
                      label="Create New Placement"
                      variant="text-only"
                      onClick={handleDrawer}
                    />
                  </div>
                  <TabularAutocomplete
                    testId="placement-input"
                    inputProps={{
                      placeholder: 'Search Placements',
                    }}
                    columns={placementColumns}
                    options={placementList}
                    enableRowSelection
                    loading={isPlacementLoading}
                    selectedOptions={values.placements ?? []}
                    hasNextPage={placementTotalCount > Number(placementList.length)}
                    onScroll={handlePlacementScroll}
                    onSelectionChange={items => handleFormChange('placements', items)}
                    handleSearch={handlePlacementSearch}
                  />
                </div>
                <div className={styles.input}>
                  <Typography variant="body-medium">Conquest Eligible</Typography>
                  <CarterRadioGroup
                    value={values.roadblockEligible}
                    radioFirst
                    options={[
                      { label: 'Yes', value: 'true' },
                      { label: 'No', value: 'false' },
                    ]}
                    onValueChange={value => handleFormChange('roadblockEligible', value)}
                    data-testid="roadblock-input"
                  />
                </div>
              </div>
              <div className={styles.section}>
                <div className={styles.input}>
                  <Typography variant="body-medium">Limit to Certain Advertisers</Typography>
                  <TabularAutocomplete
                    testId="advertiser-input"
                    inputProps={{
                      placeholder: 'Search Advertiser',
                    }}
                    columns={advertiserColumns}
                    options={advertiserList}
                    enableRowSelection
                    loading={isAdvertiserLoading}
                    selectedOptions={values.advertisers ?? []}
                    hasNextPage={advertiserTotalCount > Number(advertiserList.length)}
                    onScroll={handleAdvScroll}
                    onSelectionChange={items => handleFormChange('advertisers', items)}
                    handleSearch={handleAdvSearch}
                  />
                </div>
                <div className={styles.input}>
                  <Typography variant="body-medium">Target Window</Typography>
                  <CarterRadioGroup
                    value={values.targetWindow}
                    radioFirst
                    options={[
                      { value: 'default', label: 'Default' },
                      { value: 'blank_', label: 'New Window' },
                    ]}
                    onValueChange={value => handleFormChange('targetWindow', value)}
                    data-testid="targetWindow-input"
                  />
                  {errors.targetWindow && (
                    <Typography variant="body-medium" color={carterColors['red-700']}>
                      {errors.targetWindow}
                    </Typography>
                  )}
                </div>
              </div>
              <div className={styles.section}>
                <div className={styles.input}>
                  <Typography variant="body-medium">Show Preview</Typography>
                  <CarterRadioGroup
                    value={values.preview}
                    radioFirst
                    options={[
                      { label: 'Yes', value: 'true' },
                      { label: 'No', value: 'false' },
                    ]}
                    onValueChange={value => handleFormChange('preview', value)}
                    data-testid="showPreview-input"
                  />
                </div>
                <div className={styles.input}>
                  <Typography variant="body-medium">Ad Serve Type</Typography>
                  <CarterRadioGroup
                    value={values.adServeType}
                    radioFirst
                    options={[
                      { label: 'Fixed Bid', value: AdServeType.Fixed },
                      { label: 'Auction', value: AdServeType.Auction },
                    ]}
                    onValueChange={value => handleFormChange('adServeType', value)}
                    data-testid="adServe-input"
                  />
                </div>
              </div>
              <div className={styles.section}>
                <div className={styles.input}>
                  <Typography variant="body-medium">Floor Price</Typography>
                  <CarterInput
                    name="floorPrice"
                    autoComplete="off"
                    className={styles.inputBoxStyle}
                    min={0}
                    error={!!errors.floorPrice}
                    errorMessage={errors.floorPrice}
                    placeholder="Select floor price"
                    type="number"
                    step="any"
                    value={values.floorPrice ?? undefined}
                    iconProps={{
                      end: [
                        {
                          icon: 'USD',
                        },
                      ],
                      start: [
                        {
                          icon: '$',
                        },
                      ],
                    }}
                    onChange={value => handleFormChange('floorPrice', parseFloat(value.target.value))}
                    data-testid="inventory-floorprice-input"
                  />
                </div>
                {values.slotType === SlotType.Product && (
                  <div className={styles.input}>
                    <Typography variant="body-medium">Tile Input</Typography>
                    <CarterInput
                      autoComplete="off"
                      name="tileNumber"
                      className={styles.inputBoxStyle}
                      error={!!errors.tileNumber}
                      errorMessage={errors.tileNumber}
                      placeholder="e.g 1,2,3"
                      type="text"
                      value={values.tileNumber}
                      iconProps={{
                        end: [
                          {
                            icon: 'USD',
                          },
                        ],
                        start: [
                          {
                            icon: '$',
                          },
                        ],
                      }}
                      onChange={handleChange}
                      data-testid="tile-input"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          <Drawer anchor="right" onClose={handleDrawer} open={drawerOpen}>
            <PlacementDrawer
              platformId={values.platformId ?? undefined}
              slotType={values.slotType ?? undefined}
              handleClose={() => {
                setDrawerOpen(false);
              }}
            />
          </Drawer>
        </div>
      </div>
    </form>
  );
};

export default AdUnitForm;
