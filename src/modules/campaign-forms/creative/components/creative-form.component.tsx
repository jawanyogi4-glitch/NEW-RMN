import { carterColors, CarterInput, CarterRadioGroup, CarterSwitch, Tooltip, Typography } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import { AdItemType, CreativeSizeType } from 'types';
import Field from '@/components/field/field.component';
import DateRangePicker from '@/components/date-picker/date-range-picker/date-range-picker.component';
import {
  MATCHING_DATE_TOOL_TIP,
  useCreativeDatePickerProps,
} from '@/modules/campaign/submodules/creative/helper/creative.helper';
import { DateUtils } from '@/components/date-picker/helper/date-utils';
import DateTimeParser from '@/lib/date-time-parser';
import { ImagePlay } from '@/lib/icons';
import useAccount from '@/contexts/account/account-data.hook';
import { BOOLEAN_OPTIONS } from '@/common/picker-options';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { BOOLEAN_ENUM } from '@/common/constants';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import styles from '../styles/creative-form.module.scss';
import { CreativeFormInput, useCreativeFormContext } from '../context/creative-form.provider';
import AdTypePicker from '../../common/ad-type-picker/ad-type-picker.component';
import { useAdItemDetails } from '../../contexts/ad-item-details.provider';
import FormHeaderSnippet from '../../ad-item/component/sections/common/form-header-snippet.component';
import CreativeDynamicForm from './creative-dynamic-form.component';
import CreativeTargeting from './common/creative-targeting.component';

const CreativeForm = () => {
  const { values, touched, errors, setValues, handleChange } = useFormikContext<CreativeFormInput>();
  const { enableCompanionAds } = useConfigs();
  const { enableCreativeTargeting } = useFeatureFlag();
  const { adItem } = useAdItemDetails();
  const { timeZone } = useAccount();
  const datePickerProps = useCreativeDatePickerProps(adItem);
  const { isViewMode } = useCreativeFormContext();

  const showCompanionBanner = enableCompanionAds && values.sizeType === CreativeSizeType.Video;

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <FormHeaderSnippet
          icon={<ImagePlay />}
          title="Creative Details"
          subTitle="Set precise displaying details for your creatives *"
        />
        <div className={styles.form_container}>
          <div className={styles.info_container}>
            <div className={styles.field_row}>
              <Field label="Name" required fullWidth errorMessage={touched.name && errors.name}>
                <CarterInput
                  name="name"
                  placeholder="Enter Creative Name"
                  disabled={isViewMode}
                  onChange={handleChange}
                  value={values.name}
                />
              </Field>
              <Field label="Brand" required fullWidth>
                <CarterInput name="brand" placeholder="Advertiser Name" disabled value={adItem?.advertiserName ?? ''} />
              </Field>
            </div>
            <div className={styles.half_width}>
              <Field
                label="Start and End Date"
                required
                RightComponent={() => (
                  <Tooltip title={MATCHING_DATE_TOOL_TIP[values.matchDates ? 'ON' : 'OFF']}>
                    <span>
                      <CarterSwitch
                        filled={false}
                        id="date-sync"
                        variant="DEFAULT"
                        checked={!!values.matchDates}
                        disabled={isViewMode}
                        onChange={({ target }) => {
                          setValues(prev => ({
                            ...prev,
                            matchDates: target.checked,
                            ...(target.checked && {
                              startDate: adItem?.startDate,
                              endDate: !DateUtils.isEOD(adItem?.endDate, timeZone)
                                ? DateTimeParser.utc(adItem?.endDate).add(1, 'second')
                                : adItem?.endDate,
                            }),
                          }));
                        }}
                      />
                    </span>
                  </Tooltip>
                )}
              >
                <DateRangePicker
                  value={{
                    startDate: values.startDate,
                    endDate: values.endDate,
                  }}
                  withTimezone
                  calendarProps={datePickerProps}
                  disabled={!!values.matchDates || isViewMode}
                  onChange={(value: any) => {
                    setValues(prev => ({
                      ...prev,
                      startDate: value.startDate,
                      endDate: value.endDate,
                    }));
                  }}
                />
              </Field>
            </div>
          </div>
          <div className={styles.other_container}>
            <Field label="Creative Type">
              <AdTypePicker disabled selected={values.sizeType as AdItemType} />
            </Field>
            <CreativeDynamicForm type={values.sizeType as AdItemType} />
          </div>
        </div>
      </div>
      {showCompanionBanner && (
        <div className={styles.companion_ad_selection}>
          <div className={styles.banner}>
            <div className={styles.banner_info}>
              <Typography variant="body-large-semibold" color={carterColors['text-900']}>
                Companion Banner
              </Typography>
              <Typography>Create companion banner with this creative</Typography>
            </div>
            <Field label="Companion Banner?" fullWidth>
              <CarterRadioGroup
                options={BOOLEAN_OPTIONS}
                value={values.companionAd ? BOOLEAN_ENUM.YES : BOOLEAN_ENUM.NO}
                radioFirst
                onValueChange={value => {
                  setValues(prev => ({
                    ...prev,
                    companionAd: value === BOOLEAN_ENUM.YES,
                    companionAdType: '',
                    companionMetadata: {},
                  }));
                }}
              />
            </Field>
          </div>
        </div>
      )}
      {values.companionAd && enableCompanionAds && (
        <div className={styles.companion_ad_container}>
          <Typography variant="body-large-semibold" color={carterColors['text-900']}>
            Companion Ad
          </Typography>
          <Field label="Ad Type" errorMessage={touched.companionAdType && errors.companionAdType}>
            <AdTypePicker
              hiddenTypes={[AdItemType.Video]}
              selected={values.companionAdType as AdItemType}
              handleAdSelect={value => {
                const isProductAd = value === AdItemType.Product;
                const hasProductAlreadySelected = !!values.productIdList?.length;
                const firstProduct = values.productIdList?.[0];
                setValues(prev => ({
                  ...prev,
                  companionAdType: value,
                  productsRequired: value === AdItemType.NativeFixed,
                  companionMetadata:
                    isProductAd && hasProductAlreadySelected ? { contentUrl: firstProduct?.thumbnail } : {},
                }));
              }}
            />
          </Field>
          <div className={styles.divider} />
          <CreativeDynamicForm type={values.companionAdType as AdItemType} isCompanionAd />
        </div>
      )}
      {enableCreativeTargeting && <CreativeTargeting />}
    </div>
  );
};

export default CreativeForm;
