import { useMemo } from 'react';
import { useFormikContext } from 'formik';
import useSWR from 'swr';
import { EnumGender } from 'types';
import { UnifiedAdItemFormInput } from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form-types';
import { getUnifiedFieldsAndValues } from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form.helper';
import UnifiedAdItemService from '@/services/unified-ad-items/unified-ad-items.service';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';

const AGE_RANGE_OPTIONS = Array.from({ length: 63 }, (_, i) => ({
  label: String(i + 18),
  value: i + 18,
}));

const ALL_GENDER_VALUES = Object.values(EnumGender);

/** Full set from `types` enums; `label` from config when supported, else formatted value; `disabled` when not in config. */
export type UnifiedDemographicTargetingOption = {
  label: string;
  value: string;
  disabled: boolean;
};

const formatValueLabel = (raw: string) =>
  raw
    .toLowerCase()
    .split('_')
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

const buildOptionsFromEnumAndApi = (
  enumValues: string[],
  apiItems: { label: string; value: string }[],
): UnifiedDemographicTargetingOption[] => {
  const apiByValue = new Map(apiItems.map(item => [item.value.toUpperCase(), item]));

  return enumValues.map(value => {
    const match = apiByValue.get(value.toUpperCase());
    return {
      value,
      label: match?.label ?? formatValueLabel(value),
      disabled: !match,
    };
  });
};

export const useUnifiedAdItemDemographicTargeting = () => {
  const { values } = useFormikContext<UnifiedAdItemFormInput>();

  const adItemService = useMemo(() => new UnifiedAdItemService(), []);
  const configService = useMemo(() => new UnifiedCampaignService(), []);

  const { data: languages } = useSWR({ key: 'languages' }, () => adItemService.getLanguages());

  const maxAgeRange = useMemo(() => {
    if (values.minAge) {
      return AGE_RANGE_OPTIONS.filter(age => age.value > (values.minAge || 0));
    }
    return AGE_RANGE_OPTIONS;
  }, [values.minAge]);

  const maxAgeSelectOptions = useMemo(
    () => maxAgeRange.map(opt => (opt.value === 75 ? { ...opt, label: '75+' } : opt)),
    [maxAgeRange],
  );

  const minAgeRange = useMemo(() => {
    if (values.maxAge) {
      return AGE_RANGE_OPTIONS.filter(age => age.value < (values.maxAge || 0));
    }
    return AGE_RANGE_OPTIONS;
  }, [values.maxAge]);

  const { data: targetingConfig } = useSWR({ key: 'targeting-config-details' }, () =>
    configService.findOffsiteCampaignConfig({
      channels: Array.from(new Set(values.adAccounts?.map(adAccount => adAccount?.dspCode).filter(Boolean) ?? [])),
      requestedFields: ['devices', 'gender'],
      sort: '+rank',
      context: [
        {
          fieldName: 'ad_type',
          values: values?.adTypes ? values.adTypes : [],
        },
      ],
    }),
  );

  const deviceOptionsFromApi = useMemo(() => getUnifiedFieldsAndValues(targetingConfig, 'devices'), [targetingConfig]);
  const genderOptionsFromApi = useMemo(() => getUnifiedFieldsAndValues(targetingConfig, 'gender'), [targetingConfig]);

  const availableGenders = useMemo(
    () => buildOptionsFromEnumAndApi(ALL_GENDER_VALUES, genderOptionsFromApi),
    [genderOptionsFromApi],
  );

  return {
    languages,
    maxAgeSelectOptions,
    minAgeRange,
    availableDevices: deviceOptionsFromApi,
    availableGenders,
  };
};
