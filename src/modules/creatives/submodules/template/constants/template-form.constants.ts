import { IabVariableCategory, LeadFieldCategory, OffsiteTemplateCardVariableType, VariableType } from 'types';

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

export const LEAD_FIELD_CATEGORY_OPTIONS = [
  { label: 'Intro - Screen', value: LeadFieldCategory.IntroScreen },
  { label: 'Questions', value: LeadFieldCategory.Questions },
  { label: 'Privacy Policy', value: LeadFieldCategory.PrivacyPolicy },
  { label: 'Thank Your Screen', value: LeadFieldCategory.ThankYouScreen },
];

const OFFSITE_CARD_VARIABLE_TYPE_LABELS: Record<keyof typeof OffsiteTemplateCardVariableType, string> = {
  Boolean: 'Boolean',
  Image: 'Image',
  Number: 'Number',
  Text: 'Text',
  Url: 'URL',
  Video: 'Video',
  Mcq: 'Multiple Choice',
};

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
