import {
  AudiexFirstPartyAudienceResponse,
  UnifiedAdItemAudienceInput,
  UnifiedAdItemFirstPartyCohort,
} from 'types';

export type FirstPartyCohortFormValue = {
  audiexCohortId: string;
  cohortName: string;
  channelList: Array<{
    channelCode: string;
    channelCohortId: string;
    channelLogo?: string | null;
    cohortSize?: number | null;
  }>;
};

export type FirstPartyDisplayChannel = {
  id: string;
  code: string;
  logoUrl?: string | null;
};

export type FirstPartyAudienceListItem = FirstPartyCohortFormValue & {
  channels: Array<FirstPartyDisplayChannel>;
};

export function toFirstPartyDisplayChannels(
  cohort?: FirstPartyCohortFormValue | FirstPartyAudienceListItem | null,
): FirstPartyDisplayChannel[] {
  if (!cohort) {
    return [];
  }

  if ('channels' in cohort && cohort.channels.length > 0) {
    return cohort.channels;
  }

  return cohort.channelList.map(channel => ({
    id: channel.channelCohortId,
    code: channel.channelCode,
    logoUrl: channel.channelLogo,
  }));
}

export function mapFirstPartyAudienceResponse(
  items?: Array<AudiexFirstPartyAudienceResponse> | null,
): FirstPartyAudienceListItem[] {
  return (items ?? []).map(item => ({
    audiexCohortId: item.audiexCohortId,
    cohortName: item.cohortName,
    channelList: item.channelList.map(channel => ({
      channelCode: channel.channelCode,
      channelCohortId: channel.channelCohortId,
      channelLogo: channel.channelLogoUrl,
      cohortSize: channel.cohortSize != null ? Number(channel.cohortSize) : null,
    })),
    channels: item.channelList.map(channel => ({
      id: channel.channelCohortId,
      code: channel.channelCode,
      logoUrl: channel.channelLogoUrl,
    })),
  }));
}

export function mapSavedFirstPartyCohorts(
  cohorts?: Array<UnifiedAdItemFirstPartyCohort | null> | null,
): FirstPartyCohortFormValue[] {
  return (cohorts ?? [])
    .filter((cohort): cohort is UnifiedAdItemFirstPartyCohort => Boolean(cohort?.audiexCohortId))
    .map(cohort => ({
      audiexCohortId: cohort.audiexCohortId!,
      cohortName: cohort.cohortName ?? '',
      channelList: (cohort.channelList ?? [])
        .filter(channel => channel?.channelCode && channel?.channelCohortId)
        .map(channel => ({
          channelCode: channel!.channelCode!,
          channelCohortId: channel!.channelCohortId!,
          channelLogo: channel!.channelLogo,
          cohortSize: channel!.cohortSize != null ? Number(channel!.cohortSize) : null,
        })),
    }));
}

export function toFirstPartyCohortFormValue(cohort: FirstPartyAudienceListItem): FirstPartyCohortFormValue {
  return {
    audiexCohortId: cohort.audiexCohortId,
    cohortName: cohort.cohortName,
    channelList: cohort.channelList.map((channel, index) => ({
      channelCode: channel.channelCode,
      channelCohortId: channel.channelCohortId,
      channelLogo: channel.channelLogo ?? cohort.channels[index]?.logoUrl ?? null,
      cohortSize: channel.cohortSize,
    })),
  };
}

export function buildFirstPartyCohortsInput(
  cohorts?: Array<FirstPartyCohortFormValue> | null,
): UnifiedAdItemAudienceInput['firstPartyCohorts'] | undefined {
  if (!cohorts?.length) {
    return undefined;
  }

  return cohorts.map(cohort => ({
    audiexCohortId: cohort.audiexCohortId,
    cohortName: cohort.cohortName,
    channelList: cohort.channelList.map(channel => ({
      channelCode: channel.channelCode,
      channelCohortId: channel.channelCohortId,
      ...(channel.cohortSize != null && !Number.isNaN(Number(channel.cohortSize))
        ? { cohortSize: Number(channel.cohortSize) }
        : {}),
    })),
  }));
}
