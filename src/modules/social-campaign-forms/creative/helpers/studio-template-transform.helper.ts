import { StudioTemplate, StudioTemplateGroup, TemplateFormDataDefaults } from '../types/studio-template.types';

interface ApiTemplate {
  id: string;
  templateName?: string | null;
  templateId?: string | null;
  htmlContent?: string | null;
  imageUrl?: string | null;
  aspectRatio?: string | null;
  heading?: string | null;
  tagline?: string | null;
  description?: string | null;
  price?: number | null;
  productImage?: string | null;
  brandLogo?: string | null;
  backgroundColor?: string | null;
  headingTextColor?: string | null;
  taglineTextColor?: string | null;
  descriptionTextColor?: string | null;
  priceTextColor?: string | null;
  active?: boolean | null;
}

export const transformApiResponseToTemplates = (
  apiResponse: ApiTemplate[][] | null | undefined
): StudioTemplate[] => {
  if (!apiResponse || !Array.isArray(apiResponse)) {
    return [];
  }

  const templates: StudioTemplate[] = [];

  apiResponse.forEach(group => {
    if (!Array.isArray(group)) return;

    group.forEach(template => {
      if (!template || !template.active || !template.id || !template.templateName || !template.aspectRatio || !template.htmlContent) return;

      templates.push({
        id: template.id,
        htmlContent: template.htmlContent,
        templateName: template.templateName,
        aspectRatio: template.aspectRatio,
        image: template.imageUrl || undefined,
        active: template.active,
      });
    });
  });

  return templates;
};

export const transformApiResponseToTemplateGroups = (
  apiResponse: ApiTemplate[][] | null | undefined
): StudioTemplateGroup[] => {
  if (!apiResponse || !Array.isArray(apiResponse)) {
    return [];
  }

  const templateGroups: StudioTemplateGroup[] = [];

  apiResponse.forEach((group, groupIndex) => {
    if (!Array.isArray(group) || group.length === 0) return;

    const firstTemplate = group[0];
    if (!firstTemplate || !firstTemplate.active || !firstTemplate.templateName) return;

    const defaultValues: TemplateFormDataDefaults = {
      heading: firstTemplate.heading ?? null,
      productDescription: null,
      productPrice: firstTemplate.price !== null && firstTemplate.price !== undefined 
        ? `${firstTemplate.price.toFixed(2)}` 
        : null,
      productImage: firstTemplate.productImage ?? null,
      brandLogo: firstTemplate.brandLogo ?? null,
      backgroundColor: firstTemplate.backgroundColor ?? null,
      headingTextColor: firstTemplate.headingTextColor ?? '#ffffff',
      descriptionTextColor: firstTemplate.descriptionTextColor ?? '#ffffff',
      tagline: firstTemplate.tagline ?? null,
      taglineColor: firstTemplate.taglineTextColor ?? '#ffffff',
      description: firstTemplate.description ?? null,
      descriptionColor: firstTemplate.descriptionTextColor ?? '#ffffff',
    };

    const image1to1 = group.find(t => t.aspectRatio === '1:1')?.imageUrl;

    const versions = group
      .filter(t => t && t.active && t.id && t.htmlContent && t.aspectRatio)
      .map(template => ({
        id: template.id!,
        htmlContent: template.htmlContent!,
        aspectRatio: template.aspectRatio!,
        active: template.active!,
      }));

    if (versions.length > 0) {
      templateGroups.push({
        id: String(groupIndex + 1),
        templateName: firstTemplate.templateName,
        image: image1to1 || firstTemplate.imageUrl || undefined,
        defaultValues,
        versions,
        active: true,
      });
    }
  });

  return templateGroups;
};

