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
import { placementNameFieldsForApi } from '@/modules/social-campaign-forms/helpers/placement-name-payload.util';

export type UnifiedPlacementSelectionActionsOptions = {
  /** When true, at most one placement may be explicitly selected at a time (native templates flow). */
  exclusiveSinglePlacementSelection?: boolean;
  /** When set, placement selection is fixed to these template-linked ids (no toggles). */
  lockedPlacementIds?: ReadonlySet<string>;
};

function removeDisplayEnabledPlacementIds(
  placementIds: string[],
  currentIds: UnifiedCreativeFormInput['displayEnabledPlacementIds'],
): string[] | undefined {
  if (!Array.isArray(currentIds) || currentIds.length === 0) return undefined;
  const remove = new Set(placementIds.map(String));
  const next = currentIds.map(String).filter(id => !remove.has(id));
  return next.length === currentIds.length ? undefined : next;
}

/** Drop image/template mapping when a placement is deselected so uploads only target active placements. */
function clearPlacementAssetOnDeselect(
  row: UnifiedPlacementAssetFormRow,
  placementId: string,
): UnifiedPlacementAssetFormRow {
  return {
    placementId,
    isPlacementChecked: false,
    assetUrl: undefined,
    aspectRatio: undefined,
    templateId: undefined,
    templateVariables: undefined,
    creativeStudioTemplateId: undefined,
    mainImageWidth: undefined,
    mainImageHeight: undefined,
    creativeSize: undefined,
    dimensions: undefined,
  };
}

export function useUnifiedPlacementSelectionActions(
  channelGroups: UnifiedDisplayChannelGroup[],
  options?: UnifiedPlacementSelectionActionsOptions,
) {
  const { values, setFieldValue } = useFormikContext<UnifiedCreativeFormInput>();
  const exclusive = Boolean(options?.exclusiveSinglePlacementSelection);
  const lockedPlacementIds = options?.lockedPlacementIds;
  const placementSelectionLocked = Boolean(lockedPlacementIds?.size);

  const onChannelToggle = useCallback(
    (channelCode: string, checked?: boolean) => {
      if (placementSelectionLocked) return;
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
              return {
                ...row,
                placementId: id,
                isPlacementChecked: true,
                ...placementNameFieldsForApi(first),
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
              ...placementNameFieldsForApi(first),
              ...(aspectRatio ? { aspectRatio } : {}),
            };
          } else {
            next.push({
              placementId: id,
              isPlacementChecked: true,
              ...placementNameFieldsForApi(first),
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
            current[idx] = {
              ...current[idx],
              placementId: id,
              isPlacementChecked: true,
              ...placementNameFieldsForApi(placement),
            };
          } else {
            current.push({
              placementId: id,
              isPlacementChecked: true,
              ...placementNameFieldsForApi(placement),
              ...(aspectRatio ? { aspectRatio } : {}),
            });
          }
        }
      } else {
        const deselectedIds = group.placements.map(p => String(p.placementId));
        const removeSet = new Set(deselectedIds);
        const next = current.filter(row => !removeSet.has(String(row.placementId ?? '')));
        const nextEnabled = removeDisplayEnabledPlacementIds(deselectedIds, values.displayEnabledPlacementIds);
        if (nextEnabled !== undefined) {
          setFieldValue('displayEnabledPlacementIds', nextEnabled);
        }
        setFieldValue('placementAssets', next);
        return;
      }

      setFieldValue('placementAssets', current);
    },
    [channelGroups, exclusive, placementSelectionLocked, setFieldValue, values.displayEnabledPlacementIds, values.placementAssets],
  );

  const onPlacementCheck = useCallback(
    (placement: UnifiedDisplayPlacementEntry, checked?: boolean) => {
      if (placementSelectionLocked) return;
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
                ...placementNameFieldsForApi(placement),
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
              ...placementNameFieldsForApi(placement),
              ...(aspectRatio ? { aspectRatio } : {}),
            };
          } else {
            next.push({
              placementId: id,
              isPlacementChecked: true,
              ...placementNameFieldsForApi(placement),
              ...(aspectRatio ? { aspectRatio } : {}),
            });
          }
          setFieldValue('placementAssets', next);
          return;
        }

        const idx = current.findIndex(a => String(a.placementId) === id);
        if (idx >= 0) {
          current[idx] = {
            ...current[idx],
            placementId: id,
            isPlacementChecked: true,
            ...placementNameFieldsForApi(placement),
          };
        } else {
          current.push({
            placementId: id,
            isPlacementChecked: true,
            ...placementNameFieldsForApi(placement),
            ...(aspectRatio ? { aspectRatio } : {}),
          });
        }
        setFieldValue('placementAssets', current);
        return;
      }

      const idx = current.findIndex(a => String(a.placementId) === id);
      if (idx >= 0) {
        current[idx] = clearPlacementAssetOnDeselect(current[idx], id);
        setFieldValue('placementAssets', current);
        const nextEnabled = removeDisplayEnabledPlacementIds([id], values.displayEnabledPlacementIds);
        if (nextEnabled !== undefined) {
          setFieldValue('displayEnabledPlacementIds', nextEnabled);
        }
      }
    },
    [exclusive, placementSelectionLocked, setFieldValue, values.displayEnabledPlacementIds, values.placementAssets],
  );

  return { onChannelToggle, onPlacementCheck };
}
