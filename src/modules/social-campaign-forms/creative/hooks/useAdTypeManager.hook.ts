import { useCallback, useEffect, useRef } from 'react';
import { isUnifiedAudioAdType, isUnifiedVideoLikeAdType } from '@/modules/social-campaign-forms/helpers/constants';
import { getInitialValuesForAdType } from '@/modules/social-campaign-forms/helpers/unified-creative-form.helper';

interface UseAdTypeManagerProps {
  values: any;
  setValues: (values: any) => void;
  setFieldTouched: (field: string, touched: boolean, validate?: boolean) => void;
  /** When set (from ad item selection), keep creative `adType` within this list */
  adTypeOptions?: Array<{ value: string }>;
  isEditMode?: boolean;
  /** True when ad item has explicit ad types — then coerce creative ad type into that set */
  restrictAdTypesToAdItem?: boolean;
}

export const useAdTypeManager = ({
  values,
  setValues,
  setFieldTouched,
  adTypeOptions,
  isEditMode,
  restrictAdTypesToAdItem,
}: UseAdTypeManagerProps) => {
  const previousAdTypeRef = useRef<string | undefined>(values?.adType);

  // Handle ad type change
  const handleAdTypeChange = useCallback(
    (nextAdType: string) => {
      if (!nextAdType) return;

      setValues((prev: any) => {
        const previousAdType = prev?.adType;
        if (previousAdType === nextAdType) {
          const defaultsSame = getInitialValuesForAdType(nextAdType);
          if (
            String(nextAdType).toUpperCase() === 'NATIVE' &&
            prev?.nativeAuthoringMode === 'upload'
          ) {
            return {
              ...prev,
              adType: nextAdType,
              size: [],
              nativeAuthoringMode: defaultsSame.nativeAuthoringMode ?? 'templates',
              nativeCardsConfig:
                defaultsSame.nativeCardsConfig ?? prev.nativeCardsConfig ?? { templateId: '', cardsByKey: {} },
            };
          }
          return { ...prev, adType: nextAdType, size: [] };
        }

        // Fields to save/restore per ad type
        const formFields = [
          'headline',
          'description',
          'body',
          'callToAction',
          'clickUrl',
          'trackingUrl',
          'destinationUrl',
          'conversionEventType',
        ] as const;

        const formFieldsByAdType = { ...(prev.formFieldsByAdType ?? {}) };
        const assetUrlByAdType = { ...(prev.assetUrlByAdType ?? {}) };
        const placementAssetByAdType = { ...(prev.placementAssetByAdType ?? {}) };
        const videoCardByAdType = { ...(prev.videoCardByAdType ?? {}) };
        const audioCardByAdType = { ...(prev.audioCardByAdType ?? {}) };
        const nativeCardsByAdType = { ...(prev.nativeCardsByAdType ?? {}) };
        const nativeTemplateByAdType = { ...(prev.nativeTemplateByAdType ?? {}) };
        const placementAssetsByAdType = { ...(prev.placementAssetsByAdType ?? {}) };
        const displayEnabledPlacementIdsByAdType = { ...(prev.displayEnabledPlacementIdsByAdType ?? {}) };
        const sizeByAdType = { ...(prev.sizeByAdType ?? {}) };
        const impressionTrackingUrlsByAdType = { ...(prev.impressionTrackingUrlsByAdType ?? {}) };
        const productCardByAdType = { ...(prev.productCardByAdType ?? {}) };
        const favoriteNameByAdType = { ...(prev.favoriteNameByAdType ?? {}) };

        // Save current state
        if (previousAdType) {
          formFieldsByAdType[previousAdType] = formFields.reduce(
            (acc, field) => ({ ...acc, [field]: prev[field] ?? '' }),
            {} as Record<(typeof formFields)[number], string>,
          );
          if (prev.assetUrl !== undefined)
            assetUrlByAdType[previousAdType] = Array.isArray(prev.assetUrl) ? [...prev.assetUrl] : prev.assetUrl;
          if (Array.isArray(prev.placementAsset) && prev.placementAsset.length > 0)
            placementAssetByAdType[previousAdType] = prev.placementAsset.map((asset: any) => ({ ...asset }));
          if (prev.videoCard !== undefined) videoCardByAdType[previousAdType] = prev.videoCard;
          if (prev.audioCard !== undefined) audioCardByAdType[previousAdType] = prev.audioCard;
          if (Array.isArray(prev.nativeCards)) nativeCardsByAdType[previousAdType] = prev.nativeCards;
          if (prev.nativeOffsiteTemplate !== undefined) nativeTemplateByAdType[previousAdType] = prev.nativeOffsiteTemplate;
          if (Array.isArray(prev.placementAssets)) placementAssetsByAdType[previousAdType] = prev.placementAssets;
          if (Array.isArray(prev.displayEnabledPlacementIds))
            displayEnabledPlacementIdsByAdType[previousAdType] = prev.displayEnabledPlacementIds;
          if (Array.isArray(prev.size)) sizeByAdType[previousAdType] = [...prev.size];
          if (Array.isArray(prev.impressionTrackingUrls))
            impressionTrackingUrlsByAdType[previousAdType] = [...prev.impressionTrackingUrls];
          if (prev.productCard !== undefined) productCardByAdType[previousAdType] = prev.productCard;
          favoriteNameByAdType[previousAdType] = prev.favoriteName ?? null;
        }

        // Restore per–ad-type snapshot if we have one; otherwise start empty with defaults.
        const defaults = getInitialValuesForAdType(nextAdType);
        const cached = formFieldsByAdType[nextAdType];
        const restoredFields = cached
          ? formFields.reduce(
              (acc, field) => ({ ...acc, [field]: cached[field] ?? '' }),
              {} as Record<(typeof formFields)[number], string>,
            )
          : formFields.reduce(
              (acc, field) => ({ ...acc, [field]: defaults[field] ?? '' }),
              {} as Record<(typeof formFields)[number], string>,
            );

        const nextAssetUrl = assetUrlByAdType[nextAdType];
        const nextPlacementAsset = placementAssetByAdType[nextAdType];

        const nextUpper = String(nextAdType).toUpperCase();
        const prevUpper = String(previousAdType ?? '').toUpperCase();
        /** `setValues` overwrote native cards-mode defaults before — those keys were never restored from `defaults`. */
        const enteringNative = nextUpper === 'NATIVE' && prevUpper !== nextUpper;

        const nextValues = {
          ...prev,
          adType: nextAdType,
          formFieldsByAdType,
          assetUrlByAdType,
          placementAssetByAdType,
          videoCardByAdType,
          audioCardByAdType,
          nativeCardsByAdType,
          nativeTemplateByAdType,
          placementAssetsByAdType,
          displayEnabledPlacementIdsByAdType,
          sizeByAdType,
          impressionTrackingUrlsByAdType,
          productCardByAdType,
          favoriteNameByAdType,
          ...restoredFields,
          size: sizeByAdType[nextAdType] ?? [],
          impressionTrackingUrls: impressionTrackingUrlsByAdType[nextAdType] ?? defaults.impressionTrackingUrls ?? [],
          videoCard: isUnifiedVideoLikeAdType(nextAdType)
            ? (videoCardByAdType[nextAdType] ?? defaults.videoCard)
            : undefined,
          audioCard: isUnifiedAudioAdType(nextAdType)
            ? (audioCardByAdType[nextAdType] ?? defaults.audioCard)
            : undefined,
          nativeCards: nativeCardsByAdType[nextAdType] ?? defaults.nativeCards ?? [],
          nativeOffsiteTemplate: nativeTemplateByAdType[nextAdType] ?? defaults.nativeOffsiteTemplate,
          placementAssets: placementAssetsByAdType[nextAdType] ?? defaults.placementAssets ?? [],
          displayEnabledPlacementIds: displayEnabledPlacementIdsByAdType[nextAdType] ?? [],
          productCard: productCardByAdType[nextAdType] ?? defaults.productCard,
          favoriteName: nextAdType in favoriteNameByAdType ? favoriteNameByAdType[nextAdType] : (defaults.favoriteName ?? null),
          assetUrl: Array.isArray(nextAssetUrl) ? [...nextAssetUrl] : nextAssetUrl ?? defaults.assetUrl ?? '',
          placementAsset: Array.isArray(nextPlacementAsset) ? nextPlacementAsset.map((asset: any) => ({ ...asset })) : [],
          ...(enteringNative
            ? {
                nativeAuthoringMode: defaults.nativeAuthoringMode ?? 'templates',
                nativeCardsConfig: defaults.nativeCardsConfig ?? { templateId: '', cardsByKey: {} },
              }
            : {}),
        };

        return nextValues;
      });
    },
    [setValues],
  );

  // When ad item restricts ad types, keep creative ad type on an allowed option
  useEffect(() => {
    if (isEditMode || !restrictAdTypesToAdItem || !adTypeOptions?.length) return;
    const allowed = new Set(adTypeOptions.map(o => o.value));
    const current = values?.adType as string | undefined;
    if (!current || !allowed.has(current)) {
      handleAdTypeChange(adTypeOptions[0].value);
    }
  }, [
    adTypeOptions,
    values?.adType,
    handleAdTypeChange,
    isEditMode,
    restrictAdTypesToAdItem,
  ]);

  // Clear touched state for form fields when adType changes
  useEffect(() => {
    if (previousAdTypeRef.current !== values?.adType && values?.adType) {
      const fieldsToUntouch = [
        'headline',
        'description',
        'body',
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
