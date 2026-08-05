import { EnumCtaScenario } from 'types';
import { getAdItemCtaHandler, AdItemCtaHandlers } from '@/modules/ad-item-details/helper/ad-item-cta.helper';

describe('getAdItemCtaHandler', () => {
  const buildHandlers = (): Required<AdItemCtaHandlers> => ({
    onAddCreative: jest.fn(),
    onResumeAdItem: jest.fn(),
    onEditAdItem: jest.fn(),
    onIncreaseBudget: jest.fn(),
    onSubmitForApproval: jest.fn(),
    onViewRequest: jest.fn(),
    onReviewCreatives: jest.fn(),
  });

  it('maps AD_ITEM_NO_CREATIVES to onAddCreative', () => {
    const handlers = buildHandlers();
    expect(getAdItemCtaHandler(EnumCtaScenario.AdItemNoCreatives, handlers)).toBe(handlers.onAddCreative);
  });

  it('maps AD_ITEM_PAUSED_MID_FLIGHT to onResumeAdItem', () => {
    const handlers = buildHandlers();
    expect(getAdItemCtaHandler(EnumCtaScenario.AdItemPausedMidFlight, handlers)).toBe(handlers.onResumeAdItem);
  });

  it('maps AD_ITEM_BUDGET_ABOUT_TO_BE_OVER to onIncreaseBudget', () => {
    const handlers = buildHandlers();
    expect(getAdItemCtaHandler(EnumCtaScenario.AdItemBudgetAboutToBeOver, handlers)).toBe(handlers.onIncreaseBudget);
  });

  it.each([EnumCtaScenario.AdItemEndDateApproaching])('maps %s to onEditAdItem', scenario => {
    const handlers = buildHandlers();
    expect(getAdItemCtaHandler(scenario, handlers)).toBe(handlers.onEditAdItem);
  });

  it.each([EnumCtaScenario.AdItemDenied, EnumCtaScenario.AdItemLiveLastEditDenied])(
    'maps %s to onEditAdItem',
    scenario => {
      const handlers = buildHandlers();
      expect(getAdItemCtaHandler(scenario, handlers)).toBe(handlers.onEditAdItem);
    },
  );

  it.each([
    EnumCtaScenario.AdItemCreatedNeverSubmitted,
    EnumCtaScenario.AdItemLiveUnsubmittedDraft,
    EnumCtaScenario.CreativeAllDraft,
    EnumCtaScenario.CreativeLiveUnsubmittedDraft,
  ])('maps %s to onSubmitForApproval', scenario => {
    const handlers = buildHandlers();
    expect(getAdItemCtaHandler(scenario, handlers)).toBe(handlers.onSubmitForApproval);
  });

  it.each([EnumCtaScenario.AdItemLiveEditPendingApproval, EnumCtaScenario.CreativeLiveEditPending])(
    'maps %s to onViewRequest',
    scenario => {
      const handlers = buildHandlers();
      expect(getAdItemCtaHandler(scenario, handlers)).toBe(handlers.onViewRequest);
    },
  );

  it.each([
    EnumCtaScenario.CreativeOneOrMoreDenied,
    EnumCtaScenario.CreativeLiveLastEditDenied,
    EnumCtaScenario.CreativeEndedBeforeApproved,
  ])('maps creative-level scenario %s to onReviewCreatives', scenario => {
    const handlers = buildHandlers();
    expect(getAdItemCtaHandler(scenario, handlers)).toBe(handlers.onReviewCreatives);
  });

  it('returns undefined for AD_ITEM_PENDING_FIRST_TIME (no CTA action)', () => {
    expect(getAdItemCtaHandler(EnumCtaScenario.AdItemPendingFirstTime, buildHandlers())).toBeUndefined();
  });

  it('returns undefined for a campaign scenario (wrong entity)', () => {
    expect(getAdItemCtaHandler(EnumCtaScenario.CampaignNoAdItems, buildHandlers())).toBeUndefined();
  });

  it('returns undefined for null / undefined scenario', () => {
    const handlers = buildHandlers();
    expect(getAdItemCtaHandler(null, handlers)).toBeUndefined();
    expect(getAdItemCtaHandler(undefined, handlers)).toBeUndefined();
  });

  it('invokes the mapped handler when called', () => {
    const handlers = buildHandlers();
    getAdItemCtaHandler(EnumCtaScenario.AdItemPausedMidFlight, handlers)?.();
    expect(handlers.onResumeAdItem).toHaveBeenCalledTimes(1);
  });
});
