import React, { useMemo, useState } from 'react';
import { useFormikContext } from 'formik';
import { carterColors } from 'shyftlabs-dsl';
import { ChannelCode, EditableTypedTranslation } from 'types';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
import { Banknote, BookCheck } from '@/lib/icons';
import ConfigurableFormField from '@/components/configurable-form-field/configurable-form-field.component';
import type { ConfigurableFormFieldDatePickerProps } from '@/components/configurable-form-field/configurable-form-field.component';
import { useKeywordsForAdItem } from '@/modules/campaign-forms/ad-item/helper/ad-item-form-list.helper';
import { isDv360DspChannel } from '@/modules/social-campaign-forms/creative/utils/dv360-native-creative.util';
import { isOffsiteCampaignDateField } from '@/modules/social-campaign-forms/helpers/offsite-campaign-form.helper';
import {
  groupOffsiteAdItemFields,
  OFFSITE_AD_ITEM_FORM_NOTES,
  OFFSITE_AD_ITEM_GEOLOCATION_KEY,
} from '../../helper/offsite-ad-item-form.helper';
import styles from '../../styles/offsite-ad-item-edit-form.module.scss';
import OffsiteFormAccordion from './common/offsite-form-accordion/offsite-form-accordion.component';
import OffsiteAdItemGeoLocation from './common/offsite-ad-item-geolocation/offsite-ad-item-geolocation.component';
import OffsiteAdItemPlacement from './common/offsite-ad-item-placement/offsite-ad-item-placement.component';
import OffsiteAdItemKeywordTargeting from './common/offsite-ad-item-keyword-targeting/offsite-ad-item-keyword-targeting.component';

interface OffsiteAdItemEditFormProps {
  translations: EditableTypedTranslation[];
  dspCode?: string | null;
}

const OffsiteAdItemEditForm: React.FC<OffsiteAdItemEditFormProps> = ({ translations, dspCode }) => {
  const { values, setFieldValue, errors } = useFormikContext<Record<string, unknown>>();
  const isTiktok = dspCode === ChannelCode.Tiktok;
  // Channel-status edit only: DV360 date fields are date-only (no time picker).
  const dateOnly = isDv360DspChannel(dspCode);

  const {
    basicFields,
    budgetFields,
    targetingFields,
    geolocationField,
    placementField,
    keywordsField,
    negativeKeywordsField,
    otherFields,
  } = useMemo(() => groupOffsiteAdItemFields(translations, dspCode), [translations, dspCode]);

  const [keywordsLocalList, setKeywordsLocalList] = useState<string[]>([]);
  const [negativeKeywordsLocalList, setNegativeKeywordsLocalList] = useState<string[]>([]);

  const {
    list: keywordsList,
    isLoading: isLoadingKeywords,
    handleSearch: handleKeywordsSearch,
    handleScroll: handleKeywordsScroll,
  } = useKeywordsForAdItem({ key: 'keyword', enableFetch: !!keywordsField });

  const {
    list: negativeKeywordsList,
    isLoading: isLoadingNegativeKeywords,
    handleSearch: handleNegativeKeywordsSearch,
    handleScroll: handleNegativeKeywordsScroll,
  } = useKeywordsForAdItem({ key: 'negative-keyword', enableFetch: !!negativeKeywordsField });

  const hasBasicFields = basicFields.length > 0;
  const hasBudgetFields = budgetFields.length > 0;
  const hasTargetingFields =
    targetingFields.length > 0 || !!geolocationField || !!placementField || !!keywordsField || !!negativeKeywordsField;
  const hasOtherFields = otherFields.length > 0;

  const getDateFieldAdditionalProps = (
    field: EditableTypedTranslation,
  ): ConfigurableFormFieldDatePickerProps | undefined => {
    if (!isOffsiteCampaignDateField(field)) return undefined;
    return {
      withTimezone: true,
      pickerType: field.key === 'endDate' ? 'endDate' : 'startDate',
    };
  };

  return (
    <div className={styles.form_container}>
      {hasBasicFields && (
        <OffsiteFormAccordion
          title={OFFSITE_AD_ITEM_FORM_NOTES.adItemSetup.accordionTitle}
          subtitle={OFFSITE_AD_ITEM_FORM_NOTES.adItemSetup.accordionSubtitle}
        >
          <FormCardLayout
            headerProps={{
              icon: <BookCheck />,
              title: OFFSITE_AD_ITEM_FORM_NOTES.adItemSetup.cardTitle,
              subTitle: OFFSITE_AD_ITEM_FORM_NOTES.adItemSetup.cardSubtitle,
            }}
          >
            <div className={styles.fields_grid}>
              {basicFields.map(field => (
                <ConfigurableFormField
                  key={field.key}
                  field={field}
                  value={values[field.key]}
                  onChange={newValue => setFieldValue(field.key, newValue)}
                  errorMessage={errors[field.key] as string}
                  additionalProps={getDateFieldAdditionalProps(field)}
                  dateOnly={dateOnly}
                />
              ))}
            </div>
          </FormCardLayout>
        </OffsiteFormAccordion>
      )}
      {hasBudgetFields && (
        <OffsiteFormAccordion
          title={OFFSITE_AD_ITEM_FORM_NOTES.budgetBidding.accordionTitle}
          subtitle={OFFSITE_AD_ITEM_FORM_NOTES.budgetBidding.accordionSubtitle}
        >
          <FormCardLayout
            headerProps={{
              icon: <Banknote color={carterColors['green-500']} />,
              iconVariant: 'success',
              title: OFFSITE_AD_ITEM_FORM_NOTES.budgetBidding.cardTitle,
              subTitle: OFFSITE_AD_ITEM_FORM_NOTES.budgetBidding.cardSubtitle,
            }}
          >
            <div className={styles.fields_grid}>
              {budgetFields.map(field => (
                <ConfigurableFormField
                  key={field.key}
                  field={field}
                  value={values[field.key]}
                  onChange={newValue => setFieldValue(field.key, newValue)}
                  errorMessage={errors[field.key] as string}
                  additionalProps={getDateFieldAdditionalProps(field)}
                  dateOnly={dateOnly}
                />
              ))}
            </div>
          </FormCardLayout>
        </OffsiteFormAccordion>
      )}
      {hasTargetingFields && (
        <OffsiteFormAccordion
          title={OFFSITE_AD_ITEM_FORM_NOTES.targeting.accordionTitle}
          subtitle={OFFSITE_AD_ITEM_FORM_NOTES.targeting.accordionSubtitle}
        >
          <FormCardLayout
            headerProps={{
              icon: <BookCheck />,
              title: OFFSITE_AD_ITEM_FORM_NOTES.targeting.cardTitle,
              subTitle: OFFSITE_AD_ITEM_FORM_NOTES.targeting.cardSubtitle,
            }}
          >
            <div className={styles.targeting_fields_container}>
              <div className={styles.fields_grid}>
                {targetingFields.map(field => (
                  <ConfigurableFormField
                    key={field.key}
                    field={field}
                    value={values[field.key]}
                    onChange={newValue => setFieldValue(field.key, newValue)}
                    errorMessage={errors[field.key] as string}
                    additionalProps={getDateFieldAdditionalProps(field)}
                    dateOnly={dateOnly}
                  />
                ))}

                {((!isTiktok && keywordsField) || negativeKeywordsField) && (
                  <div>
                    {!isTiktok && keywordsField && (
                      <ConfigurableFormField
                        key={keywordsField.key}
                        field={keywordsField}
                        value={values[keywordsField.key]}
                        onChange={newValue => setFieldValue(keywordsField.key, newValue)}
                        errorMessage={errors[keywordsField.key] as string}
                        keywordSearchProps={{
                          list: keywordsList,
                          isLoading: isLoadingKeywords,
                          handleSearch: handleKeywordsSearch,
                          handleScroll: handleKeywordsScroll,
                          localList: keywordsLocalList,
                          onLocalListAdd: items => setKeywordsLocalList(prev => [...prev, ...items]),
                        }}
                      />
                    )}
                    {negativeKeywordsField && (
                      <ConfigurableFormField
                        key={negativeKeywordsField.key}
                        field={negativeKeywordsField}
                        value={values[negativeKeywordsField.key]}
                        onChange={newValue => setFieldValue(negativeKeywordsField.key, newValue)}
                        errorMessage={errors[negativeKeywordsField.key] as string}
                        keywordSearchProps={{
                          list: negativeKeywordsList,
                          isLoading: isLoadingNegativeKeywords,
                          handleSearch: handleNegativeKeywordsSearch,
                          handleScroll: handleNegativeKeywordsScroll,
                          localList: negativeKeywordsLocalList,
                          onLocalListAdd: items => setNegativeKeywordsLocalList(prev => [...prev, ...items]),
                        }}
                      />
                    )}
                  </div>
                )}
              </div>

              {isTiktok && keywordsField && (
                <OffsiteAdItemKeywordTargeting
                  field={keywordsField}
                  value={values[keywordsField.key]}
                  onChange={newValue => setFieldValue(keywordsField.key, newValue)}
                  errorMessage={errors[keywordsField.key] as string}
                  keywordSearchProps={{
                    list: keywordsList,
                    isLoading: isLoadingKeywords,
                    handleSearch: handleKeywordsSearch,
                    handleScroll: handleKeywordsScroll,
                    localList: keywordsLocalList,
                    onLocalListAdd: items => setKeywordsLocalList(prev => [...prev, ...items]),
                  }}
                />
              )}

              {geolocationField && (
                <OffsiteAdItemGeoLocation
                  field={geolocationField}
                  value={values[OFFSITE_AD_ITEM_GEOLOCATION_KEY]}
                  onChange={newValue => setFieldValue(OFFSITE_AD_ITEM_GEOLOCATION_KEY, newValue)}
                  errorMessage={errors[OFFSITE_AD_ITEM_GEOLOCATION_KEY]}
                />
              )}
              {placementField && (
                <OffsiteAdItemPlacement
                  field={placementField}
                  value={values[placementField.key]}
                  onChange={newValue => setFieldValue(placementField.key, newValue)}
                  errorMessage={errors[placementField.key]}
                />
              )}
            </div>
          </FormCardLayout>
        </OffsiteFormAccordion>
      )}
      {hasOtherFields && (
        <OffsiteFormAccordion
          title={OFFSITE_AD_ITEM_FORM_NOTES.additionalFieldsTitle}
          subtitle={OFFSITE_AD_ITEM_FORM_NOTES.additionalFieldsTitle}
        >
          <FormCardLayout
            headerProps={{
              icon: <BookCheck />,
              title: OFFSITE_AD_ITEM_FORM_NOTES.additionalFieldsTitle,
              subTitle: OFFSITE_AD_ITEM_FORM_NOTES.additionalFieldsTitle,
            }}
          >
            <div className={styles.fields_grid}>
              {otherFields.map(field => (
                <ConfigurableFormField
                  key={field.key}
                  field={field}
                  value={values[field.key]}
                  onChange={newValue => setFieldValue(field.key, newValue)}
                  errorMessage={errors[field.key] as string}
                  additionalProps={getDateFieldAdditionalProps(field)}
                  dateOnly={dateOnly}
                />
              ))}
            </div>
          </FormCardLayout>
        </OffsiteFormAccordion>
      )}
    </div>
  );
};

export default OffsiteAdItemEditForm;
