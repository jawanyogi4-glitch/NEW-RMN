type MediaPlanDisplayField = { fieldKey?: string; label?: string };

const normalizeFieldToken = (value?: string) => (value ?? '').replace(/[^a-z0-9]/gi, '').toLowerCase();

const getFieldToken = (field: MediaPlanDisplayField) =>
  normalizeFieldToken(field.fieldKey) || normalizeFieldToken(field.label);

/** Snapchat uses scheduleStartTime; DV360 may use campaignStartDate / startDateTime. */
const isStartDateOverlapToken = (token: string) =>
  /^(campaign|flight|schedule)?starts?(at|date|time|datetime)?$/.test(token);

const isEndDateOverlapToken = (token: string) =>
  /^(campaign|flight|schedule)?ends?(at|date|time|datetime)?$/.test(token);

/** TikTok uses `budget`; DV360 may use campaignBudget / budgetAmountMicros. Keep budgetMode, dailyBudget, currency. */
const isBudgetAmountOverlapToken = (token: string) =>
  /^(total|campaign|lifetime)?budget(amount)?(micro)?s?$/.test(token);

/** TTD/Walmart emit both `channel` and `channels` (or dspChannel). */
const isChannelOverlapToken = (token: string) => /^(dsp)?channels?(code|name)?$/.test(token);

const isCampaignScalarOverlapToken = (token: string) =>
  isStartDateOverlapToken(token) || isEndDateOverlapToken(token) || isBudgetAmountOverlapToken(token);

const getDedupeIdentity = (field: MediaPlanDisplayField): string => {
  const token = getFieldToken(field);
  if (!token) return '';
  if (isChannelOverlapToken(token)) return 'channel';
  if (isStartDateOverlapToken(token)) return 'startdate';
  if (isEndDateOverlapToken(token)) return 'enddate';
  if (isBudgetAmountOverlapToken(token)) return 'budget';
  return token;
};

const filterOverlappingScalarFields = <T extends MediaPlanDisplayField>(
  fields: T[],
  renderedScalarFields?: MediaPlanDisplayField[],
): T[] => {
  const renderedIdentities = new Set((renderedScalarFields ?? []).map(getDedupeIdentity).filter(Boolean));

  return fields.filter(field => {
    const token = getFieldToken(field);
    if (!token) return true;
    if (renderedIdentities.size > 0) {
      const identity = getDedupeIdentity(field);
      return !identity || !renderedIdentities.has(identity);
    }
    return !isCampaignScalarOverlapToken(token);
  });
};

export const filterBidBudgetFieldsForScalarOverlap = <T extends MediaPlanDisplayField>(
  fields: T[],
  renderedScalarFields?: MediaPlanDisplayField[],
): T[] => filterOverlappingScalarFields(fields, renderedScalarFields);

export const filterCampaignFieldsForScalarOverlap = <T extends MediaPlanDisplayField>(
  fields: T[],
  renderedScalarFields?: MediaPlanDisplayField[],
): T[] => filterOverlappingScalarFields(fields, renderedScalarFields);

export const dedupeFieldsByKey = <T extends MediaPlanDisplayField>(fields: T[]): T[] => {
  const seen = new Set<string>();
  return fields.filter(field => {
    const identity = getDedupeIdentity(field);
    if (!identity) return true;
    if (seen.has(identity)) return false;
    seen.add(identity);
    return true;
  });
};
