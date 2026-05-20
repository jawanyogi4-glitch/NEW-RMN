import React, { useCallback, useMemo, useState } from 'react';
import { Check, Trash2 } from 'lucide-react';
import { useFormikContext } from 'formik';
import {
  Button,
  ButtonGroup,
  CarterInput,
  CarterSwitch,
  CarterTabs,
  CarterTabType,
  Chip,
  Typography,
  carterColors,
} from 'shyftlabs-dsl';
import { OffsiteCohort } from 'types';
import { formatNumberWithSuffix } from '@/common/helpers';
import {
  DEFAULT_AUDIENCE_UI,
  resizeAudienceSegmentOperators,
  useAudienceMatch,
} from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form.helper';
import { AudienceUiState, UnifiedAdItemFormInput } from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form-types';
import useSocialChannels from '@/contexts/social-channels/social-channels.hook';
import styles from './unified-audience-selector.module.scss';

function simpleHash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i += 1) {
    h = (h * 31 + s.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function placeholderUserCountLabel(cohortId: number | string): string {
  const n = 5000 + (simpleHash(String(cohortId)) % 15000);
  return formatNumberWithSuffix(n, 1).toLowerCase();
}

function renderChannelIcons(channels?: OffsiteCohort['channels']) {
  return (
    <div className={styles.row_channels}>
      {(channels ?? []).slice(0, 8).map(ch => (
        <img key={ch.id} src={ch.logoUrl} alt="" className={styles.channel_icon} />
      ))}
    </div>
  );
}

type FirstPartyTabProps = {
  cohortList: Array<OffsiteCohort>;
  isLoadingCohorts: boolean;
  handleCohortSearch: (search?: string) => void;
  onCohortListScroll: (e: React.UIEvent<HTMLDivElement>) => void;
  disabled: boolean;
  cohorts: Array<{ id: number; name: string }>;
  onToggleCohort: (cohort: OffsiteCohort) => void;
};

const FirstPartyAudienceTab: React.FC<FirstPartyTabProps> = ({
  cohortList,
  isLoadingCohorts,
  handleCohortSearch,
  onCohortListScroll,
  disabled,
  cohorts,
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
          const selected = cohorts.some(c => c.id === Number(cohort.id));
          return (
            <button
              key={cohort.id}
              type="button"
              className={`${styles.row} ${selected ? styles.row_selected : ''}`}
              onClick={() => onToggleCohort(cohort)}
              disabled={disabled}
            >
              <span
                className={`${styles.select_mark} ${selected ? styles.select_mark_on : styles.select_mark_off}`}
              >
                {selected ? <Check size={14} strokeWidth={3} /> : null}
              </span>
              <div className={styles.row_body}>
                <div className={styles.row_title_row}>
                  <Typography variant="body-semibold" color={carterColors['text-900']}>
                    {cohort.name}
                  </Typography>
                  <span className={styles.count}>{placeholderUserCountLabel(cohort.id)} users</span>
                </div>
                {renderChannelIcons(cohort.channels ?? undefined)}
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
  cohortList: Array<OffsiteCohort>;
  isLoadingCohorts: boolean;
  handleCohortSearch: (search?: string) => void;
  handleCohortScroll: () => void;
  disabled?: boolean;
}

type Segment = { kind: 'interest' } | { kind: 'cohort'; cohortId: number };

const AUDIENCE_TAB_FIRST_PARTY = '1st party';
const AUDIENCE_TAB_INTEREST = 'Interest Profile';

const UnifiedAudienceSelector: React.FC<UnifiedAudienceSelectorProps> = ({
  cohortList,
  isLoadingCohorts,
  handleCohortSearch,
  handleCohortScroll,
  disabled = false,
}) => {
  const { values, setFieldValue } = useFormikContext<UnifiedAdItemFormInput>();
  const { seats } = useSocialChannels();
  const { fetchAudienceMatch } = useAudienceMatch();
  const [activeAudienceTab, setActiveAudienceTab] = useState<string>(AUDIENCE_TAB_FIRST_PARTY);

  const selectedChannelCodes = useMemo(
    () =>
      Array.from(
        new Set(
          (values.adAccounts ?? [])
            .map(account => account?.dspCode)
            .filter((code): code is string => Boolean(code?.trim())),
        ),
      ),
    [values.adAccounts],
  );

  const audienceUi: AudienceUiState = useMemo(
    () => ({
      ...DEFAULT_AUDIENCE_UI,
      ...values.audienceUi,
    }),
    [values.audienceUi],
  );

  const cohorts = values.cohorts ?? [];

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
    (cohort: OffsiteCohort) => {
      if (disabled) return;
      const id = Number(cohort.id);
      const exists = cohorts.some(c => c.id === id);
      const nextCohorts = exists
        ? cohorts.filter(c => c.id !== id)
        : [...cohorts, { id, name: cohort.name }];
      const nextCount = (audienceUi.interestAudienceActive ? 1 : 0) + nextCohorts.length;
      setFieldValue('cohorts', nextCohorts);
      patchAudienceUi({
        segmentOperators: resizeAudienceSegmentOperators(audienceUi.segmentOperators, nextCount),
      });
    },
    [disabled, cohorts, audienceUi, setFieldValue, patchAudienceUi],
  );

  const removeCohortCard = useCallback(
    (cohortId: number) => {
      if (disabled) return;
      const nextCohorts = cohorts.filter(c => c.id !== cohortId);
      const nextCount = (audienceUi.interestAudienceActive ? 1 : 0) + nextCohorts.length;
      setFieldValue('cohorts', nextCohorts);
      patchAudienceUi({
        segmentOperators: resizeAudienceSegmentOperators(audienceUi.segmentOperators, nextCount),
      });
    },
    [disabled, cohorts, audienceUi.interestAudienceActive, audienceUi.segmentOperators, setFieldValue, patchAudienceUi],
  );

  const removeInterestCard = useCallback(() => {
    if (disabled) return;
    const nextCount = cohorts.length;
    patchAudienceUi({
      interestAudienceActive: false,
      interestChannelMatches: [],
      segmentOperators: resizeAudienceSegmentOperators(audienceUi.segmentOperators, nextCount),
    });
  }, [disabled, cohorts.length, audienceUi.segmentOperators, patchAudienceUi]);

  const resolveChannelLogo = useCallback(
    (channelName: string, channelLogo?: string | null) => {
      if (channelLogo) return channelLogo;
      const seat = seats.find(s => s.channelCode?.toUpperCase() === channelName.toUpperCase());
      return seat?.logoUrl ?? undefined;
    },
    [seats],
  );

  const buildInterestAudience = useCallback(async () => {
    if (disabled) return;
    if (!audienceUi.idealCustomerProfile.trim()) return;

    const matches = await fetchAudienceMatch({
      brief: audienceUi.idealCustomerProfile,
      channels: selectedChannelCodes,
    });
    if (!matches) return;

    const nextCount = 1 + cohorts.length;
    patchAudienceUi({
      interestChannelMatches: matches,
      interestAudienceActive: true,
      segmentOperators: resizeAudienceSegmentOperators(audienceUi.segmentOperators, nextCount),
    });
  }, [
    disabled,
    audienceUi.idealCustomerProfile,
    audienceUi.segmentOperators,
    cohorts.length,
    patchAudienceUi,
    fetchAudienceMatch,
    selectedChannelCodes,
  ]);

  const setOperatorAt = useCallback(
    (index: number, op: 'AND' | 'OR') => {
      if (disabled) return;
      const ops = [...audienceUi.segmentOperators];
      ops[index] = op;
      patchAudienceUi({ segmentOperators: ops });
    },
    [disabled, audienceUi.segmentOperators, patchAudienceUi],
  );

  const resolveCohort = useCallback(
    (id: number): OffsiteCohort | undefined => cohortList.find(c => Number(c.id) === id),
    [cohortList],
  );

  const segments: Segment[] = useMemo(() => {
    const out: Segment[] = [];
    if (audienceUi.interestAudienceActive) {
      out.push({ kind: 'interest' });
    }
    cohorts.forEach(c => out.push({ kind: 'cohort', cohortId: c.id }));
    return out;
  }, [audienceUi.interestAudienceActive, cohorts]);

  const operators = audienceUi.segmentOperators;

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
          cohorts,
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
      cohorts,
      toggleCohortRow,
      audienceUi,
      patchAudienceUi,
      buildInterestAudience,
    ],
  );

  const interestChannelRows = audienceUi.interestChannelMatches ?? [];

  const renderStatusLabel = (status: 'matched' | 'partial' | 'none') => {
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
            {segments.map((seg, idx) => (
              <div key={seg.kind === 'cohort' ? `c-${seg.cohortId}` : 'interest'}>
                {idx > 0 && operators[idx - 1] !== undefined && (
                  <div className={styles.logic_toggle}>
                    <ButtonGroup
                      key={`${idx - 1}-${operators[idx - 1]}`}
                      initialActive={operators[idx - 1] === 'OR' ? 'OR' : 'AND'}
                      buttons={[
                        {
                          label: 'AND',
                          size: 'small',
                          onClick: () => setOperatorAt(idx - 1, 'AND'),
                        },
                        {
                          label: 'OR',
                          size: 'small',
                          onClick: () => setOperatorAt(idx - 1, 'OR'),
                        },
                      ]}
                    />
                  </div>
                )}
                <div className={styles.card}>
                  {seg.kind === 'interest' ? (
                    <>
                      <div className={styles.card_head}>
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
                          <button
                            type="button"
                            aria-label="Remove interest audience"
                            disabled={disabled}
                            onClick={removeInterestCard}
                            style={{
                              background: 'none',
                              border: 'none',
                              padding: 4,
                              cursor: disabled ? 'default' : 'pointer',
                            }}
                          >
                            <Trash2 size={18} color={carterColors['text-600']} />
                          </button>
                        </div>
                      </div>
                      <div className={styles.interest_rows}>
                        {interestChannelRows.map(row => {
                          const logoUrl = resolveChannelLogo(row.channelName, row.channelLogo);
                          return (
                          <div key={row.channelName} className={styles.interest_row}>
                            <div className={styles.interest_row_top}>
                              <div className={styles.interest_row_left}>
                                {logoUrl ? (
                                  <img src={logoUrl} alt="" className={styles.interest_channel_logo} />
                                ) : null}
                                <Typography variant="body-semibold" color={carterColors['text-900']}>
                                  {row.displayName}
                                </Typography>
                                <Typography variant="body-regular" color={carterColors['text-600']}>
                                  <span className={styles.description}>{row.detail}</span>
                                </Typography>
                              </div>
                              {renderStatusLabel(row.status)}
                            </div>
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
                              {resolveCohort(seg.cohortId)?.name ??
                                cohorts.find(x => x.id === seg.cohortId)?.name ??
                                'Audience'}
                            </Typography>
                            <Typography variant="caption-regular" color={carterColors['text-600']}>
                              {placeholderUserCountLabel(seg.cohortId)} users
                            </Typography>
                            </div>
                          {renderChannelIcons(resolveCohort(seg.cohortId)?.channels ?? undefined)}
                        </div>
                        <div className={styles.tag_row}>
                          <Chip label="1st Party" />
                          <button
                            type="button"
                            aria-label="Remove audience"
                            disabled={disabled}
                            onClick={() => removeCohortCard(seg.cohortId)}
                            style={{
                              background: 'none',
                              border: 'none',
                              padding: 4,
                              cursor: disabled ? 'default' : 'pointer',
                            }}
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
