import * as yup from 'yup';
import isEqual from 'lodash/isEqual';
import { ChannelCode, EditableTypedTranslation, Geography, UnifiedAdItem, UnifiedGeography } from 'types';
import {
  createOffsiteCampaignValidationSchema,
  isEditableFieldValueEmpty,
} from '../../helpers/offsite-campaign-form.helper';
import { editableTranslationsToFormValues, formatFieldLabel } from '../../helpers/dsp-translation-field.helper';
import {
  OffsiteGeolocationFormValue,
  toOffsiteGeolocationFormValues,
} from '../components/offsite-ad-item-form/common/offsite-ad-item-geolocation/offsite-ad-item-geolocation.helper';

export { isEditableFieldValueEmpty };

export const getKeywordTargetingInfoContent = () => {
  return [
    {
      title: 'Match Types',
      content: [
        <>
          <strong>Exact:</strong> Delivers <strong>only on the exact keyword</strong>
          <br />
        </>,
        <>
          <strong>Phrase:</strong> Delivers when the <strong>phrase matches in user search</strong>, even if other words
          are present.
          <br />
        </>,
        <>
          <strong>Broad:</strong> Delivers based on <strong>contextual match</strong> between targeting and user search
          terms.
          <br />
        </>,
      ],
    },
  ];
};

export const OFFSITE_AD_ITEM_FORM_NOTES = {
  adItemSetup: {
    accordionTitle: 'Ad Item Setup',
    accordionSubtitle:
      'Name your ad item, select which channels it runs on, and choose the ad types. One ad item runs across all selected channels simultaneously.',
    cardTitle: 'Ad Item Setup',
    cardSubtitle: 'Basic identification and scheduling for this ad item',
  },
  budgetBidding: {
    accordionTitle: 'Budget & Bidding',
    accordionSubtitle:
      'Set how much to spend and how to bid. Your bid strategy here overrides the campaign-level objective for this ad item.',
    cardTitle: 'Budget & Bidding',
    cardSubtitle: `Overrides the campaign objective's default bidding for this ad item`,
  },
  targeting: {
    accordionTitle: 'Targeting',
    accordionSubtitle:
      'Define your audience. Targeting applies across all selected channels. Some options only activate on channels that support them.',
    cardTitle: 'Channel Targeting',
    cardSubtitle:
      'Define your audience. Targeting works across all chosen channels, but some options activate only on supported ones.',
  },
  additionalFieldsTitle: 'Additional Fields',
} as const;

export const OFFSITE_AD_ITEM_GEOLOCATION_KEY = 'geolocations';
export const OFFSITE_AD_ITEM_PLACEMENT_KEY = 'placements';
export const OFFSITE_AD_ITEM_KEYWORDS_KEY = 'searchKeywords';
export const OFFSITE_AD_ITEM_NEGATIVE_KEYWORDS_KEY = 'negativeKeywords';

/** TikTok placements use a different model than other DSPs — hide on channel-status ad item edit. */
export const shouldShowOffsiteAdItemPlacement = (dspCode?: string | null): boolean =>
  dspCode !== ChannelCode.Tiktok;

export const OFFSITE_AD_ITEM_GEOLOCATION_KEYS = [
  'locationIds',
  'geoRegionTargetingOptionIds',
  'targetingGeo',
  'locationIds',
  'geolocations',
  'geoTargets',
] as const;

const offsiteAdItemGeolocationKeys = new Set<string>(OFFSITE_AD_ITEM_GEOLOCATION_KEYS);

export const isOffsiteAdItemGeolocationKey = (key: string): boolean => offsiteAdItemGeolocationKeys.has(key);

const offsiteAdItemSpecialTargetingKeys = new Set([
  OFFSITE_AD_ITEM_PLACEMENT_KEY,
  OFFSITE_AD_ITEM_KEYWORDS_KEY,
  OFFSITE_AD_ITEM_NEGATIVE_KEYWORDS_KEY,
  ...OFFSITE_AD_ITEM_GEOLOCATION_KEYS,
]);

const geographyToOffsiteFormValue = (geo: Geography | UnifiedGeography): OffsiteGeolocationFormValue => {
  const locationId = 'locationId' in geo ? geo.locationId : undefined;
  const city = geo.city ?? '';
  const state = geo.state ?? '';
  const country = geo.country ?? '';

  return {
    id: locationId ?? `${country}-${state}-${city}`,
    city,
    state,
    country,
    lat: 'lat' in geo ? geo.lat ?? undefined : undefined,
    lng: 'lng' in geo ? geo.lng ?? undefined : undefined,
    rangeInKms: geo.rangeInKms ?? undefined,
  };
};

export const getOffsiteGeolocationFromUnifiedAdItem = (
  adItem?: UnifiedAdItem | null,
): OffsiteGeolocationFormValue[] => {
  if (!adItem) return [];

  const geoLocation = (adItem as UnifiedAdItem & { geoLocation?: Array<Geography | null> }).geoLocation;
  const geographies = adItem.geographies;

  const source =
    (Array.isArray(geoLocation) && geoLocation.length > 0 && geoLocation) ||
    (Array.isArray(geographies) && geographies.length > 0 && geographies) ||
    [];

  return source.filter((geo): geo is Geography | UnifiedGeography => geo != null).map(geographyToOffsiteFormValue);
};

export const getOffsiteAdItemGeolocationInitialValue = (
  translations: EditableTypedTranslation[],
  unifiedAdItem?: UnifiedAdItem | null,
): OffsiteGeolocationFormValue[] => {
  const fromUnifiedAdItem = getOffsiteGeolocationFromUnifiedAdItem(unifiedAdItem);
  if (fromUnifiedAdItem.length > 0) return fromUnifiedAdItem;

  const geolocationTranslation = translations.find(field => isOffsiteAdItemGeolocationKey(field.key));
  return toOffsiteGeolocationFormValues(geolocationTranslation?.value);
};

export const buildOffsiteAdItemFormInitialValues = (
  translations: EditableTypedTranslation[],
  timeZone: string,
  unifiedAdItem?: UnifiedAdItem | null,
): Record<string, unknown> => {
  const formValues = editableTranslationsToFormValues(translations, timeZone);

  if (translations.some(field => isOffsiteAdItemGeolocationKey(field.key))) {
    formValues[OFFSITE_AD_ITEM_GEOLOCATION_KEY] = getOffsiteAdItemGeolocationInitialValue(translations, unifiedAdItem);
  }

  OFFSITE_AD_ITEM_GEOLOCATION_KEYS.forEach(key => {
    if (key !== OFFSITE_AD_ITEM_GEOLOCATION_KEY) delete formValues[key];
  });

  return formValues;
};

export const isOffsiteAdItemGeolocationChanged = (
  values: Record<string, unknown>,
  initialValues: Record<string, unknown>,
): boolean => !isEqual(values[OFFSITE_AD_ITEM_GEOLOCATION_KEY], initialValues[OFFSITE_AD_ITEM_GEOLOCATION_KEY]);

export const createOffsiteAdItemValidationSchema = (
  translations: Array<EditableTypedTranslation>,
  dspCode?: string | null,
) => {
  const applicableTranslations = shouldShowOffsiteAdItemPlacement(dspCode)
    ? translations
    : translations.filter(field => field.key !== OFFSITE_AD_ITEM_PLACEMENT_KEY);
  const nonGeolocationTranslations = applicableTranslations.filter(field => !isOffsiteAdItemGeolocationKey(field.key));
  const geolocationField = applicableTranslations.find(
    field => isOffsiteAdItemGeolocationKey(field.key) && field.isEditable,
  );
  const baseSchema = createOffsiteCampaignValidationSchema(nonGeolocationTranslations);

  if (!geolocationField) return baseSchema;

  const label = formatFieldLabel(OFFSITE_AD_ITEM_GEOLOCATION_KEY);
  return baseSchema.shape({
    [OFFSITE_AD_ITEM_GEOLOCATION_KEY]: yup
      .mixed()
      .test('required', `${label} is required`, value => !isEditableFieldValueEmpty(value, geolocationField)),
  });
};

export const groupOffsiteAdItemFields = (
  translations: EditableTypedTranslation[],
  dspCode?: string | null,
) => {
  const basicFieldsKeys = new Set(['name', 'startDate', 'endDate', 'adAccountId', 'campaignId']);
  const showPlacement = shouldShowOffsiteAdItemPlacement(dspCode);

  const groupedFields = translations.reduce(
    (acc, field) => {
      if (basicFieldsKeys.has(field.key)) acc.basicFields.push(field);
      else if (field.type === 'BID_AND_BUDGET') acc.budgetFields.push(field);
      else if (field.type === 'TARGETING') {
        if (isOffsiteAdItemGeolocationKey(field.key)) {
          acc.geolocationField ??= field;
        } else if (field.key === OFFSITE_AD_ITEM_PLACEMENT_KEY && showPlacement) {
          acc.placementField = field;
        } else if (field.key === OFFSITE_AD_ITEM_KEYWORDS_KEY) acc.keywordsField = field;
        else if (field.key === OFFSITE_AD_ITEM_NEGATIVE_KEYWORDS_KEY) acc.negativeKeywordsField = field;
        else if (!offsiteAdItemSpecialTargetingKeys.has(field.key)) acc.targetingFields.push(field);
      } else acc.otherFields.push(field);
      return acc;
    },
    {
      basicFields: [],
      budgetFields: [],
      targetingFields: [],
      geolocationField: undefined,
      placementField: undefined,
      keywordsField: undefined,
      negativeKeywordsField: undefined,
      otherFields: [],
    } as {
      basicFields: EditableTypedTranslation[];
      budgetFields: EditableTypedTranslation[];
      targetingFields: EditableTypedTranslation[];
      geolocationField?: EditableTypedTranslation;
      placementField?: EditableTypedTranslation;
      keywordsField?: EditableTypedTranslation;
      negativeKeywordsField?: EditableTypedTranslation;
      otherFields: EditableTypedTranslation[];
    },
  );

  return groupedFields;
};
