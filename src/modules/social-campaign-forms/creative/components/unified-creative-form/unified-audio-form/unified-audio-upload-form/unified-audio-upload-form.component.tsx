import { useFormikContext } from 'formik';
import { useEffect, useRef, useState } from 'react';
import { ButtonGroup } from 'carter-dsl';
import { ImageIcon as Image } from '@/lib/icons';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
import { type UnifiedCreativeFormInput, type UnifiedPlacementAssetFormRow } from '@/modules/social-campaign-forms/helpers/creative-form-type';
import { type UnifiedDisplayChannelGroup } from '@/modules/social-campaign-forms/creative/helpers/unified-display-ad.helper';
import { useUnifiedAudioUpload } from '@/modules/social-campaign-forms/creative/hooks/use-unified-audio-upload.hook';
import { useUnifiedAudioThirdParty } from '@/modules/social-campaign-forms/creative/hooks/use-unified-audio-third-party.hook';
import CopiedFromWarning from '../../common/copied-from-warning/copied-from-warning.component';
import styles from './unified-audio-upload-form.module.scss';

const AUDIO_SOURCE_OPTIONS = [
  { label: 'Upload Assets', value: 'upload' },
  { label: '3rd Party Assets URL', value: 'third-party' },
  { label: 'Generate VAST', value: 'generate-vast', additionalProps: { disabled: true } },
];

export type UnifiedAudioUploadFormProps = {
  channelGroups: UnifiedDisplayChannelGroup[];
};
type AudioInputMode = (typeof AUDIO_SOURCE_OPTIONS)[number]['value'];

const UnifiedAudioUploadForm = ({ channelGroups }: UnifiedAudioUploadFormProps) => {
  const { values, setFieldValue } = useFormikContext<UnifiedCreativeFormInput>();
  const hasAutoFilledDuration = useRef<boolean>(false);
  const [audioInputMode, setAudioInputMode] = useState<AudioInputMode>(
    () => (values as any).audioCreativeMode ?? 'upload',
  );
  const audioEditInitialized = useRef(false);
  const audioTabStashRef = useRef<
    Partial<Record<AudioInputMode, { assetUrl: string; duration: string; clickUrl: string; placementAssets: UnifiedPlacementAssetFormRow[] }>>
  >({});

  // Sync audioTabStashRef from Formik: re-seeds on mount/ad-type-remount AND resets when cleared externally.
  useEffect(() => {
    const persisted = (values as any).audioTabStash;
    if (persisted && typeof persisted === 'object') {
      audioTabStashRef.current = persisted;
    } else {
      audioTabStashRef.current = {};
    }
  }, [(values as any).audioTabStash]);

  // Reset audioInputMode state when audioCreativeMode is cleared externally (e.g. switch to "use existing").
  useEffect(() => {
    const mode = (values as any).audioCreativeMode as AudioInputMode | undefined;
    if (!mode) {
      setAudioInputMode('upload');
    }
  }, [(values as any).audioCreativeMode]);

  useEffect(() => {
    audioEditInitialized.current = false;
  }, [values.sourceId]);

  useEffect(() => {
    if (audioEditInitialized.current) return;
    const assets = Array.isArray(values.placementAssets) ? values.placementAssets : [];
    const first = assets.find(a => a?.assetUrl?.trim());
    if (!first?.assetUrl?.trim()) return;
    const assetType = (first as { assetType?: string }).assetType;
    if (assetType === 'THIRD_PARTY_TAG') {
      setAudioInputMode('third-party');
    } else {
      setAudioInputMode('upload');
    }
    audioEditInitialized.current = true;
  }, [values.placementAssets]);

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
        if (u === trimmed) return { ...a, assetUrl: '', isPlacementChecked: false };
        return a;
      }),
    );
  };

  const switchAudioMode = (mode: AudioInputMode) => {
    if (mode === audioInputMode) return;

    // Stash current mode before switching
    audioTabStashRef.current[audioInputMode] = {
      assetUrl: typeof values.assetUrl === 'string' ? values.assetUrl : '',
      duration: String(values.audioCard?.duration ?? ''),
      clickUrl: String(values.audioCard?.clickUrl ?? ''),
      placementAssets: Array.isArray(values.placementAssets)
        ? values.placementAssets.map(r => ({ ...r }))
        : [],
    };

    setAudioInputMode(mode);
    setFieldValue('audioCreativeMode', mode);
    setFieldValue('audioTabStash', { ...audioTabStashRef.current });

    const stash = audioTabStashRef.current[mode];
    if (stash) {
      hasAutoFilledDuration.current = false;
      setFieldValue('assetUrl', stash.assetUrl);
      setFieldValue('audioCard.duration', stash.duration);
      setFieldValue('audioCard.clickUrl', stash.clickUrl);
      setFieldValue('placementAssets', stash.placementAssets);
    } else {
      onMainAudioClear();
      setFieldValue('audioCard.clickUrl', '');
    }
  };

  const audioUpload = useUnifiedAudioUpload(channelGroups, hasAutoFilledDuration, onMainAudioClear);
  const audioThirdParty = useUnifiedAudioThirdParty(channelGroups, audioInputMode === 'third-party');

  return (
    <FormCardLayout
      headerProps={{
        icon: <Image />,
        title: 'File Upload',
        subTitle: 'Upload relevant audio as per the placements selected, in High Definition',
      }}
    >
      <div className={styles.container}>
        <CopiedFromWarning />
        <ButtonGroup
          value={AUDIO_SOURCE_OPTIONS.find(o => o.value === audioInputMode)?.label}
          buttons={AUDIO_SOURCE_OPTIONS.map(o => ({
            label: o.label,
            disabled: Boolean(o.additionalProps?.disabled),
          }))}
          onChange={(label: string) => {
            const option = AUDIO_SOURCE_OPTIONS.find(o => o.label === label);
            if (option) switchAudioMode(option.value);
          }}
        />

        {audioInputMode === 'upload' && audioUpload.renderSection()}
        {audioInputMode === 'third-party' && audioThirdParty.renderSection()}
      </div>
    </FormCardLayout>
  );
};

export default UnifiedAudioUploadForm;
