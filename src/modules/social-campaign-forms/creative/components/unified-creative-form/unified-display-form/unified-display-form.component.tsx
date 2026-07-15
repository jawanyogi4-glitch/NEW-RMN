import {
  Badge,
  Button,
  ButtonGroup,
  CarterInput,
  CarterMultiSelect,
  CarterDrawer,
  carterColors,
  Typography,
} from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import React, { useRef, useState } from 'react';
import { EnumDisplayAssetType } from 'types';
import { FileCode2, Info, Link, Repeat } from 'lucide-react';
import Field from '@/components/field/field.component';
import { useUnifiedPlacementSelectionActions } from '@/modules/social-campaign-forms/creative/hooks/use-unified-placement-selection-actions.hook';
import { CloseIcon, ImageIcon, UploadIcon } from '@/lib/icons';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
import FilePickerDropzone, {
  type FilePickerDropzoneHandle,
} from '@/components/file-picker-drop-zone/file-picker-drop-zone.component';
import FileListPreview from '@/components/file-list-preview/file-list-preview.component';
import { useUnifiedDisplayUpload } from '@/modules/social-campaign-forms/creative/hooks/use-unified-display-upload.hook';
import { useUnifiedHtml5Display } from '@/modules/social-campaign-forms/creative/hooks/use-unified-html5-display.hook';
import { useUnifiedThirdPartyDisplay } from '@/modules/social-campaign-forms/creative/hooks/use-unified-third-party-display.hook';
import {
  type UnifiedCreativeFormInput,
  type UnifiedPlacementAssetFormRow,
} from '@/modules/social-campaign-forms/helpers/creative-form-type';
import { AlertTriangleIcon as TriangleAlert } from '@/lib/icons';
import { Dialog } from '@/lib/material-ui';
import WarningBar from '@/components/warning-bar/warning-bar.component';
import type {
  UnifiedDisplayChannelGroup,
  UnifiedDisplayPlacementEntry,
  UnifiedPlacementWithChannelGroup,
} from '../../../helpers/unified-display-ad.helper';
import UnifiedCreativePlacementSelection from '../common/unified-creative-placement-selection/unified-creative-placement-selection.component';
import { placementNameFieldsForApi } from '../common/unified-creative-placement-selection/unified-creative-placement-selection.helper';
import CreativeAssetSelectionDialog from '../common/creative-asset-selection-dialog/creative-asset-selection-dialog.component';
import UnifiedCreativePreview from '../common/unified-creative-preview/unified-creative-preview.component';
import BestPracticesAccordion from '../common/best-practices-accordion/best-practices-accordion.component';
import {
  HTML5_CODE_PLACEHOLDER,
  UNIFIED_DISPLAY_BEST_PRACTICES,
  UNIFIED_DISPLAY_HTML_BEST_PRACTICES,
} from '../../../helpers/unified-all-ad.helper';
import CopiedFromWarning from '../common/copied-from-warning/copied-from-warning.component';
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
  const [activeTab, setActiveTab] = useState<DisplayTabValue>('upload-asset');
  const { errors, values, setFieldValue, validateForm } = useFormikContext<UnifiedCreativeFormInput>();
  const { onChannelToggle, onPlacementCheck } = useUnifiedPlacementSelectionActions(channelGroups);

  const { handleFileSelect, previewSelectionUrl, setPreviewSelectionUrl, previewFileList, removeUploadedAssetByUrl } =
    useUnifiedDisplayUpload(channelGroups);

  const html5 = useUnifiedHtml5Display(channelGroups, onPlacementCheck, onChannelToggle);
  const thirdParty = useUnifiedThirdPartyDisplay(channelGroups, onPlacementCheck, onChannelToggle);

  const [assetDialogOpen, setAssetDialogOpen] = useState(false);
  const filePickerRef = useRef<FilePickerDropzoneHandle>(null);
  const assetDialogContextRef = useRef<UnifiedPlacementWithChannelGroup>(null);

  const handleTabChange = (tab: DisplayTabValue) => {
    setActiveTab(tab);
    setFieldValue('size', []);
    setFieldValue('placementAssets', []);
    html5.resetHtml5();
    thirdParty.resetThirdParty();
    setPreviewSelectionUrl('');
    // Run validation immediately with the cleared values so isValid reflects the
    // empty state before Formik's async validation cycle settles.
    void validateForm({ ...values, size: [], placementAssets: [] });
  };

  const openAssetDialogForPlacement = (placement: UnifiedDisplayPlacementEntry) => {
    const group =
      channelGroups.find(g => g.placements.some(p => String(p.placementId) === String(placement.placementId))) ?? null;
    const placementId = String(placement.placementId);
    let linkedAssetUrl: string | undefined;
    if (Array.isArray(values.placementAssets)) {
      const row = values.placementAssets.find(a => String(a.placementId) === placementId);
      const u = typeof row?.assetUrl === 'string' ? row.assetUrl.trim() : '';
      if (u) linkedAssetUrl = u;
    }
    assetDialogContextRef.current = { channelGroup: group, placement, linkedAssetUrl };
    setAssetDialogOpen(true);
  };

  const closeAssetDialog = () => {
    setAssetDialogOpen(false);
    assetDialogContextRef.current = null;
  };

  const onNotesClick = (placement: UnifiedDisplayPlacementEntry) => {
    openAssetDialogForPlacement(placement);
  };

  const onApplyAssetSelection = (selectedUrl: string) => {
    const url = selectedUrl.trim();
    if (!url) return;

    const placement = assetDialogContextRef.current?.placement;
    if (!placement) return;

    const current: UnifiedPlacementAssetFormRow[] = Array.isArray(values?.placementAssets)
      ? [...values.placementAssets]
      : [];

    const placementId = String(placement.placementId);
    const idx = current.findIndex(a => String(a.placementId) === placementId);

    if (idx >= 0) {
      current[idx] = {
        ...current[idx],
        placementId,
        assetUrl: url,
        assetType: EnumDisplayAssetType.NormalAsset,
        isPlacementChecked: true,
        ...placementNameFieldsForApi(placement),
      };
    } else {
      const aspectRatio = placement.aspectRatios?.[0] ?? placement.aspectRatio;
      current.push({
        placementId,
        assetUrl: url,
        assetType: EnumDisplayAssetType.NormalAsset,
        isPlacementChecked: true,
        ...placementNameFieldsForApi(placement),
        ...(aspectRatio ? { aspectRatio } : {}),
      });
    }

    setFieldValue('placementAssets', current);
    closeAssetDialog();
  };

  const availableAssetUrls = previewFileList.map(f => f.assetUrl);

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
        <div className={styles.option_container}>
          <ButtonGroup
            variant="segmented"
            initialActive={DISPLAY_TABS[0].label}
            buttons={DISPLAY_TABS.map(t => ({ label: t.label }))}
            onClick={(label: string) => {
              const tab = DISPLAY_TABS.find(t => t.label === label);
              if (tab) handleTabChange(tab.value);
            }}
          />
        </div>
        {activeTab === 'upload-asset' && (
          <div className={styles.input_container}>
            <div className={styles.input_picker_wrapper}>
              <FilePickerDropzone
                ref={filePickerRef}
                className={styles.dropzone_fill_height}
                uploadOnSelect
                handleFileSelect={handleFileSelect}
                secondaryTitle="Supports .JPEG or .PNG formats"
                acceptTypes={'image/*'}
                multiple
              />
              <div className={styles.file_list_row}>
                <FileListPreview
                  fileList={previewFileList}
                  onCancelClick={item => removeUploadedAssetByUrl(item.assetUrl)}
                  onItemClick={item => setPreviewSelectionUrl(item.assetUrl)}
                />
              </div>
            </div>
            <BestPracticesAccordion items={UNIFIED_DISPLAY_BEST_PRACTICES} />
          </div>
        )}
        {activeTab === 'html5' && (
          <div className={styles.html5_section}>
            <WarningBar
              variant="info"
              compact
              containerClass={styles.info_banner}
              leadingIcon={<Info size={20} color={carterColors['brand-500']} />}
              label="Some channels do not support third-party tags. Affected placements are flagged below. Tags must be served over HTTPS."
            />
            <div className={styles.html5_container}>
              <div className={styles.html5_upload_panel}>
                {html5.html5InputMode === 'upload' ? (
                  <div
                    className={styles.html5_dropzone_area}
                    style={
                      html5.html5ZipStatus === 'success'
                        ? { borderColor: '#22c55e', background: '#f0fdf4' }
                        : html5.html5ZipStatus === 'error'
                        ? { borderColor: '#ef4444', background: '#fef2f2' }
                        : {}
                    }
                  >
                    {html5.html5ZipStatus === 'success' || html5.html5ZipStatus === 'error' ? (
                      <div className={styles.zip_status_container}>
                        <div className={styles.zip_status_row}>
                          <FileCode2
                            size={40}
                            color={
                              html5.html5ZipStatus === 'success' ? carterColors['green-700'] : carterColors['red-700']
                            }
                          />

                          <div className={styles.zip_status_info}>
                            <Typography variant="body-medium" color={carterColors['text-1000']}>
                              {html5.html5ZipFileMeta?.name}
                            </Typography>
                            <Typography variant="caption-regular" color={carterColors['text-500']}>
                              {html5.html5ZipFileMeta ? `${(html5.html5ZipFileMeta.size / 1024).toFixed(1)} KB` : ''} |{' '}
                              {html5.html5ZipStatus === 'success' ? 'Validated' : html5.html5ZipError}
                            </Typography>
                          </div>
                        </div>
                        <Button
                          icon={<Repeat />}
                          iconPosition="left"
                          className={styles.replace_zip_btn}
                          label="Replace ZIP"
                          size="small"
                          variant="secondary"
                          onClick={html5.replaceZip}
                        />
                      </div>
                    ) : (
                      <FilePickerDropzone
                        className={styles.html5_dropzone_fill}
                        handleFileSelect={files => {
                          void html5.handleHtml5MainZipSelect(files);
                        }}
                        secondaryTitle={html5.html5Uploading ? 'Uploading…' : 'Supports .zip only | Max 2 MB'}
                        acceptTypes=".zip,application/zip"
                      />
                    )}
                  </div>
                ) : (
                  <>
                    <textarea
                      className={styles.html5_paste_area}
                      placeholder={HTML5_CODE_PLACEHOLDER}
                      value={html5.html5PasteCode}
                      onChange={e => html5.onHtml5PasteCodeChange(e.target.value)}
                    />
                    <WarningBar
                      variant="info"
                      compact
                      leadingIcon={<Info size={20} color={carterColors['brand-500']} />}
                      label='Paste or write your HTML5 ad code. Must include var clickTag = "" for click tracking.'
                    />
                  </>
                )}
                <div className={styles.html5_upload_actions}>
                  <Button
                    label="Upload ZIP"
                    variant={html5.html5InputMode === 'upload' ? 'primary' : 'secondary'}
                    onClick={() => html5.switchHtml5Mode('upload')}
                  />
                  <Button
                    label="Paste Code"
                    variant={html5.html5InputMode === 'paste' ? 'primary' : 'secondary'}
                    onClick={() => html5.switchHtml5Mode('paste')}
                  />
                </div>
              </div>
              <BestPracticesAccordion items={UNIFIED_DISPLAY_HTML_BEST_PRACTICES} />
            </div>
            <div className={styles.size_url_field_container}>
              <Field label="Ad Size" fullWidth>
                <CarterMultiSelect
                  key={html5.html5SizeSelectKey}
                  freeSolo
                  placeholder="Select or type a size (e.g. 300x250)"
                  isOptionEqualToValue={(opt: string, val: string) => opt === val}
                  value={(values.size ?? []) as string[]}
                  options={[...html5.placementSizes, ...html5.extraSizes]}
                  onChange={(_e: React.SyntheticEvent, selected: string[], reason: string) =>
                    html5.onHtml5SizeChange(selected, reason)
                  }
                  renderItem={(item: string) => <Typography>{item}</Typography>}
                  chipProps={{ containerProps: { className: styles.chips_wrapper } }}
                />
                <Typography variant="body-regular" color={carterColors['text-500']}>
                  Select all sizes your creative supports.
                </Typography>
              </Field>
              <Field label="ClickTag URL" fullWidth>
                <CarterInput
                  placeholder="https://example.landing.com"
                  value={values.impressionTrackingUrls?.[0] ?? ''}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setFieldValue('impressionTrackingUrls', e.target.value ? [e.target.value] : [])
                  }
                />
                <Typography variant="body-regular" color={carterColors['text-500']}>
                  Optional. Maps to var clickTag — can also be embedded in the HTML.
                </Typography>
              </Field>
            </div>
            <div className={styles.backup_field_container}>
              <div className={styles.backup_field_header_container}>
                <div className={styles.backup_field_header}>
                  <Typography variant="body-regular">Backup Image</Typography>
                  <Badge
                    variant="secondary"
                    label="Optional"
                    customStyle={{
                      name: '',
                      styles: 'padding: 5px 8px; border-radius: 4px; font-size: 12px; font-weight: 500',
                    }}
                  />
                </div>
              </div>
              <FilePickerDropzone
                className={styles.dropzone_fill_height}
                uploadOnSelect
                handleFileSelect={html5.handleBackupImageSelect}
                secondaryTitle="Supports .JPEG or .PNG formats"
                acceptTypes={'image/*'}
              />
              <Typography variant="body-regular" color={carterColors['text-500']}>
                Shown when HTML5 cannot execute in the DSP environment.
              </Typography>
              {html5.html5BackupImageUrl && (
                <div className={styles.backup_image_preview}>
                  <img src={html5.html5BackupImageUrl} alt="Backup" className={styles.backup_image_thumb} />
                  <button type="button" className={styles.backup_image_clear_btn} onClick={html5.clearBackupImage}>
                    <CloseIcon size={14} />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
        {activeTab === 'third-party' && (
          <div className={styles.third_party_section}>
            <WarningBar
              variant="info"
              compact
              containerClass={styles.info_banner}
              leadingIcon={<Info size={20} color={carterColors['brand-500']} />}
              label="Some channels do not support third-party tags. Affected placements are flagged below. Tags must be served over HTTPS."
            />
            <div className={styles.third_party_container}>
              <div className={styles.third_party_content_container}>
                <Field label="Asset URL *" fullWidth>
                  <textarea
                    className={styles.third_party_tag_area}
                    placeholder="Paste a URL or vendor tag snippet (e.g. DCM <ins> tag)"
                    value={thirdParty.thirdPartyTag}
                    rows={4}
                    onChange={e => thirdParty.onTagChange(e.target.value)}
                  />
                  <Typography variant="body-regular" color={carterColors['text-500']}>
                    HTTPS URL or a vendor tag (DoubleClick, etc.). Must be served over HTTPS.
                  </Typography>
                </Field>
                <Field label="Ad Size *" fullWidth>
                  <CarterMultiSelect
                    key={thirdParty.sizeSelectKey}
                    freeSolo
                    placeholder="Select or type a size (e.g. 300x250)"
                    isOptionEqualToValue={(opt: string, val: string) => opt === val}
                    value={(values.size ?? []) as string[]}
                    options={[...thirdParty.placementSizes, ...thirdParty.extraSizes]}
                    onChange={(_e: React.SyntheticEvent, selected: string[], reason: string) =>
                      thirdParty.onThirdPartySizeChange(selected, reason)
                    }
                    renderItem={(item: string) => <Typography>{item}</Typography>}
                    chipProps={{
                      containerProps: { className: styles.chips_wrapper },
                    }}
                  />
                  <Typography variant="body-regular" color={carterColors['text-500']} lineHeight="24px">
                    We display accepted sizes — you confirm as we don't validate the URL ourselves.
                  </Typography>
                </Field>
              </div>
              <BestPracticesAccordion items={UNIFIED_DISPLAY_BEST_PRACTICES} />
            </div>
          </div>
        )}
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
                    getPlacementActionEnabled: asset => asset?.isPlacementChecked === true && !asset?.assetUrl?.trim(),
                  }
                : activeTab === 'third-party'
                ? {
                    onNotesClick: thirdParty.openPlacementDialog,
                    placementActionIcon: <UploadIcon size={16} color={carterColors['grey-900']} />,
                    placementLinkedIcon: <Link size={18} color={carterColors['brand-500']} />,
                    getPlacementActionEnabled: asset => asset?.isPlacementChecked === true && !asset?.assetUrl?.trim(),
                  }
                : {
                    notesActionEnabled: previewFileList.length > 0,
                    onNotesClick: onNotesClick,
                    onPlacementAssetImageClick: setPreviewSelectionUrl,
                  })}
            />
          </div>
          <div className={styles.preview_wrapper}>
            <UnifiedCreativePreview url={previewSelectionUrl} type="image" />
          </div>
        </div>

        {!!errors.placementAssets && (
          <div className={styles.error_container}>
            <TriangleAlert size={16} color={carterColors['red-500']} />
            <Typography color={carterColors['red-500']}>{errors.placementAssets}</Typography>
          </div>
        )}
      </div>

      <CarterDrawer anchor="right" open={assetDialogOpen} onClose={closeAssetDialog}>
        <CreativeAssetSelectionDialog
          availableAssets={availableAssetUrls}
          placementWithChannel={assetDialogContextRef.current}
          onClose={closeAssetDialog}
          onApply={onApplyAssetSelection}
          onImportNewAsset={() => filePickerRef.current?.openFilePicker()}
          adType={values.adType ?? undefined}
        />
      </CarterDrawer>

      <Dialog open={html5.html5ZipDialogOpen} onClose={html5.closeHtml5ZipDialog} fullWidth maxWidth="sm">
        <div className={styles.html5_zip_dialog}>
          <div className={styles.html5_zip_dialog_header}>
            <div>
              <Typography variant="body-large-medium" color={carterColors['text-900']}>
                {html5.html5InputMode === 'paste' ? 'Paste HTML5 code' : 'Upload HTML5 bundle'}
              </Typography>
              {html5.html5ZipPlacementRef.current?.placement?.placementName && (
                <Typography variant="body-regular" color={carterColors['text-500']}>
                  {html5.html5ZipPlacementRef.current.placement.placementName}
                </Typography>
              )}
            </div>
            <button type="button" className={styles.html5_zip_dialog_close} onClick={html5.closeHtml5ZipDialog}>
              <CloseIcon size={18} />
            </button>
          </div>
          <div className={styles.html5_zip_dialog_body}>
            {html5.html5InputMode === 'paste' ? (
              <>
                <textarea
                  className={styles.html5_paste_area}
                  placeholder={HTML5_CODE_PLACEHOLDER}
                  value={html5.html5PlacementPasteCode}
                  onChange={e => html5.setHtml5PlacementPasteCode(e.target.value)}
                  rows={8}
                />
                <WarningBar
                  variant="info"
                  compact
                  containerClass={styles.info_banner}
                  leadingIcon={<Info size={20} color={carterColors['brand-500']} />}
                  label='Must include var clickTag = "" for click tracking.'
                />
              </>
            ) : (
              <>
                <FilePickerDropzone
                  uploadOnSelect
                  handleFileSelect={urls => html5.setHtml5ZipStagedUrl(urls[0]?.trim() ?? null)}
                  secondaryTitle=".zip only · Max 2 MB · Must match declared dimensions"
                  acceptTypes=".zip,application/zip"
                />
                <WarningBar
                  variant="info"
                  compact
                  containerClass={styles.info_banner}
                  leadingIcon={<Info size={20} color={carterColors['brand-500']} />}
                  label='Bundle must declare var clickTag = "" for click tracking. All asset paths must be relative — no external CDN links.'
                />
              </>
            )}
          </div>
          <div className={styles.html5_zip_dialog_footer}>
            <Button label="Cancel" size="small" variant="text-only" onClick={html5.closeHtml5ZipDialog} />
            {html5.html5InputMode === 'paste' ? (
              <Button
                label="Apply"
                size="small"
                disabled={!html5.html5PlacementPasteCode.trim()}
                onClick={html5.applyPasteCodeToSinglePlacement}
              />
            ) : (
              <Button
                label="Upload ZIP"
                size="small"
                disabled={!html5.html5ZipStagedUrl}
                onClick={() => {
                  if (html5.html5ZipStagedUrl) html5.handleHtml5ZipUpload([html5.html5ZipStagedUrl]);
                }}
              />
            )}
          </div>
        </div>
      </Dialog>

      <Dialog open={thirdParty.placementDialogOpen} onClose={thirdParty.closePlacementDialog} fullWidth maxWidth="sm">
        <div className={styles.html5_zip_dialog}>
          <div className={styles.html5_zip_dialog_header}>
            <div>
              <Typography variant="body-large-medium" color={carterColors['text-900']}>
                Set tag / URL for placement
              </Typography>
              {thirdParty.placementDialogRef.current?.placement?.placementName && (
                <Typography variant="body-regular" color={carterColors['text-500']}>
                  {thirdParty.placementDialogRef.current.placement.placementName}
                </Typography>
              )}
            </div>
            <button type="button" className={styles.html5_zip_dialog_close} onClick={thirdParty.closePlacementDialog}>
              <CloseIcon size={18} />
            </button>
          </div>
          <div className={styles.html5_zip_dialog_body}>
            <textarea
              className={styles.third_party_tag_area}
              placeholder="Paste a URL or vendor tag snippet (e.g. DCM <ins> tag)"
              value={thirdParty.placementDialogTag}
              rows={5}
              onChange={e => thirdParty.setPlacementDialogTag(e.target.value)}
            />
            <WarningBar
              variant="info"
              compact
              containerClass={styles.info_banner}
              leadingIcon={<Info size={20} color={carterColors['brand-500']} />}
              label="Tags must be served over HTTPS. This will apply only to this placement."
            />
          </div>
          <div className={styles.html5_zip_dialog_footer}>
            <Button label="Cancel" size="small" variant="text-only" onClick={thirdParty.closePlacementDialog} />
            <Button
              label="Apply"
              size="small"
              disabled={!thirdParty.placementDialogTag.trim()}
              onClick={thirdParty.applyTagToSinglePlacement}
            />
          </div>
        </div>
      </Dialog>
    </FormCardLayout>
  );
};

export default UnifiedDisplayForm;
