import { PlacementAssetItem } from './creative-studio.d';

export interface StudioTemplate {
  id: string;
  htmlContent: string;
  templateName: string;
  aspectRatio: string;
  image?: string;
  active: boolean;
}

export interface StudioTemplateGroup {
  id: string;
  templateName: string;
  image?: string;
  defaultValues: TemplateFormDataDefaults;
  versions: Omit<StudioTemplate, 'templateName' | 'image'>[];
  active: boolean;
}

export interface TemplateFormData {
  heading: string;
  productDescription: string;
  productPrice: string;
  productImage: string;
  brandLogo: string;
  backgroundColor: string;
  headingTextColor: string;
  descriptionTextColor: string;
  tagline: string;
  taglineColor: string;
  description: string;
  descriptionColor: string;
}

// Type for default values that allows null to indicate field should be hidden
export type TemplateFormDataDefaults = {
  [K in keyof TemplateFormData]?: TemplateFormData[K] | null;
};

export interface TemplateDetailsFormProps {
  selectedTemplate: { id: string; templateName: string } | null;
  onSave: (formData: TemplateFormData) => void;
  disabled?: boolean;
  initialFormData?: TemplateFormData | null;
  defaultValues?: TemplateFormDataDefaults | null; // Original default values with nulls preserved
  setHasFieldEdited?: (edited: boolean) => void;
}

export interface TemplateAssignmentResult {
  placementAssetMap: Map<string, PlacementAssetItem>;
  hasMatches: boolean;
}

