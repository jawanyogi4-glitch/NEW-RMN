import { EnumCtaScenario } from 'types';

export type CampaignCtaHandlers = {
  onAddAdItem?: () => void;
  onResumeCampaign?: () => void;
  onEditCampaign?: () => void;
  onSubmitForApproval?: () => void;
};

/**
 * Maps an onsite campaign CTA scenario to its click handler.
 * Returns undefined when the scenario has no actionable handler, which keeps
 * the CTA button hidden while the informational message still renders.
 */
export const getCampaignCtaHandler = (
  scenario: EnumCtaScenario | null | undefined,
  handlers: CampaignCtaHandlers,
): (() => void) | undefined => {
  switch (scenario) {
    case EnumCtaScenario.CampaignNoAdItems:
      return handlers.onAddAdItem;
    case EnumCtaScenario.CampaignPausedMidFlight:
      return handlers.onResumeCampaign;
    case EnumCtaScenario.CampaignEndDateApproaching:
      return handlers.onEditCampaign;
    case EnumCtaScenario.CampaignAdItemInDraft:
      return handlers.onSubmitForApproval;
    default:
      return undefined;
  }
};
