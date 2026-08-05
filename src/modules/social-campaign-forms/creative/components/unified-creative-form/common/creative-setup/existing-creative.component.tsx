import { AdAccount, DspChannel, UnifiedCreative } from 'types';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Button, carterColors, PriorityFilters, SearchInput, Typography } from 'shyftlabs-dsl';
import {
  AudioLinesIcon,
  BookmarkCheck,
  BookmarkPlus,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  Tv2Icon,
} from 'lucide-react';
import { useFormikContext } from 'formik';
import useSWR from 'swr';
import { PlayIcon, ImageIcon } from '@/lib/icons';
import { Skeleton } from '@/lib/material-ui';
import UnifiedCreativeService from '@/services/unified-creatives/unified-creatives.service';
import { useAdItemDetails } from '@/modules/social-campaign-forms/contexts/ad-item-details.provider';
import { useCreativeFormContext } from '@/modules/social-campaign-forms/creative/context/creative-form.provider';
import { getUnifiedCreativeInitialValues } from '@/modules/social-campaign-forms/helpers/unified-creative-form.helper';
import { UnifiedCreativeFormInput } from '@/modules/social-campaign-forms/helpers/creative-form-type';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import { toTitleCase } from '@/common/utils';
import styles from './creative-setup.module.scss';

const AD_TYPE_ICON: Record<string, React.ReactElement> = {
  VIDEO: <PlayIcon size={15} color={carterColors['grey-100']} fill={carterColors['grey-100']} />,
  DISPLAY: <ImageIcon size={15} color={carterColors['grey-100']} />,
  NATIVE: <LayoutDashboard size={15} color={carterColors['grey-100']} />,
  AUDIO: <AudioLinesIcon size={15} color={carterColors['grey-100']} />,
  TV: <Tv2Icon size={15} color={carterColors['grey-100']} />,
};

const formatDaysAgo = (dateStr?: string | null): string => {
  if (!dateStr) return '';
  const days = Math.floor((Date.now() - new Date(dateStr).getTime()) / 86400000);
  if (days === 0) return 'Today';
  if (days === 1) return '1 day ago';
  return `${days} days ago`;
};

const MAX_VISIBLE_ACCOUNTS = 2;

interface ExistingCreativeProps {
  onCreateNew: () => void;
  onCreativeSelected?: (info: { sourceName: string; excludedPlacements: string[] }) => void;
}

const ExistingCreativeComponent = ({ onCreateNew, onCreativeSelected }: ExistingCreativeProps) => {
  const { adItem } = useAdItemDetails();
  const { isEditMode } = useCreativeFormContext();
  const { setValues, setErrors, setTouched, values } = useFormikContext<UnifiedCreativeFormInput>();
  const dspChannelsService = useMemo(() => new DSPChannelsService(), []);
  const { data: dspChannelsData } = useSWR(
    { key: 'creative-dsp-channels' },
    () => dspChannelsService.getDSPChannels({ page: 1, pageSize: 30, filters: {}, sort: '' }, { silent: true }),
    { revalidateOnFocus: false },
  );
  const dspChannelsCatalog = useMemo(() => (dspChannelsData?.content as DspChannel[]) ?? [], [dspChannelsData]);
  const unifiedCreativeService = useMemo(() => new UnifiedCreativeService(), []);

  const creativeAdTypes: string[] = useMemo(
    () =>
      isEditMode
        ? values.adType
          ? [values.adType]
          : []
        : ((adItem?.adTypes as string[] | undefined) ?? []).filter(Boolean),
    [isEditMode, values.adType, adItem?.adTypes],
  );
  const adItemChannelCodes = useMemo(
    () => (adItem?.adAccounts ?? []).map((a: AdAccount | null) => a?.dspCode).filter((x): x is string => Boolean(x)),
    [adItem?.adAccounts],
  );

  const [filterState, setFilterState] = useState(() => ({
    pageNo: 1,
    pageSize: 10,
    search: '',
    adTypes: creativeAdTypes,
    channelCodes: adItemChannelCodes,
    resetKey: 0,
  }));
  const [selectedLibraryId, setSelectedLibraryId] = useState(values.sourceId ?? null);

  useEffect(() => {
    setFilterState(prev => ({ ...prev, adTypes: creativeAdTypes }));
  }, [creativeAdTypes]);

  useEffect(() => {
    setFilterState(prev => ({ ...prev, channelCodes: adItemChannelCodes }));
  }, [adItemChannelCodes]);

  const { data: creativeData, isLoading } = useSWR(
    { key: 'unified-creative-list', filterState, creativeAdTypes, adItemChannelCodes },
    payload => {
      return unifiedCreativeService.getFavoriteUnifiedCreatives(
        {
          page: Number(payload.filterState.pageNo),
          pageSize: Number(payload.filterState.pageSize),
          filters: {
            isFavorite: true,
            ...(payload.filterState.adTypes.length && { adTypes: payload.filterState.adTypes }),
            ...(payload.filterState.channelCodes.length && { channelCodes: payload.filterState.channelCodes }),
            search: payload.filterState.search,
          },
          sort: '-updatedAt',
        },
        { silent: true },
      );
    },
  );

  const handleFormFill = async (data: UnifiedCreative) => {
    const iValues = await getUnifiedCreativeInitialValues(data, { adItem });
    setErrors({});
    setTouched({});
    void setValues({ ...iValues, sourceId: data.libraryId ?? undefined });
    setSelectedLibraryId(data.libraryId ?? null);
    const availablePlacementIds = new Set(
      (adItem?.inventory?.placements ?? []).map(placement => String(placement.groupId ?? '').trim()).filter(Boolean),
    );
    const excludedPlacements = (data.placementAssets ?? [])
      .filter(placementAsset => {
        const id = String(placementAsset?.placementId ?? placementAsset?.placementId ?? '').trim();
        return id && !availablePlacementIds.has(id);
      })
      .map(placementAsset => String(placementAsset?.placementName ?? placementAsset?.placementId ?? '').trim())
      .filter(Boolean);

    onCreativeSelected?.({ sourceName: data.name ?? '', excludedPlacements });
  };

  const handleFilterChange = useCallback(
    (key: string, value: any) => {
      setFilterState(prev => {
        let processed;
        if (key === 'channelCodes' || key === 'adTypes') {
          processed = Array.isArray(value)
            ? value.map(v => (typeof v === 'object' && v !== null ? v.value : v)).filter(Boolean)
            : [];
          // Never allow empty — restore to base values and force PriorityFilters remount
          if (processed.length === 0) {
            const base = key === 'adTypes' ? creativeAdTypes : adItemChannelCodes;
            return { ...prev, [key]: base, pageNo: 1, resetKey: prev.resetKey + 1 };
          }
        } else {
          const raw = typeof value === 'object' && value !== null ? value.value : value;
          processed = raw || '';
        }
        return { ...prev, [key]: processed, pageNo: 1 };
      });
    },
    [isEditMode, creativeAdTypes, adItemChannelCodes],
  );

  return (
    <div className={styles.existing_creative_container}>
      <div className={styles.warningMessage}>
        <BookmarkCheck size={16} color={carterColors['green-700']} />
        <Typography variant="caption-regular" color={carterColors['text-900']}>
          <b>Only favorites are shown here.</b> These are creatives you or your team explicitly saved as favorites. To
          make a creative available here, tick "Save as favourite when creating it.
        </Typography>
      </div>
      <div className={styles.existing_creative_wrapper}>
        <div className={styles.filters_container}>
          <div className={styles.filters_wrapper}>
            <div className={styles.search_grow}>
              <SearchInput
                key="search-fav-creatives"
                placeholder="Search favorites or source campaign..."
                onSearch={search => setFilterState(prev => ({ ...prev, search, pageNo: 1 }))}
              />
            </div>
            <div onClick={e => e.preventDefault()}>
              <PriorityFilters
                key={`adTypes-${filterState.adTypes}-${filterState.resetKey}`}
                mode="multiple"
                placeholder="Ad Types"
                initialValue={filterState.adTypes.map((code: string) => ({ label: code, value: code }))}
                options={creativeAdTypes.map(t => ({ label: t, value: t }))}
                onChange={val => handleFilterChange('adTypes', val)}
              />
            </div>
            <div onClick={e => e.preventDefault()}>
              <PriorityFilters
                key={`channelCodes-${filterState.channelCodes.join(',')}-${filterState.resetKey}`}
                mode="multiple"
                placeholder="Channels"
                fallback="All"
                initialValue={filterState.channelCodes.map((code: string) => ({ label: code, value: code }))}
                options={
                  adItem?.adAccounts?.filter(Boolean).map(a => ({
                    label: a?.dspCode || '',
                    value: a?.dspCode || '',
                  })) ?? []
                }
                onChange={val => handleFilterChange('channelCodes', val)}
              />
            </div>
          </div>

          <Typography variant="caption-regular" color={carterColors['text-500']}>
            {creativeData?.totalCount} favorites available
          </Typography>
        </div>
        {isLoading ? (
          <div className={styles.creative_container}>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className={styles.creative_row_skeleton}>
                <Skeleton variant="rounded" className={styles.skeleton_media} />
                <div className={styles.creative_info}>
                  <Skeleton variant="rounded" className={styles.skeleton_title} />
                  <Skeleton variant="rounded" className={styles.skeleton_meta} />
                </div>
                <div className={styles.creative_accounts}>
                  <Skeleton variant="circular" className={styles.skeleton_account} />
                  <Skeleton variant="circular" className={styles.skeleton_account} />
                </div>
              </div>
            ))}
          </div>
        ) : creativeData && creativeData.content?.length === 0 ? (
          <div className={styles.empty_state}>
            <BookmarkPlus size={32} color={carterColors['grey-400']} />
            <div className={styles.empty_state_content}>
              <Typography variant="body-semibold" color={carterColors['text-900']}>
                No favorites match your filters
              </Typography>
              <Typography variant="caption-regular" color={carterColors['text-500']}>
                Try a different ad type or clear the channel filter.
              </Typography>
              <div className={styles.empty_state_actions}>
                <Button
                  size="small"
                  variant="secondary"
                  label="Clear filters"
                  onClick={() =>
                    setFilterState(prev => ({
                      ...prev,
                      search: '',
                      adTypes: creativeAdTypes,
                      channelCodes: adItemChannelCodes,
                      pageNo: 1,
                      resetKey: prev.resetKey + 1,
                    }))
                  }
                />
                <Button size="small" variant="primary" label="Create new Instead" onClick={onCreateNew} />
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className={styles.creative_container}>
              {creativeData?.content?.map(data => {
                const creativeChannels = (data?.dspChannels ?? [])
                  .filter((code): code is string => Boolean(code))
                  .map(code => ({ code, catalogEntry: dspChannelsCatalog.find(ch => ch.code === code) }));
                const visibleChannels = creativeChannels.slice(0, MAX_VISIBLE_ACCOUNTS);
                const overflowChannels = creativeChannels.slice(MAX_VISIBLE_ACCOUNTS);
                const overflowCount = overflowChannels.length;
                return (
                  <div
                    key={data?.id}
                    className={`${styles.creative_row_container}${
                      selectedLibraryId === data?.libraryId ? ` ${styles.creative_row_selected}` : ''
                    }`}
                    onClick={() => handleFormFill(data as UnifiedCreative)}
                  >
                    <div className={styles.creative_media}>
                      <div className={styles.creative_media_placeholder}>
                        {AD_TYPE_ICON[String(data?.type).toUpperCase()] ?? <ImageIcon size={20} color="#fff" />}
                      </div>
                    </div>

                    <div className={styles.creative_info}>
                      <Typography variant="body-semibold" color={carterColors['text-900']}>
                        {data?.name}
                      </Typography>
                      <div className={styles.creative_meta}>
                        {data?.type && (
                          <Typography variant="caption-regular" color={carterColors['text-500']}>
                            {data?.type}
                          </Typography>
                        )}
                        {adItem?.advertiserName && (
                          <>
                            <span className={styles.meta_dot}>·</span>
                            <Typography variant="caption-regular" color={carterColors['text-500']}>
                              {adItem.advertiserName}
                            </Typography>
                          </>
                        )}
                        {data?.createdAt && (
                          <>
                            <span className={styles.meta_dot}>·</span>
                            <Typography variant="caption-regular" color={carterColors['text-500']}>
                              {formatDaysAgo(data?.createdAt)}
                            </Typography>
                          </>
                        )}
                      </div>
                    </div>

                    <div className={styles.creative_accounts}>
                      {visibleChannels.map(({ code, catalogEntry }) =>
                        catalogEntry?.logoUrl ? (
                          <img
                            key={code}
                            src={catalogEntry.logoUrl}
                            alt={catalogEntry.name ?? code}
                            className={styles.account_icon}
                            title={catalogEntry.name ?? code}
                          />
                        ) : (
                          <div key={code} className={styles.account_icon_fallback} title={catalogEntry?.name ?? code}>
                            <Typography variant="caption-regular">
                              {(catalogEntry?.name ?? code).charAt(0).toUpperCase()}
                            </Typography>
                          </div>
                        ),
                      )}
                      {overflowCount > 0 && (
                        <div className={styles.account_icon_fallback}>
                          <Typography variant="caption-regular">+{overflowCount}</Typography>
                          <div className={styles.overflow_tooltip}>
                            {overflowChannels.map(({ code, catalogEntry }) => (
                              <div key={code} className={styles.overflow_tooltip_item}>
                                {catalogEntry?.logoUrl ? (
                                  <img
                                    src={catalogEntry.logoUrl}
                                    alt={catalogEntry.name ?? code}
                                    className={styles.overflow_tooltip_icon}
                                  />
                                ) : (
                                  <div className={styles.account_icon_fallback}>
                                    <Typography variant="caption-regular">
                                      {(catalogEntry?.name ?? code).charAt(0).toUpperCase()}
                                    </Typography>
                                  </div>
                                )}
                                <Typography variant="caption-regular" color={carterColors['text-900']}>
                                  {toTitleCase(catalogEntry?.name ?? code)}
                                </Typography>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {(creativeData?.totalCount ?? 0) > filterState.pageSize && (
              <div className={styles.pagination_row}>
                <div className={styles.pagination_controls}>
                  <button
                    type="button"
                    className={styles.pagination_btn}
                    disabled={filterState.pageNo <= 1}
                    onClick={() => setFilterState(prev => ({ ...prev, pageNo: prev.pageNo - 1 }))}
                  >
                    <ChevronLeft size={32} />
                  </button>
                  <button
                    type="button"
                    className={styles.pagination_btn}
                    disabled={filterState.pageNo >= Math.ceil((creativeData?.totalCount ?? 0) / filterState.pageSize)}
                    onClick={() => setFilterState(prev => ({ ...prev, pageNo: prev.pageNo + 1 }))}
                  >
                    <ChevronRight size={32} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ExistingCreativeComponent;
