import {
  OffsiteAudienceInterest,
  OffsiteAudienceMatchResponse,
  UnifiedAdItemAudienceInput,
  UnifiedAdItemAudienceInterest,
} from 'types';
import { DSP_CHANNELS } from '@/common/constants';
import { AudienceUiState } from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form-types';

export type InterestChannelMatchStatus = 'matched' | 'partial' | 'none';

export type InterestChannelMatchRow = {
  channelName: string;
  channelLogo?: string | null;
  displayName: string;
  detail: string;
  status: InterestChannelMatchStatus;
  interests: Array<OffsiteAudienceInterest>;
};

const NO_MATCH_DETAIL = 'No native purchase intent segments';

export function formatChannelCodeLabel(channelCode: string): string {
  const parts = channelCode.split('_').filter(Boolean);
  if (parts.length === 0) return channelCode;
  return parts.map(p => p.charAt(0) + p.slice(1).toLowerCase()).join(' ');
}

export function getChannelDisplayName(channelCode: string): string {
  return DSP_CHANNELS[channelCode] ?? formatChannelCodeLabel(channelCode);
}

export function formatInterestNames(interests?: Array<OffsiteAudienceInterest | null> | null): string {
  return (interests ?? [])
    .map(interest => interest?.name)
    .filter((name): name is string => Boolean(name?.trim()))
    .join(' + ');
}

export function mapMatchStatus(
  apiStatus?: string | null,
  interests?: Array<OffsiteAudienceInterest | null> | null,
): InterestChannelMatchStatus {
  const normalized = apiStatus?.trim().toUpperCase();
  if (normalized) {
    if (normalized.includes('PARTIAL')) return 'partial';
    if (normalized.includes('NO') && normalized.includes('MATCH')) return 'none';
    if (normalized.includes('MATCH')) return 'matched';
  }
  const count = (interests ?? []).filter(interest => interest?.name?.trim()).length;
  return count > 0 ? 'matched' : 'none';
}

function toInterestRow(
  channelName: string,
  channelLogo: string | null | undefined,
  interests: Array<OffsiteAudienceInterest>,
  matchStatus?: string | null,
): InterestChannelMatchRow {
  const detail = formatInterestNames(interests) || NO_MATCH_DETAIL;
  return {
    channelName,
    channelLogo,
    displayName: getChannelDisplayName(channelName),
    detail,
    status: mapMatchStatus(matchStatus, interests),
    interests,
  };
}

export function mergeAudienceMatchWithChannels(
  selectedChannels: string[],
  apiRows?: Array<OffsiteAudienceMatchResponse | null> | null,
): InterestChannelMatchRow[] {
  const apiByChannel = new Map<string, OffsiteAudienceMatchResponse>();
  (apiRows ?? []).forEach(row => {
    if (row?.channelName) {
      apiByChannel.set(row.channelName.toUpperCase(), row);
    }
  });

  return selectedChannels.map(channelCode => {
    const normalized = channelCode.toUpperCase();
    const apiRow = apiByChannel.get(normalized);
    const interests = (apiRow?.interests ?? []).filter(
      (interest): interest is OffsiteAudienceInterest => interest != null,
    );
    return toInterestRow(normalized, apiRow?.channelLogo, interests, apiRow?.matchStatus);
  });
}

export function buildInterestChannelMatchesFromSavedAudience(
  interests?: Array<UnifiedAdItemAudienceInterest | null> | null,
): InterestChannelMatchRow[] {
  const byChannel = new Map<string, Array<OffsiteAudienceInterest>>();
  (interests ?? []).forEach(interest => {
    if (!interest?.channel) return;
    const channel = interest.channel.toUpperCase();
    const list = byChannel.get(channel) ?? [];
    list.push({
      id: interest.id,
      catId: interest.catId,
      name: interest.name,
    });
    byChannel.set(channel, list);
  });

  return Array.from(byChannel.entries()).map(([channelName, channelInterests]) =>
    toInterestRow(channelName, undefined, channelInterests),
  );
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
    .map(interest => ({
      id: interest.id!.trim(),
      catId: (interest.catId ?? interest.id)!.trim(),
      name: interest.name!.trim(),
      channel: interest.channel!.trim().toUpperCase(),
    }));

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
        .filter(interest => interest.id?.trim() && interest.name?.trim())
        .map(interest => ({
          id: interest.id!.trim(),
          catId: (interest.catId ?? interest.id)!.trim(),
          name: interest.name!.trim(),
          channel: row.channelName.trim().toUpperCase(),
        })),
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
}): UnifiedAdItemAudienceInput | undefined {
  const fromUi = values.audienceUi ? buildAudienceInputFromUi(values.audienceUi) : undefined;
  if (fromUi) {
    return fromUi;
  }
  return normalizeAudiencePayload(values.audience);
}
