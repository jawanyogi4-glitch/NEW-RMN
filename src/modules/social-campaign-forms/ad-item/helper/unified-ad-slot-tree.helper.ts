import { UnifiedPlacementInput } from 'types';
import { HierarchyLevel } from './unified-placement-form.helpers';
import { ChannelData, PlacementWithSelected } from './placement.types';

export type AdSlotTreeContext = {
  channelName?: string;
  campaignObjectiveName?: string;
  adTypeName?: string;
  deviceTypeName?: string;
};

export const getAdExchangeFromPlacement = (placement: Record<string, unknown>): string[] | undefined => {
  const metadata = placement.metadata as { adExchange?: Array<string | null> | null } | undefined;
  const adExchange = metadata?.adExchange ?? (placement.adExchange as Array<string | null> | undefined);
  if (!Array.isArray(adExchange)) return undefined;

  const filtered = adExchange.filter(Boolean) as string[];
  return filtered.length > 0 ? filtered : undefined;
};

export const hasAdExchangeDrillDown = (item: Record<string, unknown>): boolean =>
  Boolean(item.placementId && getAdExchangeFromPlacement(item)?.length);

export const buildAdExchangeHierarchyLevel = (item: Record<string, unknown>): HierarchyLevel => {
  const adExchanges = getAdExchangeFromPlacement(item) ?? [];

  return {
    type: 'adExchange',
    name: String(item.placementName ?? ''),
    data: {
      parentPlacement: item,
      nodes: adExchanges.map(exchangeName => ({ exchangeName })),
    },
  };
};

export const getPlacementDimensions = (placement: Record<string, unknown>): string | undefined => {
  if (typeof placement.dimensions === 'string' && placement.dimensions) {
    return placement.dimensions;
  }

  const sizes = placement.sizes;
  if (Array.isArray(sizes) && sizes.length > 0) {
    return sizes.filter(Boolean).join(', ');
  }

  return undefined;
};

export const getPlacementAspectRatio = (placement: Record<string, unknown>): string | undefined => {
  const metadata = placement.metadata as { aspect_ratio?: string } | undefined;
  const aspectRatio =
    placement.aspectRatio ??
    metadata?.aspect_ratio ??
    (Array.isArray(placement.aspectRatios) ? placement.aspectRatios.filter(Boolean)[0] : undefined);

  return aspectRatio ? String(aspectRatio) : undefined;
};

export const normalizeAdvancedPlacementLeaf = (
  placement: Record<string, unknown>,
  context: AdSlotTreeContext,
  adExchange?: string[],
): PlacementWithSelected | null => {
  if (!placement.placementId || !placement.placementName) return null;

  const resolvedAdExchange = adExchange ?? getAdExchangeFromPlacement(placement);

  return {
    placementId: String(placement.placementId),
    placementName: String(placement.placementName),
    adSlotId: placement.adSlotId ? String(placement.adSlotId) : undefined,
    dimensions: getPlacementDimensions(placement),
    aspectRatio: getPlacementAspectRatio(placement),
    adExchange: resolvedAdExchange,
    channelName: context.channelName,
    campaignObjectiveName: context.campaignObjectiveName,
    adTypeName: context.adTypeName,
    deviceTypeName: context.deviceTypeName,
    metadata: placement.metadata as PlacementWithSelected['metadata'],
    isSelected: false,
  };
};

export const buildPlacementWithExchanges = (
  placement: Record<string, unknown>,
  context: AdSlotTreeContext,
  adExchange: string[],
): PlacementWithSelected | null => normalizeAdvancedPlacementLeaf(placement, context, adExchange);

export const flattenAdvancedAdSlotChannels = (channels: ChannelData[] = []): PlacementWithSelected[] => {
  const flattened: PlacementWithSelected[] = [];

  channels.forEach(channel => {
    const channelNodes = (channel as ChannelData & { nodes?: Array<Record<string, unknown>> }).nodes;
    if (!Array.isArray(channelNodes)) return;

    channelNodes.forEach(adTypeNode => {
      const deviceTypeNodes = adTypeNode.nodes as Array<Record<string, unknown>> | undefined;
      deviceTypeNodes?.forEach(deviceTypeNode => {
        const placementNodes = deviceTypeNode.nodes as Array<Record<string, unknown>> | undefined;
        placementNodes?.forEach(placement => {
          const normalized = normalizeAdvancedPlacementLeaf(placement, {
            channelName: channel.channelName || undefined,
            adTypeName: (adTypeNode.adTypeName as string | null | undefined) || undefined,
            deviceTypeName: (deviceTypeNode.deviceTypeName as string | null | undefined) || undefined,
          });

          if (normalized) {
            flattened.push(normalized);
          }
        });
      });
    });
  });

  return flattened;
};

export const getSelectedExchangesForPlacement = (
  selectedPlacements: PlacementWithSelected[],
  placementId: string,
): string[] => selectedPlacements.find(placement => placement.placementId === placementId)?.adExchange ?? [];

export const upsertPlacementSelection = (
  current: PlacementWithSelected[],
  placement: PlacementWithSelected,
): PlacementWithSelected[] => {
  const existing = current.find(item => item.placementId === placement.placementId);

  if (!existing) {
    return [...current, placement];
  }

  if (placement.adExchange?.length) {
    const mergedExchanges = Array.from(new Set([...(existing.adExchange ?? []), ...placement.adExchange]));
    return current.map(item =>
      item.placementId === placement.placementId ? { ...existing, ...placement, adExchange: mergedExchanges } : item,
    );
  }

  return current.map(item => (item.placementId === placement.placementId ? { ...existing, ...placement } : item));
};

export const removePlacementSelection = (
  current: PlacementWithSelected[],
  placementId: string,
): PlacementWithSelected[] => current.filter(item => item.placementId !== placementId);

export const removePlacementExchanges = (
  current: PlacementWithSelected[],
  placementId: string,
  exchangesToRemove: string[],
): PlacementWithSelected[] => {
  const existing = current.find(item => item.placementId === placementId);
  if (!existing) return current;

  const remaining = (existing.adExchange ?? []).filter(exchange => !exchangesToRemove.includes(exchange));
  if (remaining.length === 0) {
    return removePlacementSelection(current, placementId);
  }

  return current.map(item => (item.placementId === placementId ? { ...item, adExchange: remaining } : item));
};

export const applyPlacementSelectionBatch = (
  current: PlacementWithSelected[],
  placements: PlacementWithSelected[],
  operation: 'add' | 'remove',
): PlacementWithSelected[] => {
  if (operation === 'add') {
    return placements.reduce((acc, placement) => upsertPlacementSelection(acc, placement), current);
  }

  return placements.reduce((acc, placement) => {
    if (placement.adExchange?.length) {
      return removePlacementExchanges(acc, placement.placementId, placement.adExchange);
    }
    return removePlacementSelection(acc, placement.placementId);
  }, current);
};

export const getPlacementPreviewLabels = (
  placement: PlacementWithSelected,
  options?: { excludeAdExchange?: boolean },
): string[] => {
  if (!options?.excludeAdExchange && placement.adExchange?.length) {
    return placement.adExchange;
  }

  if (placement.dimensions) {
    return placement.dimensions
      .split(',')
      .map(size => size.trim())
      .filter(Boolean);
  }

  return [];
};

export const toUnifiedPlacementInput = (placement: PlacementWithSelected): UnifiedPlacementInput => {
  const payload: UnifiedPlacementInput = {
    groupId: placement.placementId,
    groupName: placement.placementGroupName || placement.placementName,
    name: placement.placementName,
  };

  if (placement.adExchange?.length) {
    payload.adExchange = placement.adExchange;
  }

  return payload;
};
