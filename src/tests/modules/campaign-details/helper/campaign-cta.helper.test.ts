import { EnumCtaScenario } from 'types';
import { getCampaignCtaHandler, CampaignCtaHandlers } from '@/modules/campaign-details/helper/campaign-cta.helper';

describe('getCampaignCtaHandler', () => {
  const buildHandlers = (): Required<CampaignCtaHandlers> => ({
    onAddAdItem: jest.fn(),
    onResumeCampaign: jest.fn(),
    onEditCampaign: jest.fn(),
    onSubmitForApproval: jest.fn(),
  });

  it('maps CAMPAIGN_NO_AD_ITEMS to onAddAdItem', () => {
    const handlers = buildHandlers();
    expect(getCampaignCtaHandler(EnumCtaScenario.CampaignNoAdItems, handlers)).toBe(handlers.onAddAdItem);
  });

  it('maps CAMPAIGN_PAUSED_MID_FLIGHT to onResumeCampaign', () => {
    const handlers = buildHandlers();
    expect(getCampaignCtaHandler(EnumCtaScenario.CampaignPausedMidFlight, handlers)).toBe(handlers.onResumeCampaign);
  });

  it('maps CAMPAIGN_END_DATE_APPROACHING to onEditCampaign', () => {
    const handlers = buildHandlers();
    expect(getCampaignCtaHandler(EnumCtaScenario.CampaignEndDateApproaching, handlers)).toBe(handlers.onEditCampaign);
  });

  it('maps CAMPAIGN_AD_ITEM_IN_DRAFT to onSubmitForApproval', () => {
    const handlers = buildHandlers();
    expect(getCampaignCtaHandler(EnumCtaScenario.CampaignAdItemInDraft, handlers)).toBe(handlers.onSubmitForApproval);
  });

  it('invokes the mapped handler when called', () => {
    const handlers = buildHandlers();
    getCampaignCtaHandler(EnumCtaScenario.CampaignNoAdItems, handlers)?.();
    expect(handlers.onAddAdItem).toHaveBeenCalledTimes(1);
  });

  it('returns undefined for an ad item scenario (wrong entity)', () => {
    expect(getCampaignCtaHandler(EnumCtaScenario.AdItemNoCreatives, buildHandlers())).toBeUndefined();
  });

  it('returns undefined for null / undefined scenario', () => {
    const handlers = buildHandlers();
    expect(getCampaignCtaHandler(null, handlers)).toBeUndefined();
    expect(getCampaignCtaHandler(undefined, handlers)).toBeUndefined();
  });

  it('returns undefined when the mapped handler is not provided (e.g. resume unavailable)', () => {
    expect(getCampaignCtaHandler(EnumCtaScenario.CampaignPausedMidFlight, {})).toBeUndefined();
  });
});
