import React, { useCallback, useMemo, useState } from 'react';
import { Check, Trash2 } from 'lucide-react';
import { useFormikContext } from 'formik';
import {
  Button,
  CarterCheckbox,
  CarterInput,
  CarterSwitch,
  CarterTabs,
  CarterTabType,
  Chip,
  Typography,
  carterColors,
} from 'shyftlabs-dsl';
import {
  DEFAULT_AUDIENCE_UI,
  useAudienceMatch,
} from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form.helper';
import {
  AudienceUiState,
  UnifiedAdItemFormInput,
} from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form-types';
import useSocialChannels from '@/contexts/social-channels/social-channels.hook';
import {
  formatAudienceCpm,
  formatAudienceScore,
  formatAudienceSize,
  formatSelectedAudienceSummary,
  getChannelEmptyDetail,
  InterestChannelMatchStatus,
  mapMatchStatus,
} from '@/modules/social-campaign-forms/common/unified-audience-selector/interest-profile-audience.helper';
import {
  FirstPartyAudienceListItem,
  FirstPartyCohortFormValue,
  FirstPartyDisplayChannel,
  toFirstPartyCohortFormValue,
  toFirstPartyDisplayChannels,
} from '@/modules/social-campaign-forms/common/unified-audience-selector/first-party-audience.helper';
import styles from './unified-audience-selector.module.scss';

function renderChannelIcons(channels?: FirstPartyDisplayChannel[]) {
  return (
    <div className={styles.row_channels}>
      {(channels ?? []).slice(0, 8).map(ch =>
        ch.logoUrl ? (
          <img key={ch.id} src={ch.logoUrl} alt="" className={styles.channel_icon} />
        ) : null,
      )}
    </div>
  );
}

type FirstPartyTabProps = {
  cohortList: Array<FirstPartyAudienceListItem>;
  isLoadingCohorts: boolean;
  handleCohortSearch: (search?: string) => void;
  onCohortListScroll: (e: React.UIEvent<HTMLDivElement>) => void;
  disabled: boolean;
  firstPartyCohorts: Array<FirstPartyCohortFormValue>;
  onToggleCohort: (cohort: FirstPartyAudienceListItem) => void;
};

const FirstPartyAudienceTab: React.FC<FirstPartyTabProps> = ({
  cohortList,
  isLoadingCohorts,
  handleCohortSearch,
  onCohortListScroll,
  disabled,
  firstPartyCohorts,
  onToggleCohort,
}) => (
  <div className={styles.tab_panel}>
    <CarterInput
      className={styles.search}
      placeholder="Search for segments"
      disabled={disabled}
      onChange={e => handleCohortSearch(e.target.value || undefined)}
    />
    <div className={styles.list} onScroll={onCohortListScroll}>
      {isLoadingCohorts && cohortList.length === 0 ? (
        <Typography variant="body-regular" color={carterColors['text-600']}>
          Loading…
        </Typography>
      ) : (
        cohortList.map(cohort => {
          const selected = firstPartyCohorts.some(c => c.audiexCohortId === cohort.audiexCohortId);
          return (
            <button
              key={cohort.audiexCohortId}
              type="button"
              className={`${styles.row} ${selected ? styles.row_selected : ''}`}
              onClick={() => onToggleCohort(cohort)}
              disabled={disabled}
            >
              <span className={`${styles.select_mark} ${selected ? styles.select_mark_on : styles.select_mark_off}`}>
                {selected ? <Check size={14} strokeWidth={3} /> : null}
              </span>
              <div className={styles.row_body}>
                <div className={styles.row_title_row}>
                  <Typography variant="body-semibold" color={carterColors['text-900']}>
                    {cohort.cohortName}
                  </Typography>
                </div>
                {renderChannelIcons(cohort.channels)}
              </div>
            </button>
          );
        })
      )}
    </div>
    <div className={styles.full_width_action}>
      <Button variant="secondary" label="Add New Audience" disabled />
    </div>
  </div>
);

type InterestTabProps = {
  audienceUi: AudienceUiState;
  patchAudienceUi: (patch: Partial<AudienceUiState>) => void;
  buildInterestAudience: () => void;
  disabled: boolean;
};

const InterestProfileAudienceTab: React.FC<InterestTabProps> = ({
  audienceUi,
  patchAudienceUi,
  buildInterestAudience,
  disabled,
}) => (
  <div className={styles.tab_panel}>
    <div className={styles.interest_sections}>
      <Typography variant="body-semibold" color={carterColors['text-900']}>
        Ideal Customer Profile
      </Typography>
      <Typography variant="body-regular" color={carterColors['text-600']}>
        Describe your ideal customer — we map this to built-in channel audiences automatically.
      </Typography>
      <textarea
        className={styles.textarea}
        placeholder="e.g. Young professionals passionate about fitness who shop online frequently and spend on premium athletic gear."
        value={audienceUi.idealCustomerProfile}
        disabled={disabled}
        onChange={e => patchAudienceUi({ idealCustomerProfile: e.target.value })}
      />
    </div>
    <div className={styles.interest_sections}>
      <Typography variant="body-semibold" color={carterColors['text-900']}>
        Purchase Intent
      </Typography>
      <Typography variant="body-regular" color={carterColors['text-600']}>
        Only options mapped to real native channel audiences shown.
      </Typography>
      <div className={styles.purchase_card}>
        <div className={styles.purchase_card_text}>
          <Typography variant="body-semibold" color={carterColors['text-900']}>
            Target users ready to buy
          </Typography>
          <Typography variant="caption-regular" color={carterColors['text-600']}>
            Activates in-market + purchase intent on Meta, Snap, Yahoo DSP natively.
          </Typography>
        </div>
        <div className={styles.purchase_switch}>
          <CarterSwitch
            id="audience-purchase-intent"
            label={'' as unknown as string}
            name="audience-purchase-intent"
            size="small"
            checked={audienceUi.purchaseIntentEnabled}
            disabled={disabled}
            onChange={e => patchAudienceUi({ purchaseIntentEnabled: e.target.checked })}
          />
        </div>
      </div>
    </div>
    <div className={styles.full_width_action}>
      <Button
        variant="primary"
        label={audienceUi.interestAudienceActive ? 'Rebuild interest audience' : 'Build interest audience'}
        disabled={disabled || !audienceUi.idealCustomerProfile.trim()}
        onClick={buildInterestAudience}
      />
    </div>
  </div>
);

export interface UnifiedAudienceSelectorProps {
  cohortList: Array<FirstPartyAudienceListItem>;
  isLoadingCohorts: boolean;
  handleCohortSearch: (search?: string) => void;
  handleCohortScroll: () => void;
  disabled?: boolean;
  /** When true, auto-optimize budget cannot be changed (e.g. ad item already on a published media plan). */
  isAutoOptimizeLocked?: boolean;
}

type Segment = { kind: 'interest' } | { kind: 'cohort'; audiexCohortId: string };

const AUDIENCE_TAB_FIRST_PARTY = '1st party';
const AUDIENCE_TAB_INTEREST = 'Interest Profile';

const UnifiedAudienceSelector: React.FC<UnifiedAudienceSelectorProps> = ({
  cohortList,
  isLoadingCohorts,
  handleCohortSearch,
  handleCohortScroll,
  disabled = false,
  isAutoOptimizeLocked = false,
}) => {
  const { values, setFieldValue } = useFormikContext<UnifiedAdItemFormInput>();
  const { seats } = useSocialChannels();
  const { fetchAudienceMatch } = useAudienceMatch();
  const [activeAudienceTab, setActiveAudienceTab] = useState<string>(AUDIENCE_TAB_FIRST_PARTY);

  const audienceUi: AudienceUiState = useMemo(
    () => ({
      ...DEFAULT_AUDIENCE_UI,
      ...values.audienceUi,
    }),
    [values.audienceUi],
  );

  const firstPartyCohorts = values.firstPartyCohorts ?? [];

  const onCohortListScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      const el = e.currentTarget;
      const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 100;
      if (nearBottom) {
        handleCohortScroll();
      }
    },
    [handleCohortScroll],
  );

  const patchAudienceUi = useCallback(
    (patch: Partial<AudienceUiState>) => {
      setFieldValue('audienceUi', {
        ...DEFAULT_AUDIENCE_UI,
        ...values.audienceUi,
        ...patch,
      });
    },
    [setFieldValue, values.audienceUi],
  );

  const toggleCohortRow = useCallback(
    (cohort: FirstPartyAudienceListItem) => {
      if (disabled) return;
      const exists = firstPartyCohorts.some(c => c.audiexCohortId === cohort.audiexCohortId);
      const nextCohorts = exists
        ? firstPartyCohorts.filter(c => c.audiexCohortId !== cohort.audiexCohortId)
        : [...firstPartyCohorts, toFirstPartyCohortFormValue(cohort)];
      setFieldValue('firstPartyCohorts', nextCohorts);
    },
    [disabled, firstPartyCohorts, setFieldValue],
  );

  const removeCohortCard = useCallback(
    (audiexCohortId: string) => {
      if (disabled) return;
      const nextCohorts = firstPartyCohorts.filter(c => c.audiexCohortId !== audiexCohortId);
      setFieldValue('firstPartyCohorts', nextCohorts);
    },
    [disabled, firstPartyCohorts, setFieldValue],
  );

  const removeInterestCard = useCallback(() => {
    if (disabled) return;
    patchAudienceUi({
      interestAudienceActive: false,
      interestChannelMatches: [],
    });
    setFieldValue('autoOptimizeCohort', false);
  }, [disabled, patchAudienceUi, setFieldValue]);

  const resolveChannelLogo = useCallback(
    (channelCode: string, channelLogo?: string | null) => {
      if (channelLogo) return channelLogo;
      const seat = seats.find(s => s.channelCode?.toUpperCase() === channelCode.toUpperCase());
      return seat?.logoUrl ?? undefined;
    },
    [seats],
  );

  const buildInterestAudience = useCallback(async () => {
    if (disabled) return;
    if (!audienceUi.idealCustomerProfile.trim()) return;

    const matches = await fetchAudienceMatch({
      brief: audienceUi.idealCustomerProfile,
      adAccounts: values.adAccounts ?? [],
    });
    if (!matches) return;

    const wasInactive = !audienceUi.interestAudienceActive;
    patchAudienceUi({
      interestChannelMatches: matches,
      interestAudienceActive: true,
    });
    if (wasInactive) {
      setFieldValue('autoOptimizeCohort', true);
    }
  }, [
    disabled,
    audienceUi.idealCustomerProfile,
    audienceUi.interestAudienceActive,
    patchAudienceUi,
    fetchAudienceMatch,
    values.adAccounts,
    setFieldValue,
  ]);

  const interestChannelRows = audienceUi.interestChannelMatches ?? [];

  const allInterests = useMemo(
    () => interestChannelRows.flatMap(row => row.interests),
    [interestChannelRows],
  );

  const selectedInterestCount = useMemo(
    () => allInterests.filter(interest => interest.selected).length,
    [allInterests],
  );

  const allInterestsSelected = allInterests.length > 0 && selectedInterestCount === allInterests.length;
  const someInterestsSelected = selectedInterestCount > 0 && !allInterestsSelected;

  const toggleInterestSelection = useCallback(
    (channelCode: string, interestId: string, checked: boolean) => {
      if (disabled) return;
      const nextRows = interestChannelRows.map(row => {
        if (row.channelCode !== channelCode) return row;
        return {
          ...row,
          interests: row.interests.map(interest =>
            interest.id === interestId ? { ...interest, selected: checked } : interest,
          ),
        };
      });
      patchAudienceUi({ interestChannelMatches: nextRows });
    },
    [disabled, interestChannelRows, patchAudienceUi],
  );

  const toggleAllInterests = useCallback(
    (checked: boolean) => {
      if (disabled) return;
      const nextRows = interestChannelRows.map(row => ({
        ...row,
        interests: row.interests.map(interest => ({ ...interest, selected: checked })),
      }));
      patchAudienceUi({ interestChannelMatches: nextRows });
    },
    [disabled, interestChannelRows, patchAudienceUi],
  );

  const resolveCohort = useCallback(
    (audiexCohortId: string): FirstPartyAudienceListItem | undefined =>
      cohortList.find(c => c.audiexCohortId === audiexCohortId),
    [cohortList],
  );

  const resolveCohortChannels = useCallback(
    (audiexCohortId: string): FirstPartyDisplayChannel[] => {
      const fromList = resolveCohort(audiexCohortId);
      if (fromList) {
        return toFirstPartyDisplayChannels(fromList);
      }
      const saved = firstPartyCohorts.find(c => c.audiexCohortId === audiexCohortId);
      return toFirstPartyDisplayChannels(saved);
    },
    [resolveCohort, firstPartyCohorts],
  );

  const segments: Segment[] = useMemo(() => {
    const out: Segment[] = [];
    if (audienceUi.interestAudienceActive) {
      out.push({ kind: 'interest' });
    }
    firstPartyCohorts.forEach(c => out.push({ kind: 'cohort', audiexCohortId: c.audiexCohortId }));
    return out;
  }, [audienceUi.interestAudienceActive, firstPartyCohorts]);

  const audienceTabs: CarterTabType[] = useMemo(
    () => [
      {
        title: AUDIENCE_TAB_FIRST_PARTY,
        component: FirstPartyAudienceTab,
        additionalData: {
          cohortList,
          isLoadingCohorts,
          handleCohortSearch,
          onCohortListScroll,
          disabled,
          firstPartyCohorts,
          onToggleCohort: toggleCohortRow,
        },
      },
      {
        title: AUDIENCE_TAB_INTEREST,
        component: InterestProfileAudienceTab,
        additionalData: {
          audienceUi,
          patchAudienceUi,
          buildInterestAudience,
          disabled,
        },
      },
    ],
    [
      cohortList,
      isLoadingCohorts,
      handleCohortSearch,
      onCohortListScroll,
      disabled,
      firstPartyCohorts,
      toggleCohortRow,
      audienceUi,
      patchAudienceUi,
      buildInterestAudience,
    ],
  );

  const renderStatusLabel = (status: InterestChannelMatchStatus | null) => {
    if (!status) {
      return null;
    }
    if (status === 'matched') {
      return (
        <span className={styles.status_matched}>
          <Typography variant="caption-semibold" color={carterColors['green-700']}>
            Matched
          </Typography>
        </span>
      );
    }
    if (status === 'partial') {
      return (
        <span className={styles.status_partial}>
          <Typography variant="caption-semibold" color={carterColors['orange-700']}>
            Partial
          </Typography>
        </span>
      );
    }
    return (
      <span className={styles.status_none}>
        <Typography variant="caption-semibold" color={carterColors['text-500']}>
          No match
        </Typography>
      </span>
    );
  };

  return (
    <div className={styles.root}>
      <div className={styles.left}>
        <div className={styles.left_header}>
          <Typography variant="body-semibold" color={carterColors['text-900']}>
            Add audience
          </Typography>
          <Typography variant="caption-regular" color={carterColors['text-600']}>
            Build targeting from left, configure right.
          </Typography>
        </div>
        <div className={styles.tab_wrap}>
          <CarterTabs
            className={styles.audience_tabs}
            tabs={audienceTabs}
            noPadding
            variant="pill"
            activeTab={activeAudienceTab}
            onChange={setActiveAudienceTab}
          />
        </div>
      </div>

      <div className={styles.right}>
        {segments.length === 0 ? (
          <div className={styles.empty_canvas}>
            <Typography variant="body-regular" color={carterColors['text-600']}>
              Select audiences from the left or build an interest profile.
            </Typography>
          </div>
        ) : (
          <div className={styles.canvas_inner}>
            {segments.map(seg => (
              <div key={seg.kind === 'cohort' ? `c-${seg.audiexCohortId}` : 'interest'}>
                <div className={styles.card}>
                  {seg.kind === 'interest' ? (
                    <>
                      <div className={`${styles.card_head} ${styles.interest_card_head}`}>
                        <div className={`${styles.card_title_block} ${styles.interest_card_title_block}`}>
                          <Typography variant="body-semibold" color={carterColors['text-900']}>
                            Interest profile audience
                          </Typography>
                          <Typography variant="caption-regular" color={carterColors['text-600']}>
                            Channel-matched interest audience
                          </Typography>
                        </div>
                        <div className={styles.tag_row}>
                          <Chip label="Interest" />
                          <CarterCheckbox
                            checked={allInterestsSelected}
                            indeterminate={someInterestsSelected}
                            disabled={disabled || allInterests.length === 0}
                            onChange={e => toggleAllInterests(e.target.checked)}
                          />
                          <button
                            type="button"
                            aria-label="Remove interest audience"
                            disabled={disabled}
                            onClick={removeInterestCard}
                            className={styles.icon_button}
                          >
                            <Trash2 size={18} color={carterColors['text-600']} />
                          </button>
                        </div>
                      </div>
                      <div
                        className={`${styles.optimize_card} ${isAutoOptimizeLocked ? styles.optimize_card_locked : ''}`}
                      >
                        <div className={styles.optimize_card_text}>
                          <Typography variant="body-semibold" color={carterColors['text-900']}>
                            Auto-optimize budget
                          </Typography>
                          <Typography variant="caption-regular" color={carterColors['text-600']}>
                            Split cohorts into ad items below, then let the system shift spend toward the
                            best-performing ad items automatically.
                          </Typography>
                          {isAutoOptimizeLocked ? (
                            <Typography variant="caption-regular" color={carterColors['text-500']}>
                              Locked after media plan publish — channel ad items have been created.
                            </Typography>
                          ) : null}
                        </div>
                        <div className={styles.optimize_switch}>
                          <CarterSwitch
                            id="auto-optimize-cohort"
                            label={'' as unknown as string}
                            name="autoOptimizeCohort"
                            size="small"
                            checked={Boolean(values.autoOptimizeCohort)}
                            disabled={disabled || isAutoOptimizeLocked}
                            onChange={e => setFieldValue('autoOptimizeCohort', e.target.checked)}
                          />
                        </div>
                      </div>
                      <div className={styles.interest_rows}>
                        {interestChannelRows.map(row => {
                          const logoUrl = resolveChannelLogo(row.channelCode, row.channelLogo);
                          const selectedSummary = formatSelectedAudienceSummary(row.interests);
                          const cohortCount = row.interests.length;
                          const emptyDetail = getChannelEmptyDetail(row.interests);

                          return (
                            <div key={row.channelCode} className={styles.interest_channel_section}>
                              <div className={styles.interest_channel_header}>
                                <div className={styles.interest_channel_header_left}>
                                  {logoUrl ? (
                                    <img src={logoUrl} alt="" className={styles.interest_channel_logo} />
                                  ) : null}
                                  <Typography variant="body-semibold" color={carterColors['text-900']}>
                                    {row.displayName}
                                  </Typography>
                                  {cohortCount > 0 && (
                                    <Typography variant="caption-regular" color={carterColors['text-600']}>
                                      {cohortCount} cohort{cohortCount !== 1 ? 's' : ''}
                                    </Typography>
                                  )}
                                </div>
                                <div className={styles.interest_channel_stats}>
                                  {emptyDetail ? (
                                    <Typography variant="caption-regular" color={carterColors['text-600']}>
                                      {emptyDetail}
                                    </Typography>
                                  ) : null}
                                  {selectedSummary ? (
                                    <Typography variant="caption-regular" color={carterColors['text-600']}>
                                      {selectedSummary}
                                    </Typography>
                                  ) : null}
                                </div>
                              </div>
                              {row.interests.length > 0 ? (
                                <div className={styles.interest_item_list}>
                                  {row.interests.map(interest => {
                                    const interestStatus = mapMatchStatus(interest.matchStatus);
                                    const scoreLabel = formatAudienceScore(interest.score);
                                    const audienceSizeLabel = formatAudienceSize(
                                      interest.audienceSize != null ? Number(interest.audienceSize) : null,
                                    );
                                    const cpmLabel = formatAudienceCpm(interest.cpm);

                                    return (
                                      <div key={interest.id} className={styles.interest_item_row}>
                                        <div className={styles.interest_item_main}>
                                          <Typography variant="body-semibold" color={carterColors['text-900']}>
                                            {interest.name}
                                          </Typography>
                                          {scoreLabel ? (
                                            <span className={styles.interest_item_score}>
                                              <Typography variant="caption-regular" color={carterColors['text-600']}>
                                                {scoreLabel}
                                              </Typography>
                                            </span>
                                          ) : null}
                                        </div>
                                        <div className={styles.interest_item_metrics}>
                                          {audienceSizeLabel ? (
                                            <Typography variant="caption-regular" color={carterColors['text-600']}>
                                              {audienceSizeLabel}
                                            </Typography>
                                          ) : null}
                                          {cpmLabel ? (
                                            <Typography variant="caption-regular" color={carterColors['text-600']}>
                                              {cpmLabel}
                                            </Typography>
                                          ) : null}
                                          {renderStatusLabel(interestStatus)}
                                          <CarterCheckbox
                                            checked={interest.selected}
                                            disabled={disabled}
                                            onChange={e =>
                                              toggleInterestSelection(row.channelCode, interest.id!, e.target.checked)
                                            }
                                          />
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : null}
                            </div>
                          );
                        })}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className={styles.card_head}>
                        <div className={styles.card_title_block}>
                          <div className={styles.card_title_block_left}>
                            <Typography variant="body-semibold" color={carterColors['text-900']}>
                              {resolveCohort(seg.audiexCohortId)?.cohortName ??
                                firstPartyCohorts.find(x => x.audiexCohortId === seg.audiexCohortId)?.cohortName ??
                                'Audience'}
                            </Typography>
                          </div>
                          {renderChannelIcons(resolveCohortChannels(seg.audiexCohortId))}
                        </div>
                        <div className={styles.tag_row}>
                          <Chip label="1st Party" />
                          <button
                            type="button"
                            aria-label="Remove audience"
                            disabled={disabled}
                            onClick={() => removeCohortCard(seg.audiexCohortId)}
                            className={styles.icon_button}
                          >
                            <Trash2 size={18} color={carterColors['text-600']} />
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default UnifiedAudienceSelector;
