/** Channel statuses where toggle/actions stay disabled until DSP processing completes. */
export const CHANNEL_NON_INTERACTIVE_STATUSES = [
  'INITIATED',
  'REINITIATED',
  // 'FAILED', || user can edit on FAILED status
  'ARCHIVED',
  'COMPLETED',
] as const;

/** Media plan root statuses that allow publishing. */
export const MEDIA_PLAN_PUBLISHABLE_STATUSES = ['PENDING', 'PUBLISH_PENDING'] as const;

export const isChannelStatusNonInteractive = (status?: string | null): boolean =>
  CHANNEL_NON_INTERACTIVE_STATUSES.includes(status as (typeof CHANNEL_NON_INTERACTIVE_STATUSES)[number]);

type OffsiteEntityEditFields = {
  canEdit?: boolean | null;
  documentId?: string | null;
  status?: string | null;
};

/** Whether channel-status drawers should render an offsite edit button for an entity. */
export const shouldShowOffsiteEditButton = (
  entity: OffsiteEntityEditFields | null | undefined,
  isActionable?: boolean,
): boolean => Boolean(isActionable) && Boolean(entity?.documentId);

/** Whether an offsite edit button should be disabled (visible but non-interactive). */
export const isOffsiteEditDisabled = (entity: OffsiteEntityEditFields | null | undefined): boolean =>
  !entity?.canEdit || isChannelStatusNonInteractive(entity?.status);

/** Whether channel-status drawers should show offsite edit actions for an entity. */
export const canEditOffsiteEntity = (
  entity: OffsiteEntityEditFields | null | undefined,
  isActionable?: boolean,
): boolean => shouldShowOffsiteEditButton(entity, isActionable) && !isOffsiteEditDisabled(entity);

export const isMediaPlanPublishable = (status?: string | null): boolean =>
  MEDIA_PLAN_PUBLISHABLE_STATUSES.includes(status as (typeof MEDIA_PLAN_PUBLISHABLE_STATUSES)[number]);
