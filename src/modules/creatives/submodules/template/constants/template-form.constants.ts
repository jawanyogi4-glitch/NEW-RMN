import {
  ChannelCode,
  IabVariableCategory,
  LeadFieldCategory,
  OffsiteTemplateCardVariableType,
  VariableType,
} from 'types';

import { Hash, Image, Link, ListChecks, ToggleLeft, Type, Video, type LucideIcon } from 'lucide-react';

export type OffsiteTemplateChannelAdTypes = {
  placements: { label: string; value: string }[];
  adTypes: { label: string; value: string }[];
};

export const TYPE_OPTIONS = Object.entries(VariableType).map(item => ({ label: item[0], value: item[1] }));

export const IAB_VARIABLE_GROUP_OPTIONS = [
  { label: 'General', value: IabVariableCategory.General },
  { label: 'Lead Generation', value: IabVariableCategory.Lead },
];

/** DSP channels that support Lead Gen native templates. */
export const LEAD_GEN_SUPPORTED_CHANNEL_CODES: ReadonlySet<ChannelCode> = new Set([
  ChannelCode.MetaFacebook,
  ChannelCode.MetaInstagram,
  ChannelCode.Snapchat,
]);

export const LEAD_FIELD_CATEGORY_OPTIONS = [
  { label: 'Intro - Screen', value: LeadFieldCategory.IntroScreen },
  { label: 'Questions', value: LeadFieldCategory.Questions },
  { label: 'Privacy Policy', value: LeadFieldCategory.PrivacyPolicy },
  { label: 'Thank Your Screen', value: LeadFieldCategory.ThankYouScreen },
];

/** Maximum general cards (Featured + Card 2…); Lead Form is not counted toward this limit. */
export const MAX_NATIVE_TEMPLATE_GENERAL_CARDS = 10;

export function canAddNativeTemplateGeneralCard(cards: ReadonlyArray<unknown>): boolean {
  return cards.length < MAX_NATIVE_TEMPLATE_GENERAL_CARDS;
}

export function isNativeTemplateGeneralCardLimitExceeded(cards: ReadonlyArray<unknown>): boolean {
  return cards.length > MAX_NATIVE_TEMPLATE_GENERAL_CARDS;
}

const OFFSITE_CARD_VARIABLE_TYPE_LABELS: Record<keyof typeof OffsiteTemplateCardVariableType, string> = {
  Boolean: 'Boolean',
  Image: 'Image',
  Number: 'Number',
  Text: 'Text',
  Url: 'URL',
  Video: 'Video',
  Mcq: 'MCQ',
};

/** Maximum MCQ options when creating an offsite template variable. */
export const MAX_MCQ_OPTIONS = 10;

/** Minimum MCQ options required. */
export const MIN_MCQ_OPTIONS = 2;

/** MCQ fields with more options than this use CarterSelect / CarterMultiSelect instead of card tiles. */
export const MCQ_CARD_SELECTION_MAX_OPTIONS = 5;

export const OFFSITE_CARD_VARIABLE_TYPE_GRID_OPTIONS = (
  Object.keys(OffsiteTemplateCardVariableType) as Array<keyof typeof OffsiteTemplateCardVariableType>
).map(key => ({
  label: OFFSITE_CARD_VARIABLE_TYPE_LABELS[key],
  value: OffsiteTemplateCardVariableType[key],
}));

export const OFFSITE_CARD_VARIABLE_TYPE_ICONS: Record<OffsiteTemplateCardVariableType, LucideIcon> = {
  [OffsiteTemplateCardVariableType.Boolean]: ToggleLeft,
  [OffsiteTemplateCardVariableType.Image]: Image,
  [OffsiteTemplateCardVariableType.Number]: Hash,
  [OffsiteTemplateCardVariableType.Text]: Type,
  [OffsiteTemplateCardVariableType.Url]: Link,
  [OffsiteTemplateCardVariableType.Video]: Video,
  [OffsiteTemplateCardVariableType.Mcq]: ListChecks,
};
