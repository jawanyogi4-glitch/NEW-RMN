import { useMemo } from 'react';
import { ChannelCode } from 'types';
import {
  getCreativeFieldConfig,
  getImagesByAdType,
  getPlacementNames,
} from '@/modules/social-campaign-forms/helpers/unified-creative-form.helper';
import { flattenPlacementData } from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form.helper';
import { ChannelData } from '@/modules/social-campaign-forms/ad-item/helper/placement.types';
import { useCreativeSizes } from '@/modules/social-campaign-forms/helpers/use-creative-size.hook';
import { getUnifiedFieldsAndValues } from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form.helper';

interface UseCreativeFormConfigProps {
  values: any;
  adItem: any;
  campaignConfig: any;
  socialPlacements: any;
}

export const useCreativeFormConfig = ({
  values,
  adItem,
  campaignConfig,
  socialPlacements,
}: UseCreativeFormConfigProps) => {
  const isNativeAdType = values?.adType === 'NATIVE';

  // Check if all template fields exist
  const hasAllTemplateFields = useMemo(() => {
    if (!Array.isArray(values?.placementAsset)) return false;
    const allHaveTemplateFields = values.placementAsset.every(
      (asset: any) => asset.creativeStudioTemplateId || asset.templateId || asset.templateVariables,
    );
    return values.placementAsset.length > 0 && allHaveTemplateFields;
  }, [values?.placementAsset]);

  // Check if NO template fields exist
  const hasNoTemplateFields = useMemo(() => {
    if (!Array.isArray(values?.placementAsset)) return false;
    const noneHaveTemplateFields = values.placementAsset.every(
      (asset: any) => !asset.creativeStudioTemplateId && !asset.templateId && !asset.templateVariables,
    );
    return values.placementAsset.length > 0 && noneHaveTemplateFields;
  }, [values?.placementAsset]);

  const buttonGroupOptions = useMemo(() => {
    const options = [];
    if (values.adType !== 'NATIVE') {
      options.push({
        title: 'Upload',
        icon: 'ImagePlus',
        disabled: hasAllTemplateFields,
      });
    }
    options.push({
      title: 'Templates',
      icon: 'PanelsLeftBottom',
      disabled: hasNoTemplateFields,
    });
    return options;
  }, [values.adType, hasAllTemplateFields, hasNoTemplateFields]);

  // Creative size options
  const creativeSizeOptions = useCreativeSizes(
    values.adType,
    adItem?.adAccounts
      ?.map((el: any) => el?.dspCode)
      .filter((code: any): code is ChannelCode => Object.values(ChannelCode).includes(code as ChannelCode)),
  );

  // Field config
  const fieldConfig = useMemo(() => {
    return getCreativeFieldConfig(values?.adType);
  }, [values?.adType]);

  // Ad type options — when the ad item has explicit ad types, only those appear in Creative (not the full list with disabled rows).
  const adTypeOptions = useMemo(() => {
    const allAdTypes = getUnifiedFieldsAndValues(campaignConfig, 'ad_type')
      .map((item: any) => ({
        label: item.label,
        value: item.value.toUpperCase(),
      }))
      .filter((item: any) => item.value !== 'CAROUSEL');
    const selectedOnAdItem = adItem?.adTypes;
    if (Number(selectedOnAdItem?.length) > 0) {
      const allowed = new Set(
        (selectedOnAdItem as string[]).map((t: string) => String(t).toUpperCase()),
      );
      return allAdTypes.filter((item: any) => allowed.has(item.value));
    }
    return allAdTypes;
  }, [adItem, campaignConfig]);

  // Preview images
  const previewImages = useMemo(() => {
    return getImagesByAdType(values?.adType, values);
  }, [values]);

  // Selected placements
  const selectedPlacements = useMemo(() => {
    if (!adItem) return [];
    return getPlacementNames(adItem);
  }, [adItem]);

  // All placements
  const allPlacements = useMemo(() => {
    if (!socialPlacements?.channels) return [];
    return flattenPlacementData(socialPlacements.channels as ChannelData[]);
  }, [socialPlacements]);

  return {
    isNativeAdType,
    hasAllTemplateFields,
    hasNoTemplateFields,
    buttonGroupOptions,
    creativeSizeOptions,
    fieldConfig,
    adTypeOptions,
    previewImages,
    selectedPlacements,
    allPlacements,
  };
};

export const shouldShowCreativeSize = (adType: string, hasCarterDsp: boolean): boolean => {
  return adType !== 'NATIVE' || !hasCarterDsp;
};

export const shouldShowCarterTemplateUI = (isNative: boolean, hasCarter: boolean): boolean => {
  return isNative && hasCarter;
};
