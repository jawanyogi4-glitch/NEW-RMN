import { useCallback, useEffect, useRef } from 'react';
import { getInitialValuesForAdType } from '@/modules/social-campaign-forms/helpers/unified-creative-form.helper';

interface UseAdTypeManagerProps {
  values: any;
  setValues: (values: any) => void;
  setFieldTouched: (field: string, touched: boolean, validate?: boolean) => void;
}

export const useAdTypeManager = ({ values, setValues, setFieldTouched }: UseAdTypeManagerProps) => {
  const previousAdTypeRef = useRef<string | undefined>(values?.adType);

  // Handle ad type change
  const handleAdTypeChange = useCallback(
    (nextAdType: string) => {
      if (!nextAdType) return;

      setValues((prev: any) => {
        const previousAdType = prev?.adType;
        if (previousAdType === nextAdType) {
          return { ...prev, adType: nextAdType, size: [] };
        }

        // Fields to save/restore per ad type
        const formFields = [
          'headline',
          'description',
          'callToAction',
          'clickUrl',
          'trackingUrl',
          'destinationUrl',
          'conversionEventType',
        ] as const;

        const formFieldsByAdType = { ...(prev.formFieldsByAdType ?? {}) };
        const assetUrlByAdType = { ...(prev.assetUrlByAdType ?? {}) };
        const placementAssetByAdType = { ...(prev.placementAssetByAdType ?? {}) };

        // Save current state
        if (previousAdType) {
          formFieldsByAdType[previousAdType] = formFields.reduce(
            (acc, field) => ({ ...acc, [field]: prev[field] ?? '' }),
            {} as any,
          );
          if (prev.assetUrl !== undefined)
            assetUrlByAdType[previousAdType] = Array.isArray(prev.assetUrl) ? [...prev.assetUrl] : prev.assetUrl;
          if (Array.isArray(prev.placementAsset) && prev.placementAsset.length > 0) {
            placementAssetByAdType[previousAdType] = prev.placementAsset.map((asset: any) => ({ ...asset }));
          }
        }

        // Restore or get defaults
        const defaults = getInitialValuesForAdType(nextAdType);
        const restoredFields =
          formFieldsByAdType[nextAdType] ||
          formFields.reduce((acc, field) => ({ ...acc, [field]: defaults[field] ?? '' }), {} as any);

        const nextAssetUrl = assetUrlByAdType[nextAdType];
        const nextPlacementAsset = placementAssetByAdType[nextAdType];

        return {
          ...prev,
          adType: nextAdType,
          size: [],
          formFieldsByAdType,
          assetUrlByAdType,
          placementAssetByAdType,
          ...restoredFields,
          assetUrl: Array.isArray(nextAssetUrl) ? [...nextAssetUrl] : nextAssetUrl ?? '',
          placementAsset: Array.isArray(nextPlacementAsset) ? nextPlacementAsset.map((asset: any) => ({ ...asset })) : [],
        };
      });
    },
    [setValues],
  );

  // Clear touched state for form fields when adType changes
  useEffect(() => {
    if (previousAdTypeRef.current !== values?.adType && values?.adType) {
      const fieldsToUntouch = [
        'headline',
        'description',
        'callToAction',
        'clickUrl',
        'trackingUrl',
        'destinationUrl',
        'conversionEventType',
      ];
      fieldsToUntouch.forEach(field => {
        setFieldTouched(field, false, false);
      });
      previousAdTypeRef.current = values?.adType;
    }
  }, [values?.adType, setFieldTouched]);

  return {
    handleAdTypeChange,
  };
};
