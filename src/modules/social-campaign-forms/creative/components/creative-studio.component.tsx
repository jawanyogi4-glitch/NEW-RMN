import { useFormikContext } from 'formik';
import { useMemo, useState, memo } from 'react';
import { TriangleAlert } from 'lucide-react';

import { ChannelCode } from 'types';
import { useAspectRatioManager } from '../hooks/useAspectRatioManager';
import { PLACEMENTS } from '../../ad-item/helper/placement-helper';
import { flattenPlacementData } from '../../ad-item/helper/social-ad-item-form.helper';
import { useAdItemDetails } from '../../contexts/ad-item-details.provider';

import {
  PlacementAssetItem,
  FormValues,
  MissingPlacementGroup,
  StudioPreviewItem,
  ChannelWithLogo,
  PlacementWithMetadata,
  CreativeStudioProps,
} from '../types/creative-studio.d';

import { CreativeStudioProvider } from '../context/creative-studio.context';
import { PlacementObject } from '../types';
import styles from '../styles/creative-studio.module.scss';
import UploadMediaPanel from './studio-upload-media-panel.component';
import StudioTemplatePanel from './studio-template.component';
import CarterBidderTemplatePanel from './carter-template-panel.component';

const CreativeStudio = memo(
  ({
    currentTab: propCurrentTab,
    socialPlacements,
    selectedPlacementsDetailed = [],
    onUpdateSelectedPlacement,
    onUpdateBatchPlacements,
    formValues,
    onSubmitAfterUpload,
    setHasFieldEdited,
  }: CreativeStudioProps) => {
    const { values: formikValues, setFieldValue } = useFormikContext<FormValues>();
    const { adItem } = useAdItemDetails();

    const values = formValues ?? formikValues;
    const currentTab = propCurrentTab;

    const [studioPreviews, setStudioPreviews] = useState<StudioPreviewItem[]>([]);
    const [selectedStudioPlacementId, setSelectedStudioPlacementId] = useState<number | null>(null);
    const [missingPlacementGroupsTemplates, setMissingPlacementGroupsTemplates] = useState<MissingPlacementGroup[]>([]);

    const shouldUseCarterTemplates = useMemo(() => {
      const isNative = values?.adType === 'NATIVE';
      const hasCarter = adItem?.adAccounts?.some(acc => acc?.dspCode === ChannelCode.CarterDsp);
      return isNative && hasCarter && currentTab === 'Templates';
    }, [values?.adType, adItem?.adAccounts, currentTab]);

    const selectedPlacementObjects = useMemo<PlacementObject[]>(() => {
      const selectedIds = new Set(
        selectedPlacementsDetailed.map(sp => String(sp.placementId ?? (sp as any).placement_id)),
      );

      return PLACEMENTS.filter(p => 'placement_id' in p && selectedIds.has(String(p.placement_id)));
    }, [selectedPlacementsDetailed]);

    const { availableAspectRatios } = useAspectRatioManager({
      unifiedCreativeSizes: [],
      selectedCreativeSizes: (values?.size as string[]) ?? [],
      adType: values?.adType,
      selectedPlacements: selectedPlacementObjects,
    });

    const allPlacements = useMemo(
      () => flattenPlacementData(socialPlacements?.channels ?? []),
      [socialPlacements?.channels],
    );

    const channelLogoMap = useMemo(() => {
      const map = new Map<string, string | undefined>();
      for (const ch of (socialPlacements?.channels as ChannelWithLogo[]) ?? []) {
        const name = ch.channelName ?? ch.name;
        const logo = ch.logoUrl ?? ch.channelLogo ?? ch.iconUrl ?? ch.logo;
        if (name) map.set(name, logo);
      }
      return map;
    }, [socialPlacements?.channels]);

    const aspectRatiosInSelectedPlacements = useMemo<string[]>(() => {
      const selectedIds = new Set(
        selectedPlacementsDetailed.map(sp => String(sp.placementId ?? (sp as any).placement_id)),
      );

      return Array.from(
        new Set(
          allPlacements
            .filter((p): p is PlacementWithMetadata => selectedIds.has(String(p.placementId)))
            .map(p => p.metadata?.aspect_ratio ?? p.aspectRatio)
            .filter((ar): ar is string => Boolean(ar)),
        ),
      );
    }, [allPlacements, selectedPlacementsDetailed]);

    const remainingAspectRatios = useMemo<string[]>(() => {
      if (!values?.assetUrl || selectedPlacementsDetailed.length === 0) return [];

      const availableFromSizes = availableAspectRatios ?? [];
      const availableFromPlacements = aspectRatiosInSelectedPlacements;

      const allAvailable = Array.from(new Set([...availableFromSizes, ...availableFromPlacements]));

      const placementsWithImages = new Set(
        (values.placementAsset ?? [])
          .map((a: PlacementAssetItem) => (a.placement_id && a.asset_url ? String(a.placement_id) : null))
          .filter(Boolean),
      );

      const selectedIds = new Set(
        selectedPlacementsDetailed.map(sp => String(sp.placementId ?? (sp as any).placement_id)),
      );

      const missingPlacements = allPlacements.filter((p): p is PlacementWithMetadata => {
        const id = String(p.placementId);
        const ar = p.metadata?.aspect_ratio ?? p.aspectRatio;
        return selectedIds.has(id) && !placementsWithImages.has(id) && !!ar && allAvailable.includes(ar);
      });

      const missingRatios = Array.from(
        new Set(
          missingPlacements
            .map(p => p.metadata?.aspect_ratio ?? p.aspectRatio)
            .filter((ar): ar is string => Boolean(ar)),
        ),
      );

      if (studioPreviews.length > 0) {
        const templateRatios = Array.from(
          new Set(studioPreviews.map(p => p.aspectRatio).filter((ar): ar is string => Boolean(ar))),
        );
        return missingRatios.filter(r => !templateRatios.includes(r));
      }

      return missingRatios.filter(r => !availableFromSizes.includes(r));
    }, [
      availableAspectRatios,
      aspectRatiosInSelectedPlacements,
      values?.assetUrl,
      values?.placementAsset,
      selectedPlacementsDetailed,
      studioPreviews,
      allPlacements,
    ]);

    // ────────────────────────────────────────────────
    //  Context value
    // ────────────────────────────────────────────────
    const contextValue = useMemo(
      () => ({
        data: {
          values,
          setFieldValue,
          assetUrl: Array.isArray(values?.assetUrl) ? values.assetUrl[0] : values?.assetUrl,
          socialPlacements,
          selectedPlacementsDetailed,
          adType: values?.adType,
          remainingAspectRatios,
          aspectRatiosInSelectedPlacements,
          allPlacements,
          channelLogoMap,
          missingPlacementGroupsTemplates,
          studioPreviews,
          selectedStudioPlacementId,
          setHasFieldEdited,
        },
        actions: {
          setAssetUrl: (url: string) => setFieldValue('assetUrl', url),
          setStudioPreviews,
          setSelectedStudioPlacementId,
          setMissingPlacementGroupsTemplates,
          onUpdateSelectedPlacement,
          onUpdateBatchPlacements,
        },
      }),
      [
        values,
        socialPlacements,
        selectedPlacementsDetailed,
        remainingAspectRatios,
        aspectRatiosInSelectedPlacements,
        channelLogoMap,
        missingPlacementGroupsTemplates,
        studioPreviews,
        selectedStudioPlacementId,
        setHasFieldEdited,
        setFieldValue,
        onUpdateSelectedPlacement,
        onUpdateBatchPlacements,
      ],
    );

    return (
      <div className={styles.container}>
        <CreativeStudioProvider value={contextValue}>
          <div className={styles.warningMessage}>
            <TriangleAlert size={16} color="#FFAA00" />
            Switching between upload and template will reset your progress under creative upload.
          </div>
          {currentTab === 'Upload' && values.adType !== 'NATIVE' && <UploadMediaPanel />}

          {currentTab !== 'Upload' &&
            (shouldUseCarterTemplates ? (
              <CarterBidderTemplatePanel onSubmitAfterUpload={onSubmitAfterUpload} />
            ) : (
              <StudioTemplatePanel onSubmitAfterUpload={onSubmitAfterUpload} />
            ))}
        </CreativeStudioProvider>
      </div>
    );
  },
);

export default CreativeStudio;
