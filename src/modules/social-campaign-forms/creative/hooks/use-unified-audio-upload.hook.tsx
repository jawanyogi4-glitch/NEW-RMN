import React, { MutableRefObject } from 'react';
import { useFormikContext } from 'formik';
import { EnumDisplayAssetType } from 'types';
import { carterColors, CarterInput, Typography } from 'shyftlabs-dsl';
import { FormEvent, KeyboardEvent } from 'react';
import { Info } from 'lucide-react';
import Field from '@/components/field/field.component';
import FilePickerDropzone from '@/components/file-picker-drop-zone/file-picker-drop-zone.component';
import MediaService from '@/services/media/media.service';
import {
  type UnifiedCreativeFormInput,
  type UnifiedPlacementAssetFormRow,
} from '@/modules/social-campaign-forms/helpers/creative-form-type';
import WarningBar from '@/components/warning-bar/warning-bar.component';
import { type UnifiedDisplayChannelGroup } from '../helpers/unified-display-ad.helper';
import { UNIFIED_AUDIO_BEST_PRACTICES } from '../helpers/unified-all-ad.helper';
import BestPracticesAccordion from '../components/unified-creative-form/common/best-practices-accordion/best-practices-accordion.component';
import styles from '../components/unified-creative-form/unified-audio-form/unified-audio-upload-form/unified-audio-upload-form.module.scss';

function firstAssetUrl(assetUrl: string | string[] | undefined): string | undefined {
  if (assetUrl === undefined) return undefined;
  return Array.isArray(assetUrl) ? assetUrl[0] : assetUrl;
}

function applyAudioUrlToPlacements(
  channelGroups: UnifiedDisplayChannelGroup[],
  url: string,
  currentPlacementAssets: UnifiedPlacementAssetFormRow[] | undefined,
): UnifiedPlacementAssetFormRow[] {
  const placements = channelGroups.flatMap(g => g.placements);
  const next: UnifiedPlacementAssetFormRow[] = Array.isArray(currentPlacementAssets) ? [...currentPlacementAssets] : [];
  for (const p of placements) {
    const placementId = String(p.placementId);
    const aspectRatio = p.aspectRatios?.[0] ?? p.aspectRatio;
    const idx = next.findIndex(a => String(a.placementId) === placementId);
    const row: UnifiedPlacementAssetFormRow = {
      ...(idx >= 0 ? next[idx] : {}),
      placementId,
      assetUrl: url,
      assetType: EnumDisplayAssetType.NormalAsset,
      isPlacementChecked: true,
      ...(aspectRatio ? { aspectRatio } : {}),
    };
    if (idx >= 0) next[idx] = row;
    else next.push(row);
  }
  return next;
}

export function useUnifiedAudioUpload(
  channelGroups: UnifiedDisplayChannelGroup[],
  hasAutoFilledDuration: MutableRefObject<boolean>,
  onAudioClear: () => void,
) {
  const { errors, values, setFieldValue, handleChange } = useFormikContext<UnifiedCreativeFormInput>();
  const hasUploadedAudio = Boolean(firstAssetUrl(values.assetUrl)?.trim());

  const onAudioUpload = (urls: string[]) => {
    const url = urls[0];
    if (typeof url !== 'string' || !url.trim()) return;
    setFieldValue('assetUrl', url);
    setFieldValue('placementAssets', applyAudioUrlToPlacements(channelGroups, url, values.placementAssets));
    const mediaService = new MediaService();
    mediaService.getAudioMetadataFromUrl(url).then(response => {
      if (response?.durationSeconds) hasAutoFilledDuration.current = true;
      setFieldValue('audioCard.duration', Number(response?.durationSeconds).toFixed(0));
    });
  };

  const renderSection = () => (
    <>
      <WarningBar
        variant="info"
        compact
        containerClass={styles.info_banner}
        leadingIcon={<Info size={20} color={carterColors['brand-500']} />}
        label="Audio plays everywhere; the visual layer doesn't. Your spot serves on every selected surface.
        The companion image and click-through only appear on screen-based players (Spotify, some podcast apps).
        On smart speakers and screenless players they're ignored — the audio still runs."
      />
      <div className={styles.input_container}>
        <div className={styles.input_picker_wrapper}>
          <FilePickerDropzone
            className={styles.uploadTarget}
            secondaryTitle="MP3 or AAC; 15 or 30 sec; –14 LUFS; max 1 MB"
            acceptTypes="audio/*"
            uploadOnSelect
            handleFileSelect={onAudioUpload}
            assetPreview={{
              url: firstAssetUrl(values.assetUrl) ?? '',
              assetType: 'audio',
              onClear: onAudioClear,
            }}
          />
        </div>
        <BestPracticesAccordion items={UNIFIED_AUDIO_BEST_PRACTICES} />
      </div>
      <div className={styles.field_container}>
        <Field label="Duration" required fullWidth errorMessage={(errors.audioCard as any)?.duration}>
          <CarterInput
            id="audioCard.duration"
            name="audioCard.duration"
            placeholder="0.0"
            value={values.audioCard?.duration ?? ''}
            onChange={handleChange}
            disabled={hasUploadedAudio || hasAutoFilledDuration.current}
            hideSpinButtons
            type="number"
            iconProps={{ end: [{ icon: <Typography>seconds</Typography> }] }}
            onKeyDown={(evt: KeyboardEvent<HTMLInputElement>) => {
              if (evt.key === 'e' || evt.key === 'E') evt.preventDefault();
            }}
            onInput={(e: FormEvent<HTMLInputElement>) => {
              const target = e.target as HTMLInputElement;
              const decimalPart = target.value.split('.')[1];
              if (decimalPart && decimalPart.length > 2) target.value = Number.parseFloat(target.value).toFixed(2);
            }}
          />
        </Field>
        <Field label="Click-through URL" required fullWidth errorMessage={(errors.audioCard as any)?.clickUrl}>
          <CarterInput
            id="audioCard.clickUrl"
            name="audioCard.clickUrl"
            value={values.audioCard?.clickUrl ?? ''}
            onChange={handleChange}
            placeholder="Link used to redirect"
          />
        </Field>
        <Field label="Script / Transcript" errorMessage={(errors.audioCard as any)?.script}>
          <CarterInput
            id="audioCard.script"
            name="audioCard.script"
            placeholder="Enter script / transcript"
            value={values.audioCard?.script ?? ''}
            onChange={handleChange}
          />
        </Field>
        <Field label="Companion Banner" fullWidth className={styles.uploadField}>
          <FilePickerDropzone
            className={styles.uploadTarget}
            secondaryTitle="300×250; for non-fullscreen CTV environments"
            uploadOnSelect
            acceptTypes="image/*"
            handleFileSelect={value => setFieldValue('audioCard.companionUrl', value[0])}
            assetPreview={{
              url: values.audioCard?.companionUrl ?? '',
              assetType: 'image',
              onClear: () => setFieldValue('audioCard.companionUrl', ''),
            }}
          />
        </Field>
      </div>
    </>
  );

  return { renderSection };
}
