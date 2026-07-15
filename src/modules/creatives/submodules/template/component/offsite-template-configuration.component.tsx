import { carterColors, CarterRadioGroup, Chip, Typography } from 'shyftlabs-dsl';
import { Check } from 'lucide-react';
import { useCallback, useEffect, useMemo } from 'react';
import useSWR from 'swr';
import { ChannelCode, DspChannel, EnumChannelStatus } from 'types';
import Field from '@/components/field/field.component';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import OffsiteNativeCreativeService from '@/services/unified-creatives/offsite-native-ad.services';
import {
  buildOffsiteTemplateConfigByChannel,
  getAdTypeMediaKind,
  normalizePlacementAdByChannel,
  syncPlacementAdByChannelToMediaKind,
  type PerChannelSelection,
} from '../helper/offsite-template-placement.helper';
import { LEAD_GEN_SUPPORTED_CHANNEL_CODES } from '../constants/template-form.constants';
import styles from '../styles/template-form.module.scss';

export type OffsiteTemplateChannelRow = {
  code: ChannelCode;
  id: string;
  logoUrl: string;
  name: string;
  seatIds: unknown;
};

export type { PerChannelSelection };

type OffsiteTemplateConfigurationProps = {
  channels: OffsiteTemplateChannelRow[];
  onChannelsChange: (channels: OffsiteTemplateChannelRow[]) => void;
  channelsError?: string;
  createLeadForm?: boolean;
  placementAdByChannel: Record<string, PerChannelSelection>;
  onPlacementAdByChannelChange: (next: Record<string, PerChannelSelection>) => void;
};

const OffsiteTemplateConfiguration = (props: OffsiteTemplateConfigurationProps) => {
  const {
    channels,
    onChannelsChange,
    channelsError,
    createLeadForm = false,
    placementAdByChannel,
    onPlacementAdByChannelChange,
  } = props;

  const dspChannelsService = useMemo(() => new DSPChannelsService(), []);
  const offsiteNativeService = useMemo(() => new OffsiteNativeCreativeService(), []);

  const { data: dspResponse, isLoading: isLoadingDsps } = useSWR(
    { key: 'template-form-dsp-channels' },
    () =>
      dspChannelsService.getDSPChannels(
        {
          page: 1,
          pageSize: 100,
          filters: {
            isActive: true,
            isEnabled: true,
          },
          sort: '',
        },
        { silent: true },
      ),
    { revalidateOnFocus: false },
  );

  const { data: channelAdTypesRows, isLoading: isLoadingAdTypes } = useSWR(
    { key: 'offsite-template-channel-ad-types-by-dsp' },
    () => offsiteNativeService.getOffsiteTemplateChannelAdTypesByDsp({ silent: true }),
    { revalidateOnFocus: false },
  );

  const templateConfigByCode = useMemo(
    () => buildOffsiteTemplateConfigByChannel(channelAdTypesRows ?? []),
    [channelAdTypesRows],
  );

  const selectableDsps = useMemo(() => {
    const raw = dspResponse?.content?.filter((c): c is DspChannel => c != null) ?? [];
    return raw.filter(
      c => c.status === EnumChannelStatus.Active && c.isEnabled !== false && (c.totalActiveSeats ?? 0) > 0,
    );
  }, [dspResponse?.content]);

  const visibleDsps = useMemo(() => {
    if (!createLeadForm) return selectableDsps;
    return selectableDsps.filter(dsp => LEAD_GEN_SUPPORTED_CHANNEL_CODES.has(dsp.code as ChannelCode));
  }, [createLeadForm, selectableDsps]);

  const selectedCodes = useMemo(() => new Set(channels.map(c => c.code)), [channels]);

  useEffect(() => {
    if (!createLeadForm) return;
    const supportedChannels = channels.filter(ch => LEAD_GEN_SUPPORTED_CHANNEL_CODES.has(ch.code));
    if (supportedChannels.length !== channels.length) {
      onChannelsChange(supportedChannels);
    }
  }, [createLeadForm, channels, onChannelsChange]);

  const ensureDefaultsForChannel = useCallback(
    (code: ChannelCode) => {
      const cfg = templateConfigByCode.get(code);
      if (!cfg) return { placement: '', adType: '' };
      return {
        placement: cfg.placements[0]?.value ?? '',
        adType: cfg.adTypes[0]?.value ?? '',
      };
    },
    [templateConfigByCode],
  );

  useEffect(() => {
    if (channels.length === 0 || Object.keys(placementAdByChannel).length === 0) return;

    const next = normalizePlacementAdByChannel(placementAdByChannel, channels, templateConfigByCode);
    if (next !== placementAdByChannel) onPlacementAdByChannelChange(next);
  }, [channels, templateConfigByCode, placementAdByChannel, onPlacementAdByChannelChange]);

  const toggleChannel = useCallback(
    (dsp: DspChannel) => {
      const code = dsp.code as ChannelCode;
      if (selectedCodes.has(code)) {
        onChannelsChange(channels.filter(c => c.code !== code));
        const next = { ...placementAdByChannel };
        delete next[code];
        onPlacementAdByChannelChange(next);
        return;
      }
      const row: OffsiteTemplateChannelRow = {
        id: dsp.id,
        code,
        name: dsp.name,
        logoUrl: dsp.logoUrl,
        seatIds: [],
      };
      const nextChannels = [...channels, row];
      onChannelsChange(nextChannels);

      const defaults = ensureDefaultsForChannel(code);
      let nextPlacement = { ...placementAdByChannel, [code]: defaults };
      const existingKind = Object.values(placementAdByChannel)
        .map(sel => getAdTypeMediaKind(sel.adType))
        .find((k): k is NonNullable<typeof k> => k != null);
      if (existingKind) {
        nextPlacement = syncPlacementAdByChannelToMediaKind(
          nextPlacement,
          nextChannels,
          templateConfigByCode,
          existingKind,
        );
      }
      onPlacementAdByChannelChange(nextPlacement);
    },
    [
      channels,
      ensureDefaultsForChannel,
      onChannelsChange,
      selectedCodes,
      placementAdByChannel,
      onPlacementAdByChannelChange,
      templateConfigByCode,
    ],
  );

  const orderedPanels = useMemo(() => {
    const indexByCode = new Map<ChannelCode, number>(visibleDsps.map((dsp, idx) => [dsp.code as ChannelCode, idx]));
    return [...channels].sort((a, b) => {
      const ia = indexByCode.get(a.code) ?? Number.MAX_SAFE_INTEGER;
      const ib = indexByCode.get(b.code) ?? Number.MAX_SAFE_INTEGER;
      return ia - ib;
    });
  }, [channels, visibleDsps]);

  const isLoadingChannels = isLoadingDsps || isLoadingAdTypes;

  return (
    <div className={styles.offsite_configuration}>
      <Field label="Select Channels" required errorMessage={channelsError}>
        {isLoadingChannels ? (
          <Typography variant="body-regular" color={carterColors['text-600']}>
            Loading channels…
          </Typography>
        ) : (
          <div className={styles.channels_grid}>
            {visibleDsps.map(dsp => {
              const selected = selectedCodes.has(dsp.code as ChannelCode);
              return (
                <button
                  key={dsp.id}
                  type="button"
                  className={`${styles.channel_card} ${selected ? styles.channel_card_selected : ''}`}
                  onClick={() => toggleChannel(dsp)}
                >
                  <div className={styles.channel_content}>
                    {dsp.logoUrl ? <img src={dsp.logoUrl} alt="" className={styles.channel_logo} /> : null}
                    <Typography variant="body-regular" color={carterColors['text-900']}>
                      {dsp?.name}
                    </Typography>
                  </div>
                </button>
              );
            })}
          </div>
        )}
        {!isLoadingChannels && visibleDsps.length === 0 ? (
          <Typography variant="caption-regular" color={carterColors['text-600']}>
            No DSP channels are available for your account.
          </Typography>
        ) : null}
      </Field>

      {orderedPanels?.length > 0 && (
        <div>
          <Typography variant="body-regular" color={carterColors['text-800']}>
            Select Placements and Ad type
          </Typography>
          <Typography variant="caption-regular" color={carterColors['text-400']}>
            Select single placement and Ad Type per channel
          </Typography>

          <div className={styles.offsite_channel_panels}>
            {orderedPanels.map(ch => {
              const cfg = templateConfigByCode.get(ch.code);
              const sel = placementAdByChannel[ch.code] ?? ensureDefaultsForChannel(ch.code);
              
              return (
                <div key={ch.code} className={styles.offsite_channel_panel}>
                  <div className={styles.offsite_channel_panel_header}>
                    {ch.logoUrl ? <img src={ch.logoUrl} alt="" className={styles.channel_logo} /> : null}
                    <Typography variant="body-large-semibold" color={carterColors['text-900']}>
                      {ch.name}
                    </Typography>
                  </div>

                  {!cfg ? (
                    <Typography variant="caption-regular" color={carterColors['text-600']}>
                      No placement or ad type options are configured for this channel.
                    </Typography>
                  ) : (
                    <>
                      <Field label="Placements" labelInline>
                        <div
                          className={`${styles.offsite_placement_group} ${styles.offsite_chip_row}`}
                          role="radiogroup"
                          aria-label={`Placements for ${ch.name}`}
                        >
                          {cfg.placements.map(p => {
                            const selected = sel.placement === p.value;
                            return (
                              <Chip
                                key={p.value}
                                role="radio"
                                aria-checked={selected}
                                tabIndex={0}
                                variant={selected ? 'filled' : 'outlined'}
                                label={p}
                                className={`${styles.ad_type_chip} ${selected ? styles.ad_type_chip_selected : ''}`}
                                data-selected={selected}
                                getLabel={() => (
                                  <span className={styles.ad_type_chip_inner}>
                                    {selected ? (
                                      <span className={styles.ad_type_check_wrap} aria-hidden>
                                        <Check size={14} strokeWidth={2.5} className={styles.ad_type_check_icon} />
                                      </span>
                                    ) : null}
                                    <Typography
                                      variant="body-medium"
                                      fontWeight="Semibold"
                                      color={selected ? carterColors.white : carterColors['brand-700']}
                                    >
                                      {p.label}
                                    </Typography>
                                  </span>
                                )}
                                onClick={() =>
                                  onPlacementAdByChannelChange({
                                    ...placementAdByChannel,
                                    [ch.code]: {
                                      ...placementAdByChannel[ch.code],
                                      placement: p.value,
                                      adType: placementAdByChannel[ch.code]?.adType ?? sel.adType,
                                    },
                                  })
                                }
                                onKeyDown={e => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    onPlacementAdByChannelChange({
                                      ...placementAdByChannel,
                                      [ch.code]: {
                                        ...placementAdByChannel[ch.code],
                                        placement: p.value,
                                        adType: placementAdByChannel[ch.code]?.adType ?? sel.adType,
                                      },
                                    });
                                  }
                                }}
                              />
                            );
                          })}
                        </div>
                      </Field>

                      <Field label="Ad Types" labelInline>
                        <CarterRadioGroup
                          value={sel.adType}
                          radioFirst
                          options={cfg.adTypes.map(a => ({
                            label: a.label,
                            value: a.value,
                          }))}
                          textProps={{
                            fontSize: '14px',
                            fontWeight: '500',
                            color: carterColors['text-900'],
                          }}
                          customStyles={{
                            container: {
                              display: 'flex',
                              flexWrap: 'wrap',
                              gap: '12px',
                              alignItems: 'center',
                            },
                          }}
                          onValueChange={adType => {
                            const kind = getAdTypeMediaKind(adType);
                            if (!kind) {
                              onPlacementAdByChannelChange({
                                ...placementAdByChannel,
                                [ch.code]: {
                                  placement: placementAdByChannel[ch.code]?.placement ?? sel.placement,
                                  adType,
                                },
                              });
                              return;
                            }
                            onPlacementAdByChannelChange(
                              syncPlacementAdByChannelToMediaKind(
                                placementAdByChannel,
                                channels,
                                templateConfigByCode,
                                kind,
                              ),
                            );
                          }}
                        />
                      </Field>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default OffsiteTemplateConfiguration;
