import { EnumCtaScenario } from 'types';

export type AdItemCtaHandlers = {
  onAddCreative?: () => void;
  onResumeAdItem?: () => void;
  onEditAdItem?: () => void;
  onIncreaseBudget?: () => void;
  onSubmitForApproval?: () => void;
  onViewRequest?: () => void;
  onReviewCreatives?: () => void;
};

/**
 * Maps an onsite ad item CTA scenario (including creative-level scenarios that
 * surface on the ad item page) to its click handler. Returns undefined when the
 * scenario has no actionable handler, so the message renders without a button.
 */
export const getAdItemCtaHandler = (
  scenario: EnumCtaScenario | null | undefined,
  handlers: AdItemCtaHandlers,
): (() => void) | undefined => {
  switch (scenario) {
    case EnumCtaScenario.AdItemNoCreatives:
      return handlers.onAddCreative;
    case EnumCtaScenario.AdItemPausedMidFlight:
      return handlers.onResumeAdItem;
    case EnumCtaScenario.AdItemBudgetAboutToBeOver:
      return handlers.onIncreaseBudget;
    case EnumCtaScenario.AdItemEndDateApproaching:
    case EnumCtaScenario.AdItemDenied:
    case EnumCtaScenario.AdItemLiveLastEditDenied:
      return handlers.onEditAdItem;
    case EnumCtaScenario.AdItemCreatedNeverSubmitted:
    case EnumCtaScenario.AdItemLiveUnsubmittedDraft:
    case EnumCtaScenario.CreativeAllDraft:
    case EnumCtaScenario.CreativeLiveUnsubmittedDraft:
      return handlers.onSubmitForApproval;
    case EnumCtaScenario.AdItemLiveEditPendingApproval:
    case EnumCtaScenario.CreativeLiveEditPending:
      return handlers.onViewRequest;
    case EnumCtaScenario.CreativeOneOrMoreDenied:
    case EnumCtaScenario.CreativeLiveLastEditDenied:
    case EnumCtaScenario.CreativeEndedBeforeApproved:
      return handlers.onReviewCreatives;
    default:
      return undefined;
  }
};
