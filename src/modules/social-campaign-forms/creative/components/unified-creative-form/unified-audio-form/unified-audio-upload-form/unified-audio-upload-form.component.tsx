import { CarterInput, Typography } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import { KeyboardEvent, useRef } from 'react';
import { ImageIcon as Image } from '@/lib/icons';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
import Field from '@/components/field/field.component';
import FilePickerDropzone from '@/components/file-picker-drop-zone/file-picker-drop-zone.component';
import {
  type UnifiedCreativeFormInput,
  type UnifiedPlacementAssetFormRow,
} from '@/modules/social-campaign-forms/helpers/creative-form-type';
import { UnifiedDisplayChannelGroup } from '@/modules/social-campaign-forms/creative/helpers/unified-display-ad.helper';
import MediaService from '@/services/media/media.service';
import CopiedFromWarning from '../../common/copied-from-warning/copied-from-warning.component';
import styles from './unified-audio-upload-form.module.scss';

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
      isPlacementChecked: true,
      ...(aspectRatio ? { aspectRatio } : {}),
    };
    if (idx >= 0) next[idx] = row;
    else next.push(row);
  }
  return next;
}

export type UnifiedAudioUploadFormProps = {
  channelGroups: UnifiedDisplayChannelGroup[];
};

function firstAssetUrl(assetUrl: string | string[] | undefined): string | undefined {
  if (assetUrl === undefined) return undefined;
  return Array.isArray(assetUrl) ? assetUrl[0] : assetUrl;
}

const UnifiedAudioUploadForm = ({ channelGroups }: UnifiedAudioUploadFormProps) => {
  const { errors, values, setFieldValue, handleChange } = useFormikContext<UnifiedCreativeFormInput>();
  const hasUploadedAudio = Boolean(firstAssetUrl(values.assetUrl)?.trim());
  const hasAutoFilledDuration = useRef<boolean>(false);

  const onMainAudioClear = () => {
    hasAutoFilledDuration.current = false;
    const trimmed = typeof values.assetUrl === 'string' ? values.assetUrl.trim() : '';
    setFieldValue('assetUrl', '');
    setFieldValue('audioCard.duration', '');
    if (!trimmed) return;
    const current = Array.isArray(values.placementAssets) ? [...values.placementAssets] : [];
    setFieldValue(
      'placementAssets',
      current.map(a => {
        const u = typeof a.assetUrl === 'string' ? a.assetUrl.trim() : '';
        if (u === trimmed) {
          return { ...a, assetUrl: '', isPlacementChecked: false };
        }
        return a;
      }),
    );
  };

  const onMainAudioUpload = (urls: string[]) => {
    const url = urls[0];
    if (typeof url !== 'string' || !url.trim()) return;
    setFieldValue('assetUrl', url);
    setFieldValue('placementAssets', applyAudioUrlToPlacements(channelGroups, url, values.placementAssets));
    const mediaService = new MediaService();
    mediaService.getAudioMetadataFromUrl(url).then(response => {
      if (response?.durationSeconds) {
        hasAutoFilledDuration.current = true;
      }
      setFieldValue('audioCard.duration', Number(response?.durationSeconds).toFixed(0));
    });
  };

  return (
    <FormCardLayout
      headerProps={{
        icon: <Image />,
        title: 'File Upload',
        subTitle: 'Upload relevant audio as per the placements selected, in High Definition',
      }}
    >
      <CopiedFromWarning />
      <div className={styles.container}>
        <div className={styles.row_wrapper}>
          <Field label="Audio Upload" required fullWidth className={styles.uploadField} errorMessage={errors.assetUrl}>
            <FilePickerDropzone
              className={styles.uploadTarget}
              secondaryTitle="MP3 or AAC; 15 or 30 sec; –14 LUFS; max 1 MB"
              acceptTypes="audio/*"
              uploadOnSelect
              handleFileSelect={onMainAudioUpload}
              assetPreview={{
                url: firstAssetUrl(values.assetUrl) ?? '',
                assetType: 'audio',
                onClear: onMainAudioClear,
              }}
            />
          </Field>
          <Field label="Companion Banner" fullWidth className={styles.uploadField}>
            <FilePickerDropzone
              className={styles.uploadTarget}
              secondaryTitle="300×250; for non-fullscreen CTV environments"
              uploadOnSelect
              acceptTypes="image/*"
              handleFileSelect={value => {
                setFieldValue('audioCard.companionUrl', value[0]);
              }}
              assetPreview={{
                url: values.audioCard?.companionUrl ?? '',
                assetType: 'image',
                onClear: () => setFieldValue('audioCard.companionUrl', ''),
              }}
            />
          </Field>
        </div>
        <Field label="Script / Transcript" errorMessage={(errors.audioCard as any)?.script}>
          <CarterInput
            id="audioCard.script"
            name="audioCard.script"
            placeholder="Enter script / transcript"
            value={values.audioCard?.script ?? ''}
            onChange={handleChange}
          />
        </Field>
        <div className={styles.row_wrapper}>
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
                if (evt.key === 'e' || evt.key === 'E') {
                  evt.preventDefault();
                }
              }}
              onInput={(e: any) => {
                const value = e.target.value;
                const decimalPart = value.split('.')[1];
                if (decimalPart && decimalPart.length > 2) {
                  e.target.value = Number.parseFloat(value).toFixed(2);
                }
              }}
            />
          </Field>
          <Field label="Click URL" required fullWidth errorMessage={(errors.audioCard as any)?.clickUrl}>
            <CarterInput
              id="audioCard.clickUrl"
              name="audioCard.clickUrl"
              value={values.audioCard?.clickUrl ?? ''}
              onChange={handleChange}
              placeholder="Link used to redirect"
            />
          </Field>
        </div>
      </div>
    </FormCardLayout>
  );
};

export default UnifiedAudioUploadForm;
