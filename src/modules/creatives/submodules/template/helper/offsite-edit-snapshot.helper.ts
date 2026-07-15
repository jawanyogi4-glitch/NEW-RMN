import isEqual from 'lodash/isEqual';
import type { PerChannelSelection } from './offsite-template-placement.helper';

export type OffsiteEditSnapshot = {
  name: string;
  channelsNormalized: Array<{ code: string; id: string }>;
  createLeadForm: boolean;
  cards: Array<{ key: string; label: string }>;
  selectedByTab: Record<string, string[]>;
  requiredOverrides: Record<string, Record<string, boolean>>;
  constraintValues: Record<string, Record<string, number | string>>;
  placementAdByChannel: Record<string, { placement: string; adType: string }>;
};

type ChannelLike = { code: string; id?: string | null };

export function normalizeChannelsForOffsiteSnapshot(
  channels: ReadonlyArray<ChannelLike> | null | undefined,
): OffsiteEditSnapshot['channelsNormalized'] {
  return [...(channels ?? [])]
    .filter((c): c is ChannelLike & { code: string } => Boolean(c?.code))
    .map(c => ({ code: c.code, id: String(c.id ?? '') }))
    .sort((a, b) => a.code.localeCompare(b.code));
}

function sortRecordKeys<T>(record: Record<string, T>): Record<string, T> {
  return Object.fromEntries(Object.entries(record).sort(([a], [b]) => a.localeCompare(b)));
}

function sortRequiredOverridesByTab(
  record: Record<string, Record<string, boolean>>,
): Record<string, Record<string, boolean>> {
  const out: Record<string, Record<string, boolean>> = {};
  for (const [tabKey, overrides] of Object.entries(record).sort(([a], [b]) => a.localeCompare(b))) {
    out[tabKey] = sortRecordKeys(overrides);
  }
  return out;
}

/** Stable shape for lodash `isEqual` dirty checks in offsite template edit mode. */
export function normalizeOffsiteEditSnapshot(snapshot: OffsiteEditSnapshot): OffsiteEditSnapshot {
  const selectedByTab: OffsiteEditSnapshot['selectedByTab'] = {};
  for (const [tabKey, ids] of Object.entries(snapshot.selectedByTab).sort(([a], [b]) => a.localeCompare(b))) {
    selectedByTab[tabKey] = Array.from(new Set(ids)).sort();
  }

  const placementAdByChannel: OffsiteEditSnapshot['placementAdByChannel'] = {};
  for (const [code, sel] of Object.entries(snapshot.placementAdByChannel).sort(([a], [b]) =>
    a.localeCompare(b),
  )) {
    placementAdByChannel[code] = { placement: sel.placement, adType: sel.adType };
  }

  return {
    name: snapshot.name,
    channelsNormalized: snapshot.channelsNormalized,
    createLeadForm: snapshot.createLeadForm,
    cards: snapshot.cards.map(c => ({ key: String(c.key), label: c.label })),
    selectedByTab,
    requiredOverrides: sortRequiredOverridesByTab(snapshot.requiredOverrides),
    constraintValues: sortRecordKeys(
      Object.fromEntries(
        Object.entries(snapshot.constraintValues).map(([varId, cv]) => [varId, sortRecordKeys(cv)]),
      ),
    ),
    placementAdByChannel,
  };
}

export function buildOffsiteEditSnapshot(args: {
  name: string;
  channels: ReadonlyArray<ChannelLike> | null | undefined;
  createLeadForm: boolean;
  cards: Array<{ key: string; label: string }>;
  selectedByTab: Record<string, string[]>;
  requiredOverrides: Record<string, Record<string, boolean>>;
  constraintValues: Record<string, Record<string, number | string>>;
  placementAdByChannel: Record<string, PerChannelSelection>;
}): OffsiteEditSnapshot {
  return normalizeOffsiteEditSnapshot({
    name: args.name,
    channelsNormalized: normalizeChannelsForOffsiteSnapshot(args.channels),
    createLeadForm: args.createLeadForm,
    cards: args.cards.map(c => ({ key: String(c.key), label: c.label })),
    selectedByTab: { ...args.selectedByTab },
    requiredOverrides: Object.fromEntries(
      Object.entries(args.requiredOverrides).map(([tabKey, overrides]) => [tabKey, { ...overrides }]),
    ),
    constraintValues: args.constraintValues,
    placementAdByChannel: { ...args.placementAdByChannel },
  });
}

export function offsiteEditSnapshotsEqual(a: OffsiteEditSnapshot | null, b: OffsiteEditSnapshot | null): boolean {
  if (a == null || b == null) return a === b;
  return isEqual(normalizeOffsiteEditSnapshot(a), normalizeOffsiteEditSnapshot(b));
}
