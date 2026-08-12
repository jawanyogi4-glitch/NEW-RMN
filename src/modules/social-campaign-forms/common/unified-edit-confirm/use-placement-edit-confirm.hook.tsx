import React, { useCallback, useRef, useState } from 'react';
import ConfirmNewPlacementsModal from './confirm-new-placements-modal.component';
import ConfirmPlacementRemovalModal from './confirm-placement-removal-modal.component';
import { PlacementConfirmItem } from './unified-edit-confirm.types';

export type PlacementConfirmRequest = {
  mode: 'add' | 'remove';
  placements: PlacementConfirmItem[];
  siblingCreativesNote?: string;
};

export const usePlacementEditConfirm = () => {
  const [request, setRequest] = useState<PlacementConfirmRequest | null>(null);
  const resolverRef = useRef<((confirmed: boolean) => void) | null>(null);

  const confirmChange = useCallback((next: PlacementConfirmRequest) => {
    if (!next.placements.length) {
      return Promise.resolve(true);
    }
    return new Promise<boolean>(resolve => {
      resolverRef.current = resolve;
      setRequest(next);
    });
  }, []);

  const settle = useCallback((confirmed: boolean) => {
    resolverRef.current?.(confirmed);
    resolverRef.current = null;
    setRequest(null);
  }, []);

  const confirmSubmitPlacementChanges = useCallback(
    async ({
      added,
      removed,
    }: {
      added: PlacementConfirmItem[];
      removed: PlacementConfirmItem[];
    }) => {
      if (removed.length) {
        const removalConfirmed = await confirmChange({ mode: 'remove', placements: removed });
        if (!removalConfirmed) return false;
      }
      if (added.length) {
        const additionConfirmed = await confirmChange({ mode: 'add', placements: added });
        if (!additionConfirmed) return false;
      }
      return true;
    },
    [confirmChange],
  );

  const PlacementConfirmModals = (
    <>
      <ConfirmNewPlacementsModal
        open={request?.mode === 'add'}
        placements={request?.mode === 'add' ? request.placements : []}
        onCancel={() => settle(false)}
        onConfirm={() => settle(true)}
      />
      <ConfirmPlacementRemovalModal
        open={request?.mode === 'remove'}
        placements={request?.mode === 'remove' ? request.placements : []}
        siblingCreativesNote={request?.siblingCreativesNote}
        onCancel={() => settle(false)}
        onConfirm={() => settle(true)}
      />
    </>
  );

  return { confirmChange, confirmSubmitPlacementChanges, PlacementConfirmModals };
};
