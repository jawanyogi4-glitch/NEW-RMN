import { CarterCheckbox, carterColors, CarterInput, CarterRadioGroup, Typography } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import { useEffect, useRef, useState } from 'react';
import FormHeaderSnippet from '@/modules/campaign-forms/ad-item/component/sections/common/form-header-snippet.component';
import { BookImage, Bookmark } from '@/lib/icons';
import Field from '@/components/field/field.component';
import UnifiedAdTypePicker from '@/modules/social-campaign-forms/common/unified-ad-type-picker/unified-ad-type-picker.component';
import { useAdTypeManager } from '@/modules/social-campaign-forms/creative/hooks/useAdTypeManager.hook';
import { UnifiedCreativeFormInput } from '@/modules/social-campaign-forms/helpers/creative-form-type';
import { useCreativeFormContext } from '@/modules/social-campaign-forms/creative/context/creative-form.provider';
import { useAdItemDetails } from '@/modules/social-campaign-forms/contexts/ad-item-details.provider';
import {
  CREATIVE_CREATE_METHOD,
  getUnifiedCreativeInitialValues,
} from '@/modules/social-campaign-forms/helpers/unified-creative-form.helper';
import styles from './creative-setup.module.scss';
import ExistingCreativeComponent from './existing-creative.component';

interface ICreativeSetup {
  isCampaignConfigLoading?: boolean;
  adTypeOptions: Array<{ label: string; value: string; disabled?: boolean }>;
  creativeSizeOptions?: Array<{ label: string; value: string }>;
}

const CreativeSetup: React.FC<ICreativeSetup> = props => {
  const { adTypeOptions = [], isCampaignConfigLoading } = props;
  const { isViewMode, isEditMode } = useCreativeFormContext();
  const { adItem } = useAdItemDetails();
  const { touched, errors, values, initialValues, setValues, setFieldTouched, setFieldValue, handleChange } =
    useFormikContext<UnifiedCreativeFormInput>();
  const [isScratch, setIsScratch] = useState(values.sourceId == null);
  const scratchStashRef = useRef<UnifiedCreativeFormInput | null>(null);

  useEffect(() => {
    if (values.sourceId != null) {
      setIsScratch(false);
    }
  }, [values.sourceId]);

  const isFavorite = values.favoriteName != null;
  const isFaveLocked = isEditMode === true && initialValues.favoriteName != null;
  const { handleAdTypeChange } = useAdTypeManager({
    values,
    setValues,
    setFieldTouched,
    adTypeOptions,
    isEditMode: isEditMode ?? false,
    restrictAdTypesToAdItem: Number(adItem?.adTypes?.length) > 0,
  });

  const handleCreateOptionChange = async (option: boolean) => {
    if (option && isEditMode) {
      setValues({ ...initialValues, isCreativeScratch: true } as any);
      setIsScratch(true);
      return;
    }

    if (option) {
      // Returning to "create from scratch" — restore stashed scratch values if any
      if (scratchStashRef.current) {
        setValues({ ...scratchStashRef.current } as any);
        setIsScratch(true);
        return;
      }
      // No prior scratch state (form opened in use-existing mode) — fall through to reset
    }

    // Switching to "use existing": stash current scratch values, then reset.
    // Also handles first-time switch to scratch with no stash (loads defaults).
    const iValues = await getUnifiedCreativeInitialValues(undefined, { adItem });
    setValues((prev: any) => {
      if (!option) {
        scratchStashRef.current = { ...prev };
      }
      const values = { ...prev };
      Object.entries(iValues).forEach(([key, value]) => {
        (values as any)[key] = value === null ? undefined : value;
      });
      values.sourceId = null;
      values.placementAssets = [];
      // Clear creative-section stash fields and ad-type-specific cards so upload sections reset visually.
      // isCreativeScratch change triggers a key-based remount of all ad-type form sections.
      // By-ad-type stash maps must also be cleared so ad-type switches in "use existing" mode
      // don't restore old scratch data via handleAdTypeChange.
      (values as any).displayTabStash = undefined;
      (values as any).videoTabStash = undefined;
      (values as any).audioTabStash = undefined;
      (values as any).displayCreativeMode = undefined;
      (values as any).audioCreativeMode = undefined;
      (values as any).videoCard = undefined;
      (values as any).audioCard = undefined;
      (values as any).formFieldsByAdType = {};
      (values as any).assetUrlByAdType = {};
      (values as any).placementAssetByAdType = {};
      (values as any).videoCardByAdType = {};
      (values as any).audioCardByAdType = {};
      (values as any).nativeCardsByAdType = {};
      (values as any).nativeTemplateByAdType = {};
      (values as any).placementAssetsByAdType = {};
      (values as any).displayEnabledPlacementIdsByAdType = {};
      (values as any).sizeByAdType = {};
      (values as any).impressionTrackingUrlsByAdType = {};
      (values as any).productCardByAdType = {};
      (values as any).favoriteNameByAdType = {};
      (values as any).isCreativeScratch = option;
      return values;
    });
    setIsScratch(option);
  };
  return (
    <div className={styles.container}>
      <FormHeaderSnippet
        icon={<BookImage />}
        title="How do you want to set up this creative?"
        subTitle="Set creative name and type"
      />
      <div className={styles.body_container}>
        <CarterRadioGroup
          radioFirst
          className={styles.create_option_radio_group}
          value={isScratch}
          onValueChange={value => handleCreateOptionChange(value)}
          options={CREATIVE_CREATE_METHOD.map(opt => ({
            ...opt,
            mainClass: opt.value === isScratch ? styles.main_class_active : styles.main_class_inactive,
          }))}
          renderOption={(item: any) => (
            <div className={styles.create_option_button}>
              <Typography variant="body-semibold" color={carterColors['text-900']}>
                {item.label}
              </Typography>
              <Typography variant="caption-regular" color={carterColors['text-500']}>
                {item.description}
              </Typography>
            </div>
          )}
        />

        {!isScratch && <ExistingCreativeComponent onCreateNew={() => handleCreateOptionChange(true)} />}
        <div className={styles.separator} />
        <Field label="Creative Name" required errorMessage={touched.name && errors.name}>
          <CarterInput
            placeholder="Enter a name for your creative"
            id="name"
            name="name"
            value={values.name ?? ''}
            onChange={handleChange}
            disabled={isViewMode}
          />
        </Field>
        <Field label="Ad Type" required fullWidth>
          <UnifiedAdTypePicker
            withMargin={false}
            options={adTypeOptions}
            selected={values?.adType ?? ''}
            loading={isCampaignConfigLoading}
            disabled={isEditMode || isViewMode}
            handleAdSelect={adType => handleAdTypeChange(adType as string)}
          />
        </Field>
        {isScratch && (
          <div className={styles.fav_container}>
            <div className={styles.fav_wrapper}>
              <div className={styles.fav_heading_container}>
                <div className={styles.fav_icon_container}>
                  <Bookmark size={32} fill={carterColors['yellow-700']} color={carterColors['yellow-700']} />
                </div>
                <div className={styles.fav_heading_wrapper}>
                  <Typography variant="body-semibold" color={carterColors['text-900']}>
                    Mark as Favorite
                  </Typography>
                  <Typography variant="caption-regular" color={carterColors['text-500']}>
                    Saved to your favorites library — quickly select it in future campaigns without re-entering copy,
                    assets, or placements.
                  </Typography>
                </div>
              </div>
              <CarterCheckbox
                checked={isFavorite}
                disabled={isFaveLocked}
                onChange={({ target }) => {
                  setFieldValue('favoriteName', target.checked ? '' : null);
                }}
              />
            </div>
            {isFavorite && (
              <Field fullWidth label="Favourite name" required errorMessage={touched.name && errors.name}>
                <CarterInput
                  required
                  placeholder="e.g. Evergreen Brand Video 9:16"
                  id="favoriteName"
                  name="favoriteName"
                  value={values.favoriteName ?? ''}
                  onChange={handleChange}
                />
              </Field>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default CreativeSetup;
