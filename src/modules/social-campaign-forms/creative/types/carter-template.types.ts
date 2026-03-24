export interface CarterTemplateFormData {
  templateId: string;
  [key: string]: any; // Dynamic fields based on templateVariables
}

export interface CarterTemplateVariable {
  name: string;
  variable: string;
  category: 'img' | 'data' | 'title' | 'desc' | 'ctatext' | 'displayurl' | 'rating' | 'price';
  assetType: number | null;
}

export interface CarterTemplate {
  id: string;
  templateName: string;
  channel: string;
  templateVariables?: any;
  htmlContent?: string | null;
  accountId: string;
  createdAt: string;
}

export interface ImageValidationConfig {
  recommendedWidth?: number | null;
  recommendedHeight?: number | null;
  maxWidth?: number | null;
  maxHeight?: number | null;
  recommendedFileSizeKB?: number | null;
  aspectRatio?: string | null;
}

export interface AccountConfiguration {
  minAge?: number | null;
  iabIconConfig?: ImageValidationConfig | null;
  iabLogoConfig?: Array<{
    aspectRatio?: string | null;
    recommendedFileSizeKB?: number | null;
    recommendedHeight?: number | null;
    recommendedWidth?: number | null;
  } | null> | null;
}
