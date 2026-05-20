import { useCallback } from 'react';
import { useFormikContext } from 'formik';
import {
  type UnifiedCreativeFormInput,
  type UnifiedPlacementAssetFormRow,
} from '@/modules/social-campaign-forms/helpers/creative-form-type';
import {
  type UnifiedDisplayChannelGroup,
  type UnifiedDisplayPlacementEntry,
} from '@/modules/social-campaign-forms/creative/helpers/unified-display-ad.helper';

export type UnifiedPlacementSelectionActionsOptions = {
  /** When true, at most one placement may be explicitly selected at a time (native templates flow). */
  exclusiveSinglePlacementSelection?: boolean;
};

export function useUnifiedPlacementSelectionActions(
  channelGroups: UnifiedDisplayChannelGroup[],
  options?: UnifiedPlacementSelectionActionsOptions,
) {
  const { values, setFieldValue } = useFormikContext<UnifiedCreativeFormInput>();
  const exclusive = Boolean(options?.exclusiveSinglePlacementSelection);

  const onChannelToggle = useCallback(
    (channelCode: string, checked?: boolean) => {
      const group = channelGroups.find(g => g.channelCode === channelCode);
      if (!group) return;

      const current: UnifiedPlacementAssetFormRow[] = Array.isArray(values?.placementAssets)
        ? [...values.placementAssets]
        : [];

      if (checked) {
        if (exclusive) {
          const first = group.placements[0];
          if (!first) return;
          const id = String(first.placementId);
          const aspectRatio = first.aspectRatios?.[0] ?? first.aspectRatio;
          const next: UnifiedPlacementAssetFormRow[] = current.map(row => {
            const pid = String(row.placementId ?? '');
            if (!pid) return row;
            if (pid === id) {
              return { ...row, placementId: id, isPlacementChecked: true, ...(aspectRatio ? { aspectRatio } : {}) };
            }
            return { ...row, placementId: pid, isPlacementChecked: false };
          });
          const idx = next.findIndex(a => String(a.placementId) === id);
          if (idx >= 0) {
            next[idx] = {
              ...next[idx],
              placementId: id,
              isPlacementChecked: true,
              ...(aspectRatio ? { aspectRatio } : {}),
            };
          } else {
            next.push({
              placementId: id,
              isPlacementChecked: true,
              ...(aspectRatio ? { aspectRatio } : {}),
            });
          }
          setFieldValue('placementAssets', next);
          return;
        }

        for (const placement of group.placements) {
          const id = String(placement.placementId);
          const aspectRatio = placement.aspectRatios?.[0] ?? placement.aspectRatio;
          const idx = current.findIndex(a => String(a.placementId) === id);
          if (idx >= 0) {
            current[idx] = { ...current[idx], placementId: id, isPlacementChecked: true };
          } else {
            current.push({
              placementId: id,
              isPlacementChecked: true,
              ...(aspectRatio ? { aspectRatio } : {}),
            });
          }
        }
      } else {
        for (const placement of group.placements) {
          const id = String(placement.placementId);
          const idx = current.findIndex(a => String(a.placementId) === id);
          if (idx >= 0) {
            current[idx] = { ...current[idx], placementId: id, isPlacementChecked: false };
          }
        }
      }

      setFieldValue('placementAssets', current);
    },
    [channelGroups, exclusive, setFieldValue, values.placementAssets],
  );

  const onPlacementCheck = useCallback(
    (placement: UnifiedDisplayPlacementEntry, checked?: boolean) => {
      const id = String(placement.placementId);
      const current: UnifiedPlacementAssetFormRow[] = Array.isArray(values?.placementAssets)
        ? [...values.placementAssets]
        : [];

      if (checked) {
        const aspectRatio = placement.aspectRatios?.[0] ?? placement.aspectRatio;
        if (exclusive) {
          const next = current.map(row => {
            const pid = String(row.placementId ?? '');
            if (!pid) return row;
            if (pid === id) {
              return {
                ...row,
                placementId: id,
                isPlacementChecked: true,
                ...(aspectRatio ? { aspectRatio } : {}),
              };
            }
            return { ...row, placementId: pid, isPlacementChecked: false };
          });
          const idx = next.findIndex(a => String(a.placementId) === id);
          if (idx >= 0) {
            next[idx] = {
              ...next[idx],
              placementId: id,
              isPlacementChecked: true,
              ...(aspectRatio ? { aspectRatio } : {}),
            };
          } else {
            next.push({
              placementId: id,
              isPlacementChecked: true,
              ...(aspectRatio ? { aspectRatio } : {}),
            });
          }
          setFieldValue('placementAssets', next);
          return;
        }

        const idx = current.findIndex(a => String(a.placementId) === id);
        if (idx >= 0) {
          current[idx] = { ...current[idx], placementId: id, isPlacementChecked: true };
        } else {
          current.push({
            placementId: id,
            isPlacementChecked: true,
            ...(aspectRatio ? { aspectRatio } : {}),
          });
        }
        setFieldValue('placementAssets', current);
        return;
      }

      const idx = current.findIndex(a => String(a.placementId) === id);
      if (idx >= 0) {
        current[idx] = { ...current[idx], placementId: id, isPlacementChecked: false };
        setFieldValue('placementAssets', current);
      }
    },
    [exclusive, setFieldValue, values.placementAssets],
  );

  return { onChannelToggle, onPlacementCheck };
}
