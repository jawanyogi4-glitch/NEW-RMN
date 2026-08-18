/** Tab labels double as the `tab` query value, so the deep link stays readable. */
export const ReportingTabs = {
  ONSITE: 'Onsite Report',
  UNIFIED: 'Unified Report',
} as const;

export type ReportingTab = (typeof ReportingTabs)[keyof typeof ReportingTabs];

export const REPORTING_PAGE_DESCRIPTION =
  'Create, schedule, and download reports across your onsite and unified campaigns.';
