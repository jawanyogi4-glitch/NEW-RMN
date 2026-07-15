import {
  AdAccountInput,
  OffsiteAudienceInterest,
  OffsiteAudienceMatchInput,
  OffsiteAudienceMatchResponse,
  UnifiedAdItemAudienceInput,
  UnifiedAdItemAudienceInterest,
} from 'types';
import { formatNumberWithSuffix } from '@/common/helpers';
import { DSP_CHANNELS } from '@/common/constants';
import { AudienceUiState } from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form-types';
import {
  buildFirstPartyCohortsInput,
  FirstPartyCohortFormValue,
} from '@/modules/social-campaign-forms/common/unified-audience-selector/first-party-audience.helper';

export type InterestChannelMatchStatus = 'matched' | 'partial' | 'none';

export type InterestMatchItem = OffsiteAudienceInterest & {
  selected: boolean;
};

export type InterestChannelMatchRow = {
  channelCode: string;
  channelName: string;
  channelLogo?: string | null;
  displayName: string;
  status: InterestChannelMatchStatus | null;
  interests: Array<InterestMatchItem>;
};

const NO_MATCH_DETAIL = 'No native purchase intent segments';

function resolveAdAccountSeatId(account: Pick<AdAccountInput, 'seatId' | 'adAccount'>): string | null {
  const seatId = account.seatId ?? account.adAccount;
  const trimmed = seatId?.trim();
  return trimmed || null;
}

/** Builds getAudienceMatch input with per-channel seats while retaining deprecated fields. */
export function buildAudienceMatchInput(
  brief: string,
  adAccounts: Array<AdAccountInput | null | undefined>,
): OffsiteAudienceMatchInput | undefined {
  const trimmedBrief = brief.trim();
  if (!trimmedBrief) {
    return undefined;
  }

  const validAccounts = (adAccounts ?? []).filter(
    (account): account is AdAccountInput => Boolean(account?.dspCode?.trim()),
  );
  if (validAccounts.length === 0) {
    return undefined;
  }

  const channels = validAccounts.map(account => account.dspCode!.trim());
  const seats = validAccounts.map(account => ({
    dspCode: account.dspCode!.trim(),
    seatId: resolveAdAccountSeatId(account),
  }));

  return {
    brief: trimmedBrief,
    channels,
    seatId: null,
    seats,
  };
}

function isValidMetric(value?: number | null): value is number {
  return value != null && !Number.isNaN(Number(value));
}

export function formatAudienceSize(value?: number | null): string | null {
  if (!isValidMetric(value)) {
    return null;
  }
  return formatNumberWithSuffix(value, 1);
}

export function formatAudienceCpm(value?: number | null): string | null {
  if (!isValidMetric(value)) {
    return null;
  }
  return `$${formatNumberWithSuffix(value, 2)} CPM`;
}

export function formatAudienceScore(value?: number | null): string | null {
  if (!isValidMetric(value)) {
    return null;
  }
  return `score ${Number(value).toFixed(2)}`;
}

export function formatSelectedAudienceSummary(interests: Array<InterestMatchItem>): string | null {
  const hasAudienceSize = interests.some(
    interest => interest.selected && isValidMetric(interest.audienceSize != null ? Number(interest.audienceSize) : null),
  );
  if (!hasAudienceSize) {
    return null;
  }
  const selectedSize = sumSelectedAudienceSize(interests);
  const formattedSize = formatAudienceSize(selectedSize);
  return formattedSize ? `${formattedSize} selected` : null;
}

export function formatChannelCodeLabel(channelCode: string): string {
  const parts = channelCode.split('_').filter(Boolean);
  if (parts.length === 0) return channelCode;
  return parts.map(p => p.charAt(0) + p.slice(1).toLowerCase()).join(' ');
}

export function getChannelDisplayName(channelCode: string): string {
  return DSP_CHANNELS[channelCode] ?? formatChannelCodeLabel(channelCode);
}

export function mapMatchStatus(apiStatus?: string | null): InterestChannelMatchStatus | null {
  const normalized = apiStatus?.trim().toUpperCase();
  if (!normalized) {
    return null;
  }
  if (normalized.includes('PARTIAL')) return 'partial';
  if (normalized.includes('NO') && normalized.includes('MATCH')) return 'none';
  if (normalized.includes('MATCH')) return 'matched';
  return null;
}

export function sumSelectedAudienceSize(interests: Array<InterestMatchItem>): number {
  return interests.reduce((total, interest) => {
    if (!interest.selected) return total;
    const size = interest.audienceSize;
    return total + (size != null && !Number.isNaN(Number(size)) ? Number(size) : 0);
  }, 0);
}

function toInterestMatchItem(interest: OffsiteAudienceInterest, selected = true): InterestMatchItem {
  return {
    ...interest,
    selected,
  };
}

type AudienceInterestFields = {
  id?: string | null;
  catId?: string | null;
  name?: string | null;
  channel: string;
  score?: number | null;
  matchStatus?: string | null;
  cpm?: number | null;
  audienceSize?: number | null;
};

function toAudienceInterestInput(interest: AudienceInterestFields) {
  const payload: NonNullable<UnifiedAdItemAudienceInput['interests']>[number] = {
    id: interest.id!.trim(),
    catId: (interest.catId ?? interest.id)!.trim(),
    name: interest.name!.trim(),
    channel: interest.channel.trim().toUpperCase(),
  };

  if (interest.score != null && !Number.isNaN(Number(interest.score))) {
    payload.score = Number(interest.score);
  }
  if (interest.matchStatus?.trim()) {
    payload.matchStatus = interest.matchStatus.trim();
  }
  if (interest.cpm != null && !Number.isNaN(Number(interest.cpm))) {
    payload.cpm = Number(interest.cpm);
  }
  if (interest.audienceSize != null && !Number.isNaN(Number(interest.audienceSize))) {
    payload.audienceSize = Number(interest.audienceSize);
  }

  return payload;
}

function toSavedInterestFields(interest: UnifiedAdItemAudienceInterest): OffsiteAudienceInterest {
  return {
    id: interest.id,
    catId: interest.catId,
    name: interest.name,
    score: interest.score,
    matchStatus: interest.matchStatus,
    cpm: interest.cpm,
    audienceSize: interest.audienceSize,
  };
}

function resolveChannelKey(row?: OffsiteAudienceMatchResponse | null): string | undefined {
  const key = row?.channelCode ?? row?.channelName;
  return key?.trim().toUpperCase() || undefined;
}

function toInterestRow(
  channelCode: string,
  channelLogo: string | null | undefined,
  interests: Array<InterestMatchItem>,
  matchStatus?: string | null,
): InterestChannelMatchRow {
  return {
    channelCode,
    channelName: channelCode,
    channelLogo,
    displayName: getChannelDisplayName(channelCode),
    status: mapMatchStatus(matchStatus),
    interests,
  };
}

export function mergeAudienceMatchWithChannels(
  selectedChannels: string[],
  apiRows?: Array<OffsiteAudienceMatchResponse | null> | null,
): InterestChannelMatchRow[] {
  const apiByChannel = new Map<string, OffsiteAudienceMatchResponse>();
  (apiRows ?? []).forEach(row => {
    const key = resolveChannelKey(row);
    if (key && row) {
      apiByChannel.set(key, row);
    }
  });

  return selectedChannels.map(channelCode => {
    const normalized = channelCode.toUpperCase();
    const apiRow = apiByChannel.get(normalized);
    const interests = (apiRow?.interests ?? [])
      .filter((interest): interest is OffsiteAudienceInterest => interest != null)
      .map(interest => toInterestMatchItem(interest, true));
    return toInterestRow(normalized, apiRow?.channelLogo, interests, apiRow?.matchStatus);
  });
}

export function buildInterestChannelMatchesFromSavedAudience(
  interests?: Array<UnifiedAdItemAudienceInterest | null> | null,
): InterestChannelMatchRow[] {
  const byChannel = new Map<string, { channelLogo?: string | null; interests: Array<InterestMatchItem> }>();
  (interests ?? []).forEach(interest => {
    if (!interest?.channel) return;
    const channel = interest.channel.toUpperCase();
    const entry = byChannel.get(channel) ?? { channelLogo: interest.channelLogo, interests: [] };
    if (!entry.channelLogo && interest.channelLogo) {
      entry.channelLogo = interest.channelLogo;
    }
    entry.interests.push(toInterestMatchItem(toSavedInterestFields(interest), true));
    byChannel.set(channel, entry);
  });

  return Array.from(byChannel.entries()).map(([channelCode, { channelLogo, interests: channelInterests }]) =>
    toInterestRow(channelCode, channelLogo, channelInterests),
  );
}

export function getChannelEmptyDetail(interests: Array<InterestMatchItem>): string {
  return interests.length > 0 ? '' : NO_MATCH_DETAIL;
}

export function normalizeAudiencePayload(
  audience?: UnifiedAdItemAudienceInput | null,
): UnifiedAdItemAudienceInput | undefined {
  const brief = audience?.brief?.trim();
  if (!brief) {
    return undefined;
  }

  const interests = (audience?.interests ?? [])
    .filter((interest): interest is NonNullable<typeof interest> =>
      Boolean(interest?.id?.trim() && interest?.name?.trim() && interest?.channel?.trim()),
    )
    .map(interest =>
      toAudienceInterestInput({
        id: interest.id,
        catId: interest.catId,
        name: interest.name,
        channel: interest.channel!,
        score: interest.score,
        matchStatus: interest.matchStatus,
        cpm: interest.cpm,
        audienceSize: interest.audienceSize != null ? Number(interest.audienceSize) : null,
      }),
    );

  return {
    brief,
    interests,
  };
}

export function buildAudienceInputFromUi(audienceUi: AudienceUiState): UnifiedAdItemAudienceInput | undefined {
  if (!audienceUi.interestAudienceActive || !audienceUi.idealCustomerProfile.trim()) {
    return undefined;
  }

  const interests =
    audienceUi.interestChannelMatches?.flatMap(row =>
      row.interests
        .filter(interest => interest.selected && interest.id?.trim() && interest.name?.trim())
        .map(interest =>
          toAudienceInterestInput({
            id: interest.id,
            catId: interest.catId,
            name: interest.name,
            channel: row.channelCode,
            score: interest.score,
            matchStatus: interest.matchStatus,
            cpm: interest.cpm,
            audienceSize: interest.audienceSize != null ? Number(interest.audienceSize) : null,
          }),
        ),
    ) ?? [];

  return normalizeAudiencePayload({
    brief: audienceUi.idealCustomerProfile,
    interests,
  });
}

/** Resolves audience for create/update from UI state or an existing payload field. */
export function resolveAudienceForAdItemSubmit(values: {
  audience?: UnifiedAdItemAudienceInput | null;
  audienceUi?: AudienceUiState;
  firstPartyCohorts?: Array<FirstPartyCohortFormValue> | null;
}): UnifiedAdItemAudienceInput | undefined {
  const interestAudience = values.audienceUi ? buildAudienceInputFromUi(values.audienceUi) : undefined;
  const savedInterestAudience = normalizeAudiencePayload(values.audience);
  const firstPartyCohorts =
    buildFirstPartyCohortsInput(values.firstPartyCohorts) ??
    buildFirstPartyCohortsInput(
      values.audience?.firstPartyCohorts?.map(cohort => ({
        audiexCohortId: cohort?.audiexCohortId ?? '',
        cohortName: cohort?.cohortName ?? '',
        channelList:
          cohort?.channelList?.map(channel => ({
            channelCode: channel?.channelCode ?? '',
            channelCohortId: channel?.channelCohortId ?? '',
            cohortSize: channel?.cohortSize != null ? Number(channel.cohortSize) : null,
          })) ?? [],
      })),
    );

  const brief = interestAudience?.brief ?? savedInterestAudience?.brief;
  const interests = interestAudience?.interests ?? savedInterestAudience?.interests;

  if (!brief && !firstPartyCohorts?.length) {
    return undefined;
  }

  return {
    ...(brief ? { brief, interests: interests ?? [] } : {}),
    ...(firstPartyCohorts?.length ? { firstPartyCohorts } : {}),
  };
}
