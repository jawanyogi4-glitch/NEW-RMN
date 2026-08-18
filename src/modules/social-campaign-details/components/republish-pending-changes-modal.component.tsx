import React, { useEffect, useMemo, useState } from 'react';
import { Accordion, Checkbox, Table, Typography, carterColors } from 'carter-dsl';
import { ClipboardCheck } from 'lucide-react';
import { DspChannel, UnifiedPendingChange } from 'types';
import { UnifiedEditConfirmDialog } from '@/modules/social-campaign-forms/common/unified-edit-confirm';
import { getPlacementConfirmColumns } from '@/modules/social-campaign-forms/common/unified-edit-confirm/placement-confirm-table.helper';
import confirmStyles from '@/modules/social-campaign-forms/common/unified-edit-confirm/unified-edit-confirm.module.scss';
import {
  PendingChangeGroup,
  diffPlacementsFromChange,
  enrichPlacementRowsWithChannelLogos,
  formatPendingChangeValue,
  getPlacementGroupLabel,
  groupPendingChangesByKind,
  inferChangeKind,
  UnifiedPendingChangeKind,
} from '../helpers/republish-pending-changes.helper';
import styles from '../styles/republish-pending-changes.module.scss';
import RepublishDateChangesGroupBody from './republish-date-changes-group.component';
import RepublishBudgetChangesGroupBody from './republish-budget-changes-group.component';

type RepublishPendingChangesModalProps = {
  open: boolean;
  pendingChanges: UnifiedPendingChange[];
  dspChannels?: Array<DspChannel | null | undefined>;
  onCancel: () => void;
  onNext: (selectedChangeIds: string[]) => void;
  isSubmitting?: boolean;
};

const PLACEMENT_COLUMNS = getPlacementConfirmColumns('Channels');

const PlacementTableSection: React.FC<{
  title: string;
  placements: ReturnType<typeof enrichPlacementRowsWithChannelLogos>;
}> = ({ title, placements }) => (
  <>
    <Typography variant="heading-medium" color={carterColors['text-primary']}>
      {title}
    </Typography>
    <div className={confirmStyles.table_wrap}>
      <Table columns={PLACEMENT_COLUMNS} data={placements} getRowId={row => row.placementId} hidePagination embedded />
    </div>
  </>
);

const PlacementChangeBody: React.FC<{
  change: UnifiedPendingChange;
  channelLogoByCode: Record<string, string | undefined>;
  fallbackDspCode?: string;
  showEntityName: boolean;
}> = ({ change, channelLogoByCode, fallbackDspCode, showEntityName }) => {
  const { added, removed } = useMemo(
    () => diffPlacementsFromChange(change, fallbackDspCode),
    [change, fallbackDspCode],
  );
  const addedPlacements = useMemo(
    () => enrichPlacementRowsWithChannelLogos(added, channelLogoByCode),
    [added, channelLogoByCode],
  );
  const removedPlacements = useMemo(
    () => enrichPlacementRowsWithChannelLogos(removed, channelLogoByCode),
    [removed, channelLogoByCode],
  );

  if (!addedPlacements.length && !removedPlacements.length) {
    return (
      <div className={styles.change_detail}>
        {showEntityName && (
          <Typography variant="body-medium" color={carterColors['text-secondary']}>
            {change.entityName ?? change.fieldKey}
          </Typography>
        )}
        <Typography variant="body-medium" color={carterColors['text-primary']}>
          No placement details available
        </Typography>
      </div>
    );
  }

  return (
    <div className={styles.placement_change_body}>
      {showEntityName && (
        <Typography variant="body-medium" color={carterColors['text-secondary']}>
          {change.entityName ?? change.fieldKey}
        </Typography>
      )}
      {addedPlacements.length > 0 && <PlacementTableSection title="Placements added" placements={addedPlacements} />}
      {removedPlacements.length > 0 && (
        <PlacementTableSection title="Placements removed" placements={removedPlacements} />
      )}
    </div>
  );
};

const renderChangeBody = (change: UnifiedPendingChange) => {
  const changeKind = inferChangeKind(change);
  const oldDisplay = formatPendingChangeValue(change.oldValue);
  const newDisplay = formatPendingChangeValue(change.newValue);

  if (changeKind === UnifiedPendingChangeKind.Date) {
    return (
      <div className={styles.change_detail}>
        <Typography variant="body-medium" color={carterColors['text-primary']}>
          {newDisplay}
        </Typography>
        <Typography variant="label-default" color={carterColors['text-tertiary']}>
          Previously {oldDisplay}
        </Typography>
      </div>
    );
  }

  return (
    <div className={styles.change_detail}>
      <Typography variant="body-medium" color={carterColors['text-secondary']}>
        {change.entityName ?? change.fieldKey}
      </Typography>
      <span className={styles.diff_value}>
        <span className={styles.old_value}>{oldDisplay}</span>
        <span className={styles.arrow} aria-hidden>
          →
        </span>
        <span className={styles.new_value}>{newDisplay}</span>
      </span>
    </div>
  );
};

const ChangeGroupSection: React.FC<{
  group: PendingChangeGroup;
  selectedIds: Set<string>;
  channelLogoByCode: Record<string, string | undefined>;
  fallbackDspCode?: string;
  onGroupToggle: (checked: boolean) => void;
  onChangeToggle: (changeId: string, checked: boolean) => void;
}> = ({ group, selectedIds, channelLogoByCode, fallbackDspCode, onGroupToggle, onChangeToggle }) => {
  const groupSelectedCount = group.changes.filter(c => selectedIds.has(c.id)).length;
  const allSelected = groupSelectedCount === group.changes.length;
  const indeterminate = groupSelectedCount > 0 && !allSelected;
  const isPlacementGroup = group.changeKind === UnifiedPendingChangeKind.Placement;
  const isDateGroup = group.changeKind === UnifiedPendingChangeKind.Date;
  const isBudgetGroup =
    group.changeKind === UnifiedPendingChangeKind.BudgetIncrease ||
    group.changeKind === UnifiedPendingChangeKind.BudgetDecrease;
  const groupLabel = isPlacementGroup ? getPlacementGroupLabel(group.changes, fallbackDspCode) : group.label;

  return (
    <Accordion
      label={
        <div className={styles.accordion_title}>
          <Checkbox
            checked={allSelected}
            indeterminate={indeterminate}
            onCheckedChange={onGroupToggle}
            onClick={e => e.stopPropagation()}
          />
          <Typography variant="body-strong" color={carterColors['text-primary']}>
            {groupLabel}
          </Typography>
          <Typography variant="label-default" color={carterColors['text-tertiary']}>
            ({groupSelectedCount}/{group.changes.length})
          </Typography>
        </div>
      }
      variant="filled"
      defaultOpen
    >
      <div className={styles.group_body}>
        {isDateGroup ? (
          <RepublishDateChangesGroupBody
            changes={group.changes}
            selectedIds={selectedIds}
            onChangeToggle={onChangeToggle}
          />
        ) : isBudgetGroup ? (
          <RepublishBudgetChangesGroupBody
            changes={group.changes}
            isIncrease={group.changeKind === UnifiedPendingChangeKind.BudgetIncrease}
            selectedIds={selectedIds}
            onChangeToggle={onChangeToggle}
          />
        ) : (
          group.changes.map(change => (
            <div key={change.id} className={isPlacementGroup ? styles.placement_change_row : styles.change_row}>
              {!(isPlacementGroup && group.changes.length === 1) && (
                <Checkbox
                  checked={selectedIds.has(change.id)}
                  onCheckedChange={checked => onChangeToggle(change.id, checked)}
                />
              )}
              {isPlacementGroup ? (
                <PlacementChangeBody
                  change={change}
                  channelLogoByCode={channelLogoByCode}
                  fallbackDspCode={fallbackDspCode}
                  showEntityName={group.changes.length > 1}
                />
              ) : (
                renderChangeBody(change)
              )}
            </div>
          ))
        )}
      </div>
    </Accordion>
  );
};

const RepublishPendingChangesModal: React.FC<RepublishPendingChangesModalProps> = ({
  open,
  pendingChanges,
  dspChannels,
  onCancel,
  onNext,
  isSubmitting,
}) => {
  const groups = useMemo(() => groupPendingChangesByKind(pendingChanges), [pendingChanges]);
  const allIds = useMemo(() => pendingChanges.map(c => c.id), [pendingChanges]);
  const channelLogoByCode = useMemo(() => {
    const map: Record<string, string | undefined> = {};
    dspChannels?.forEach(channel => {
      if (channel?.code && channel.logoUrl) {
        map[channel.code] = channel.logoUrl;
      }
    });
    return map;
  }, [dspChannels]);
  const fallbackDspCode = dspChannels?.find(channel => channel?.code)?.code ?? undefined;
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!open) return;
    setSelectedIds(new Set(allIds));
  }, [open, allIds]);

  const selectedCount = selectedIds.size;
  const allSelected = selectedCount > 0 && selectedCount === allIds.length;
  const selectAllIndeterminate = selectedCount > 0 && selectedCount < allIds.length;

  const handleSelectAll = (checked: boolean) => {
    setSelectedIds(checked ? new Set(allIds) : new Set());
  };

  const handleGroupToggle = (group: PendingChangeGroup, checked: boolean) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      group.changes.forEach(change => {
        if (checked) next.add(change.id);
        else next.delete(change.id);
      });
      return next;
    });
  };

  const handleChangeToggle = (changeId: string, checked: boolean) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (checked) next.add(changeId);
      else next.delete(changeId);
      return next;
    });
  };

  return (
    <UnifiedEditConfirmDialog
      open={open}
      icon={<ClipboardCheck size={20} />}
      title="Select changes to publish"
      description={
        <Typography variant="label-large" color={carterColors['text-tertiary']}>
          Choose which changes to push live to your channels. Unselected changes stay pending.
        </Typography>
      }
      variant="neutral"
      onCancel={onCancel}
      onConfirm={() => onNext(Array.from(selectedIds))}
      confirmLabel="Next"
      cancelLabel="Cancel"
      confirmDisabled={selectedCount === 0}
      isConfirming={isSubmitting}
      width="lg"
      className={styles.dialog}
    >
      <div className={styles.select_all_changes_row}>
        <div className={styles.select_all_changes_left}>
          <Checkbox
            checked={allSelected}
            indeterminate={selectAllIndeterminate}
            onCheckedChange={handleSelectAll}
            aria-label="Select all changes"
          />
          <Typography variant="label-large" color={carterColors['text-primary']}>
            Select all changes
          </Typography>
        </div>
        <Typography variant="label-default" color={carterColors['text-tertiary']}>
          {selectedCount} of {allIds.length} changes selected
        </Typography>
      </div>
      <div className={styles.accordion_list}>
        {groups.map(group => (
          <ChangeGroupSection
            key={group.changeKind}
            group={group}
            selectedIds={selectedIds}
            channelLogoByCode={channelLogoByCode}
            fallbackDspCode={fallbackDspCode}
            onGroupToggle={checked => handleGroupToggle(group, checked)}
            onChangeToggle={handleChangeToggle}
          />
        ))}
      </div>
    </UnifiedEditConfirmDialog>
  );
};

export default RepublishPendingChangesModal;
