import { carterColors, Typography } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import React, { useEffect, useRef, useState } from 'react';
import { FileCode2, Link } from 'lucide-react';
import { ButtonGroup } from 'carter-dsl';
import { EnumDisplayAssetType } from 'types';
import { ImageIcon, UploadIcon } from '@/lib/icons';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
import {
  type UnifiedCreativeFormInput,
  type UnifiedPlacementAssetFormRow,
} from '@/modules/social-campaign-forms/helpers/creative-form-type';
import { AlertTriangleIcon as TriangleAlert } from '@/lib/icons';
import { useUnifiedPlacementSelectionActions } from '@/modules/social-campaign-forms/creative/hooks/use-unified-placement-selection-actions.hook';
import { useUnifiedDisplayUpload } from '@/modules/social-campaign-forms/creative/hooks/use-unified-display-upload.hook';
import { useUnifiedHtml5Display } from '@/modules/social-campaign-forms/creative/hooks/use-unified-html5-display.hook';
import { useUnifiedThirdPartyDisplay } from '@/modules/social-campaign-forms/creative/hooks/use-unified-third-party-display.hook';
import type { UnifiedDisplayChannelGroup } from '../../../helpers/unified-display-ad.helper';
import UnifiedCreativePlacementSelection from '../common/unified-creative-placement-selection/unified-creative-placement-selection.component';
import UnifiedCreativePreview from '../common/unified-creative-preview/unified-creative-preview.component';
import CopiedFromWarning from '../common/copied-from-warning/copied-from-warning.component';
import { HTML5_THIRD_PARTY_SUPPORTED_CHANNEL_CODES } from '../../../helpers/unified-all-ad.helper';
import styles from './unified-display-form.module.scss';

const DISPLAY_TABS = [
  { label: 'Upload Asset', value: 'upload-asset' },
  { label: 'HTML5', value: 'html5' },
  { label: '3rd Party Asset URL', value: 'third-party' },
] as const;

type DisplayTabValue = (typeof DISPLAY_TABS)[number]['value'];

type UnifiedDisplayFormProps = {
  channelGroups: UnifiedDisplayChannelGroup[];
};

const UnifiedDisplayForm = ({ channelGroups }: UnifiedDisplayFormProps) => {
  const { errors, values, setFieldValue, validateForm } = useFormikContext<UnifiedCreativeFormInput>();
  const [activeTab, setActiveTab] = useState<DisplayTabValue>('upload-asset');
  const tabStashRef = useRef<
    Partial<Record<DisplayTabValue, { size: string[]; placementAssets: UnifiedPlacementAssetFormRow[] }>>
  >({});

  // Sync tabStashRef from Formik: re-seeds on mount/ad-type-remount AND resets when cleared externally.
  useEffect(() => {
    const persisted = (values as any).displayTabStash;
    if (persisted && typeof persisted === 'object') {
      tabStashRef.current = persisted;
    } else {
      tabStashRef.current = {};
    }
  }, [(values as any).displayTabStash]);

  useEffect(() => {
    const assets = Array.isArray(values.placementAssets) ? values.placementAssets : [];
    const first = assets.find(a => a?.assetUrl?.trim());
    if (!first?.assetType) return;
    let detectedTab: DisplayTabValue = 'upload-asset';
    if (first.assetType === EnumDisplayAssetType.HtmlZip || first.assetType === EnumDisplayAssetType.HtmlCode) {
      detectedTab = 'html5';
    } else if (first.assetType === EnumDisplayAssetType.ThirdPartyTag) {
      detectedTab = 'third-party';
    }
    setActiveTab(detectedTab);
    setFieldValue('displayCreativeMode', detectedTab);
  }, [values.placementAssets]);
  const { onChannelToggle, onPlacementCheck } = useUnifiedPlacementSelectionActions(channelGroups);

  const uploadAsset = useUnifiedDisplayUpload(channelGroups);
  const html5 = useUnifiedHtml5Display(channelGroups, onPlacementCheck, onChannelToggle);
  const thirdParty = useUnifiedThirdPartyDisplay(channelGroups, onPlacementCheck, onChannelToggle);

  const handleTabChange = (tab: DisplayTabValue) => {
    if (tab === activeTab) return;
    tabStashRef.current[activeTab] = {
      size: (values.size ?? []) as string[],
      placementAssets: (values.placementAssets ?? []) as UnifiedPlacementAssetFormRow[],
    };
    const stash = tabStashRef.current[tab];
    const newSize = stash?.size ?? [];
    const newPlacementAssets = stash?.placementAssets ?? [];
    setActiveTab(tab);
    setFieldValue('size', newSize);
    setFieldValue('placementAssets', newPlacementAssets);
    setFieldValue('displayCreativeMode', tab);
    setFieldValue('displayTabStash', { ...tabStashRef.current });
    uploadAsset.setPreviewSelectionUrl('');
    void validateForm({ ...values, size: newSize, placementAssets: newPlacementAssets, displayCreativeMode: tab });
  };

  return (
    <FormCardLayout
      headerProps={{
        icon: <ImageIcon />,
        title: 'Creative Upload',
        subTitle: 'Upload all the relevant images as per the placements selected, in High Definition',
      }}
    >
      <div className={styles.container}>
        <CopiedFromWarning />
        <ButtonGroup
          value={DISPLAY_TABS.find(t => t.value === activeTab)?.label}
          buttons={DISPLAY_TABS.map(t => ({ label: t.label }))}
          onChange={(label: string) => {
            const tab = DISPLAY_TABS.find(t => t.label === label);
            if (tab) handleTabChange(tab.value);
          }}
        />

        {activeTab === 'upload-asset' && uploadAsset.renderSection()}
        {activeTab === 'html5' && html5.renderSection()}
        {activeTab === 'third-party' && thirdParty.renderSection()}

        <div className={styles.placement_container}>
          <div className={styles.placement_section}>
            <UnifiedCreativePlacementSelection
              channelGroups={channelGroups}
              placementAssets={values.placementAssets ?? []}
              onChannelToggle={
                activeTab === 'html5'
                  ? html5.onHtml5ChannelToggle
                  : activeTab === 'third-party'
                  ? thirdParty.onThirdPartyChannelToggle
                  : onChannelToggle
              }
              onPlacementCheck={
                activeTab === 'html5'
                  ? html5.onHtml5PlacementCheck
                  : activeTab === 'third-party'
                  ? thirdParty.onThirdPartyPlacementCheck
                  : onPlacementCheck
              }
              {...(activeTab === 'html5'
                ? {
                    onNotesClick: html5.openHtml5ZipDialogForPlacement,
                    placementActionIcon: <UploadIcon size={16} color={carterColors['grey-900']} />,
                    placementLinkedIcon: <FileCode2 size={18} color={carterColors['brand-500']} />,
                    getPlacementActionEnabled: (asset: UnifiedPlacementAssetFormRow | undefined) =>
                      asset?.isPlacementChecked === true && !asset?.assetUrl?.trim(),
                    unsupportedChannelCodes: new Set(
                      channelGroups
                        .map(g => g.channelCode)
                        .filter(code => !HTML5_THIRD_PARTY_SUPPORTED_CHANNEL_CODES.has(code)),
                    ),
                    unsupportedLabel: 'No HTML5',
                  }
                : activeTab === 'third-party'
                ? {
                    onNotesClick: thirdParty.openPlacementDialog,
                    placementActionIcon: <UploadIcon size={16} color={carterColors['grey-900']} />,
                    placementLinkedIcon: <Link size={18} color={carterColors['brand-500']} />,
                    getPlacementActionEnabled: (asset: UnifiedPlacementAssetFormRow | undefined) =>
                      asset?.isPlacementChecked === true && !asset?.assetUrl?.trim(),
                    unsupportedChannelCodes: new Set(
                      channelGroups
                        .map(g => g.channelCode)
                        .filter(code => !HTML5_THIRD_PARTY_SUPPORTED_CHANNEL_CODES.has(code)),
                    ),
                    unsupportedLabel: 'No 3p Url',
                  }
                : {
                    notesActionEnabled: uploadAsset.previewFileList.length > 0,
                    onNotesClick: uploadAsset.openAssetDialogForPlacement,
                    onPlacementAssetImageClick: uploadAsset.setPreviewSelectionUrl,
                  })}
            />
          </div>
          <div className={styles.preview_wrapper}>
            <UnifiedCreativePreview url={uploadAsset.previewSelectionUrl} type="image" />
          </div>
        </div>

        {!!errors.placementAssets && (
          <div className={styles.error_container}>
            <TriangleAlert size={16} color={carterColors['red-500']} />
            <Typography color={carterColors['red-500']}>{errors.placementAssets}</Typography>
          </div>
        )}
      </div>

      {/* to show  upload dialogs */}
      {uploadAsset.renderDialog()}
      {html5.renderDialog()}
      {thirdParty.renderDialog()}
    </FormCardLayout>
  );
};

export default UnifiedDisplayForm;
