import React, { useEffect, useState } from 'react';
import { useFormikContext } from 'formik';
import { EnumDisplayAssetType } from 'types';
import { carterColors, CarterInput, Typography } from 'shyftlabs-dsl';
import { FormEvent, KeyboardEvent } from 'react';
import { Info } from 'lucide-react';
import Field from '@/components/field/field.component';
import { CircularProgress } from '@/lib/material-ui';
import MediaService from '@/services/media/media.service';
import {
  type UnifiedCreativeFormInput,
  type UnifiedPlacementAssetFormRow,
} from '@/modules/social-campaign-forms/helpers/creative-form-type';
import WarningBar from '@/components/warning-bar/warning-bar.component';
import { type UnifiedDisplayChannelGroup } from '../helpers/unified-display-ad.helper';
import { UNIFIED_AUDIO_VAST_BEST_PRACTICES } from '../helpers/unified-all-ad.helper';
import { extractAudioUrlFromVast } from '../utils/vast-parser.util';
import BestPracticesAccordion from '../components/unified-creative-form/common/best-practices-accordion/best-practices-accordion.component';
import styles from '../components/unified-creative-form/unified-audio-form/unified-audio-upload-form/unified-audio-upload-form.module.scss';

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
      assetType: EnumDisplayAssetType.ThirdPartyTag,
      isPlacementChecked: true,
      ...(aspectRatio ? { aspectRatio } : {}),
    };
    if (idx >= 0) next[idx] = row;
    else next.push(row);
  }
  return next;
}

export function useUnifiedAudioThirdParty(channelGroups: UnifiedDisplayChannelGroup[], isActive = false) {
  const { errors, values, setFieldValue, handleChange } = useFormikContext<UnifiedCreativeFormInput>();
  const [isVastLoading, setIsVastLoading] = useState(false);
  const [vastError, setVastError] = useState<string | null>(null);
  const [vastAudioUrl, setVastAudioUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!isActive) return;
    const url = typeof values.assetUrl === 'string' ? values.assetUrl.trim() : '';
    if (!url) {
      setVastAudioUrl(null);
      setVastError(null);
      setIsVastLoading(false);
      return;
    }

    const controller = new AbortController();
    setIsVastLoading(true);
    setVastError(null);

    const timer = setTimeout(() => {
      void (async () => {
        const audioUrl = await extractAudioUrlFromVast(url, controller.signal);
        if (controller.signal.aborted) return;

        if (audioUrl) {
          setVastAudioUrl(audioUrl);
          setVastError(null);
          try {
            const mediaService = new MediaService();
            const meta = await mediaService.getAudioMetadataFromUrl(audioUrl);
            if (!controller.signal.aborted && meta?.durationSeconds) {
              setFieldValue('audioCard.duration', Number(meta.durationSeconds).toFixed(0));
            }
          } catch {
            /* metadata optional */
          }
        } else {
          setVastAudioUrl(null);
          setFieldValue('audioCard.duration', '');
          setVastError('Could not extract audio from this VAST URL. Check the tag, CORS access, and try again.');
        }
        setIsVastLoading(false);
      })();
    }, 600);

    return () => {
      clearTimeout(timer);
      controller.abort();
      setIsVastLoading(false);
    };
  }, [values.assetUrl, isActive]);

  const renderSection = () => (
    <div className={styles.third_party_section}>
      <WarningBar
        variant="info"
        compact
        containerClass={styles.info_banner}
        leadingIcon={<Info size={20} color={carterColors['brand-500']} />}
        label="A hosted endpoint that returns VAST. The DSP fetches it live at serve time, so the endpoint must stay fast and reachable.
        Fetch once here to validate what it returns before publishing."
      />
      <div className={styles.third_party_container}>
        <div className={styles.third_party_content_container}>
          <Field label="VAST Tag URL" required fullWidth errorMessage={errors.assetUrl as string | undefined}>
            <textarea
              className={styles.vast_tag_area}
              placeholder="Paste VAST tag URL"
              value={typeof values.assetUrl === 'string' ? values.assetUrl : ''}
              rows={4}
              onChange={e => {
                const url = e.target.value;
                setFieldValue('assetUrl', url);
                if (url.trim()) {
                  setFieldValue(
                    'placementAssets',
                    applyAudioUrlToPlacements(channelGroups, url, values.placementAssets),
                  );
                }
              }}
            />
            {isVastLoading && (
              <div className={styles.metadata_loading_row} aria-live="polite">
                <CircularProgress size={16} />
                <Typography variant="caption-medium" color="#666">
                  Fetching audio from VAST tag…
                </Typography>
              </div>
            )}
            {vastAudioUrl && !isVastLoading && (
              <div className={styles.helper_caption}>
                <Typography variant="caption-medium" color="#666">
                  Audio resolved from VAST — duration auto-filled where available.
                </Typography>
              </div>
            )}
            {vastError && !isVastLoading && (
              <Typography variant="caption-medium" color={carterColors['red-700']}>
                {vastError}
              </Typography>
            )}
          </Field>
        </div>
        <BestPracticesAccordion items={UNIFIED_AUDIO_VAST_BEST_PRACTICES} />
      </div>
      <div className={styles.field_container}>
        <Field label="Duration" required fullWidth errorMessage={(errors.audioCard as any)?.duration}>
          <CarterInput
            id="audioCard.duration"
            name="audioCard.duration"
            placeholder="0.0"
            value={values.audioCard?.duration ?? ''}
            onChange={handleChange}
            disabled={Boolean(vastAudioUrl)}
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
      </div>
    </div>
  );

  return { renderSection };
}
