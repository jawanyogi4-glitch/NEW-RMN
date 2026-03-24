import DOMPurify from 'dompurify';
import { TemplateFormData, StudioTemplate, TemplateAssignmentResult, TemplateFormDataDefaults, StudioTemplateGroup } from '../types/studio-template.types';
import { PlacementAssetItem } from '../types/creative-studio.d';
import { PlacementWithSelected } from '../../ad-item/helper/placement.types';
import { getPlacementMeta, normalizeAspectRatio } from './creative-studio.helper';

export const injectTemplateData = (
  htmlTemplate: string,
  formData: TemplateFormData,
  aspectRatio: string
): string => {
  let injectedHtml = htmlTemplate;

  if (!formData.productDescription || formData.productDescription.trim() === '') {
    injectedHtml = injectedHtml.replace(/\{\{#if DESCRIPTION\}\}[\s\S]*?\{\{\/if\}\}/g, '');
  } else {
    injectedHtml = injectedHtml.replace(/\{\{#if DESCRIPTION\}\}/g, '');
    injectedHtml = injectedHtml.replace(/\{\{\/if\}\}/g, '');
  }

  const backgroundColor = formData.backgroundColor || '#667eea';
  const headingColor = formData.headingTextColor || '#ffffff';
  const descriptionColor = formData.descriptionTextColor || '#ffffff';
  const priceColor = formData.descriptionTextColor || '#ffffff';
  const taglineColor = formData.taglineColor || '#ffffff';
  const newDescriptionColor = formData.descriptionColor || '#ffffff';
  
  injectedHtml = injectedHtml.replace(/\{\{#if PRICE\}\}([\s\S]*?)\{\{\/if\}\}/g, (match, priceContent) => {
    const updatedPriceContent = priceContent.replace(/\{\{HEADING_COLOR\}\}/g, '{{PRICE_COLOR}}');
    return `{{#if PRICE}}${updatedPriceContent}{{/if}}`;
  });

  if (!formData.productPrice || formData.productPrice.trim() === '') {
    injectedHtml = injectedHtml.replace(/\{\{#if PRICE\}\}[\s\S]*?\{\{\/if\}\}/g, '');
  } else {
    injectedHtml = injectedHtml.replace(/\{\{#if PRICE\}\}/g, '');
    injectedHtml = injectedHtml.replace(/\{\{\/if\}\}/g, '');
  }

  injectedHtml = injectedHtml.replace(/\{\{HEADING\}\}/g, DOMPurify.sanitize(formData.heading || ''));
  injectedHtml = injectedHtml.replace(/\{\{DESCRIPTION\}\}/g, DOMPurify.sanitize(formData.description || formData.productDescription || ''));
  injectedHtml = injectedHtml.replace(/\{\{PRICE\}\}/g, DOMPurify.sanitize(formData.productPrice || ''));
  injectedHtml = injectedHtml.replace(/\{\{PRODUCT_IMAGE\}\}/g, DOMPurify.sanitize(formData.productImage || '', { ALLOWED_TAGS: [], ALLOWED_ATTR: [] }));
  injectedHtml = injectedHtml.replace(/\{\{BRAND_LOGO\}\}/g, DOMPurify.sanitize(formData.brandLogo || '', { ALLOWED_TAGS: [], ALLOWED_ATTR: [] }));
  injectedHtml = injectedHtml.replace(/\{\{TAGLINE\}\}/g, DOMPurify.sanitize(formData.tagline || ''));
  
  injectedHtml = injectedHtml.replace(/\{\{BACKGROUND_COLOR\}\}/g, backgroundColor);
  injectedHtml = injectedHtml.replace(/\{\{HEADING_COLOR\}\}/g, headingColor);
  injectedHtml = injectedHtml.replace(/\{\{PRICE_COLOR\}\}/g, priceColor);
  injectedHtml = injectedHtml.replace(/\{\{DESCRIPTION_COLOR\}\}/g, newDescriptionColor || descriptionColor);
  injectedHtml = injectedHtml.replace(/\{\{TAGLINE_COLOR\}\}/g, taglineColor);
  injectedHtml = injectedHtml.replace(/\{\{ASPECT_RATIO\}\}/g, aspectRatio || '');

  return injectedHtml;
};

export const htmlToDataUrl = (htmlContent: string): string => {
  return `data:text/html;charset=utf-8,${encodeURIComponent(htmlContent)}`;
};

export const isHtmlTemplate = (url: string | undefined): boolean => {
  return url?.startsWith('data:text/html') ?? false;
};

export const extractHtmlFromDataUrl = (dataUrl: string): string | null => {
  if (!dataUrl.startsWith('data:text/html')) {
    return null;
  }

  try {
    const match = dataUrl.match(/data:text\/html[^,]*,?(.+)$/);
    if (match && match[1]) {
      return decodeURIComponent(match[1]);
    }
  } catch {
    return null;
  }

  return null;
};

export const groupTemplatesByAspectRatio = (
  templates: StudioTemplate[],
  templateName: string
): Map<string, StudioTemplate> => {
  const templateVersions = templates.filter(t => t.templateName === templateName);
  const templateByAspectRatio = new Map<string, StudioTemplate>();

  templateVersions.forEach(t => {
    templateByAspectRatio.set(t.aspectRatio, t);
  });

  return templateByAspectRatio;
};

export const assignTemplatesToPlacements = (
  selectedPlacements: PlacementWithSelected[],
  templateVersions: Map<string, StudioTemplate>,
  formData: TemplateFormData,
  allPlacements: PlacementWithSelected[],
  existingPlacementAssets: PlacementAssetItem[],
  creativeStudioTemplateId?: string
): TemplateAssignmentResult => {
  const placementAssetMap = new Map<string, PlacementAssetItem>();
  
  existingPlacementAssets.forEach(a => {
    placementAssetMap.set(String(a.placement_id), a);
  });

  let hasMatches = false;

  // Convert formData to templateVariables (Record<string, string>)
  const templateVariables: Record<string, string> = {};
  Object.keys(formData).forEach((key) => {
    const fieldName = key as keyof TemplateFormData;
    const value = formData[fieldName];
    if (value !== undefined && value !== null && value !== '') {
      templateVariables[fieldName] = String(value);
    }
  });

  for (const placement of selectedPlacements) {
      const placementId = getPlacementId(placement);

    const placementMeta = getPlacementMeta(placementId, allPlacements);
    const placementAspectRatio = normalizeAspectRatio(String(placementMeta?.aspectRatio || ''));

    const matchingTemplate = templateVersions.get(placementAspectRatio);

    if (matchingTemplate) {
      const injectedHtml = injectTemplateData(matchingTemplate.htmlContent, formData, placementAspectRatio);
      const htmlDataUrl = htmlToDataUrl(injectedHtml);

      placementAssetMap.set(placementId, {
        placement_id: placementId,
        asset_url: htmlDataUrl,
        aspect_ratio: placementAspectRatio,
        templateId: matchingTemplate.id,
        templateVariables: Object.keys(templateVariables).length > 0 ? templateVariables : undefined,
        creativeStudioTemplateId: creativeStudioTemplateId,
      });
      hasMatches = true;
    }
  }

  return {
    placementAssetMap,
    hasMatches,
  };
};

export const getPlacementId = (placement: PlacementWithSelected | { placement_id?: string | number }): string => {
  return String(
    (placement as PlacementWithSelected).placementId ??
    (placement as { placement_id?: string | number }).placement_id
  );
};

export const getPlacementAssetsFromValues = (values: unknown): PlacementAssetItem[] => {
  const placementAssets = (values as { placementAsset?: unknown })?.placementAsset;
  return Array.isArray(placementAssets) ? (placementAssets as PlacementAssetItem[]) : [];
};


export const createDefaultFormData = (defaultValues: TemplateFormDataDefaults | Partial<TemplateFormDataDefaults>): TemplateFormData => {
  return {
    heading: defaultValues.heading ?? '',
    productDescription: defaultValues.productDescription ?? '',
    productPrice: defaultValues.productPrice ?? '',
    productImage: defaultValues.productImage ?? '',
    brandLogo: defaultValues.brandLogo ?? '',
    backgroundColor: defaultValues.backgroundColor ?? '#667eea',
    headingTextColor: defaultValues.headingTextColor ?? '#ffffff',
    descriptionTextColor: defaultValues.descriptionTextColor ?? '#ffffff',
    tagline: defaultValues.tagline ?? '',
    taglineColor: defaultValues.taglineColor ?? '#ffffff',
    description: defaultValues.description ?? '',
    descriptionColor: defaultValues.descriptionColor ?? '#ffffff',
  };
};

export const mergeEditedFieldsWithDefaults = (
  defaultFormData: TemplateFormData,
  editedFields: Map<keyof TemplateFormData, string>,
  defaultValues: TemplateFormDataDefaults | null | undefined
): TemplateFormData => {
  const mergedFormData: TemplateFormData = { ...defaultFormData };
  
  if (defaultValues) {
    editedFields.forEach((editedValue, fieldName) => {
      const fieldExistsInNewTemplate = defaultValues[fieldName] !== null && 
                                       defaultValues[fieldName] !== undefined;
      
      if (fieldExistsInNewTemplate) {
        if (editedValue !== null && editedValue !== undefined && editedValue !== '') {
          mergedFormData[fieldName] = editedValue;
        }
      }
    });
  }
  
  return mergedFormData;
};

// Helper to update a single asset with template (used by both single and batch operations)
const updateSingleAssetWithTemplate = (
  asset: PlacementAssetItem,
  formData: TemplateFormData,
  templateByAspectRatio: Map<string, StudioTemplate> | null,
  templates: StudioTemplate[],
  selectedTemplate: StudioTemplate | null,
  allPlacements: PlacementWithSelected[]
): PlacementAssetItem => {
  if (!isHtmlTemplate(asset.asset_url)) {
    return asset;
  }

  const placementId = String(asset.placement_id);
  // Inline getPlacementAspectRatio logic
  const placementMeta = getPlacementMeta(placementId, allPlacements);
  const placementAspectRatio = normalizeAspectRatio(String(placementMeta?.aspectRatio || asset?.aspect_ratio || ''));
  
  // Try to get template from provided map first, then fallback to finding in templates
  let matchingTemplate = templateByAspectRatio?.get(placementAspectRatio);
  
  if (!matchingTemplate) {
    // Inline findMatchingTemplate logic
    if (selectedTemplate) {
      const templateByAR = groupTemplatesByAspectRatio(templates, selectedTemplate.templateName);
      matchingTemplate = templateByAR.get(placementAspectRatio);
    }
    if (!matchingTemplate) {
      matchingTemplate = templates.find(t => 
        normalizeAspectRatio(t.aspectRatio) === placementAspectRatio
      );
    }
  }

  if (matchingTemplate) {
    const injectedHtml = injectTemplateData(matchingTemplate.htmlContent, formData, placementAspectRatio);
    
    // Convert formData to templateVariables (Record<string, string>)
    const templateVariables: Record<string, string> = {};
    Object.keys(formData).forEach((key) => {
      const fieldName = key as keyof TemplateFormData;
      const value = formData[fieldName];
      if (value !== undefined && value !== null && value !== '') {
        templateVariables[fieldName] = String(value);
      }
    });
    
    return {
      ...asset,
      asset_url: htmlToDataUrl(injectedHtml),
      aspect_ratio: placementAspectRatio,
      // Preserve existing template data or set new template data
      templateId: asset.templateId || matchingTemplate.id,
      templateVariables: Object.keys(templateVariables).length > 0 ? templateVariables : (asset.templateVariables || undefined),
      creativeStudioTemplateId: asset.creativeStudioTemplateId,
    };
  }

  return asset;
};

// Single asset update (backward compatibility)
export const updateAssetWithTemplate = (
  asset: PlacementAssetItem,
  formData: TemplateFormData,
  templates: StudioTemplate[],
  selectedTemplate: StudioTemplate | null,
  allPlacements: any[]
): PlacementAssetItem => {
  return updateSingleAssetWithTemplate(asset, formData, null, templates, selectedTemplate, allPlacements);
};

// Unified helper to get asset by placement ID
const findAssetByPlacementId = (
  placementId: string | number,
  placementAssets: PlacementAssetItem[]
): PlacementAssetItem | undefined => {
  return placementAssets.find(
    (a: PlacementAssetItem) => String(a.placement_id) === String(placementId)
  );
};

// Unified function to get both template HTML and image URL for a placement
export const getPlacementAsset = (
  placementId: string | number,
  placementAssets: PlacementAssetItem[]
): { templateHtml: string | null; imageUrl: string | null } => {
  const assetItem = findAssetByPlacementId(placementId, placementAssets);
  
  if (!assetItem?.asset_url) {
    return { templateHtml: null, imageUrl: null };
  }

  if (isHtmlTemplate(assetItem.asset_url)) {
    return {
      templateHtml: extractHtmlFromDataUrl(assetItem.asset_url),
      imageUrl: null,
    };
  }

  return {
    templateHtml: null,
    imageUrl: assetItem.asset_url,
  };
};

// Backward compatibility exports
export const getPreviewTemplateForPlacement = (
  placementId: string | number,
  placementAssets: PlacementAssetItem[]
): string | null => {
  return getPlacementAsset(placementId, placementAssets).templateHtml;
};

export const getPlacementImageUrl = (
  placementId: string | number,
  placementAssets: PlacementAssetItem[]
): string | null => {
  return getPlacementAsset(placementId, placementAssets).imageUrl;
};

export const getTemplateGroup = (
  templateName: string,
  templateGroups: StudioTemplateGroup[]
): StudioTemplateGroup | undefined => {
  return templateGroups.find(group => group.templateName === templateName);
};

export const getTemplates1to1 = (templateGroups: StudioTemplateGroup[]): StudioTemplate[] => {
  return templateGroups
    .filter(group => group.active)
    .map(group => {
      const version1to1 = group.versions.find(v => v.aspectRatio === '1:1');
      if (version1to1) {
        return {
          ...version1to1,
          templateName: group.templateName,
          image: group.image,
        } as StudioTemplate;
      }
      return null;
    })
    .filter((t): t is StudioTemplate => t !== null);
};

export const extractTemplateDimensions = (htmlContent: string | null): { width: number; height: number } | null => {
  if (!htmlContent) return null;

  try {
    const widthMatch = htmlContent.match(/width:\s*(\d+)px/i);
    const heightMatch = htmlContent.match(/height:\s*(\d+)px/i);
    
    if (widthMatch && heightMatch) {
      const width = parseInt(widthMatch[1], 10);
      const height = parseInt(heightMatch[1], 10); // Fixed: was using heightMatch[1] for both
      return { width, height };
    }
  } catch {
    // Ignore parsing errors
  }
  
  return null;
};

// Batch update assets (consolidated to use shared helper)
export const updateAssetsForTemplate = (
  assets: PlacementAssetItem[],
  templateByAspectRatio: Map<string, StudioTemplate>,
  formData: TemplateFormData,
  allPlacements: PlacementWithSelected[]
): PlacementAssetItem[] => {
  return assets.map(asset => 
    updateSingleAssetWithTemplate(asset, formData, templateByAspectRatio, [], null, allPlacements)
  );
};

export const trackEditedFields = (
  formData: TemplateFormData,
  defaultValues: TemplateFormDataDefaults | null | undefined
): Map<keyof TemplateFormData, string> => {
  const editedFields = new Map<keyof TemplateFormData, string>();
  
  if (defaultValues) {
    Object.keys(formData).forEach((key) => {
      const fieldName = key as keyof TemplateFormData;
      const formValue = formData[fieldName];
      const defaultValue = defaultValues[fieldName];
      
      if (defaultValue !== null && defaultValue !== undefined) {
        const defaultStr = defaultValue ?? '';
        if (formValue !== defaultStr) {
          editedFields.set(fieldName, formValue);
        }
      }
    });
  }
  
  return editedFields;
};

// Find first placement that has a template in the asset map
export const findFirstPlacementWithTemplate = (
  placements: PlacementWithSelected[],
  placementAssetMap: Map<string, PlacementAssetItem>
): PlacementWithSelected | undefined => {
  return placements.find(placement => 
    placementAssetMap.has(getPlacementId(placement))
  );
};

// Find first placement from assets that have templates
export const findFirstPlacementFromAssets = (
  assets: PlacementAssetItem[],
  allPlacements: PlacementWithSelected[]
): PlacementWithSelected | undefined => {
  const firstAssetWithTemplate = assets.find(a => isHtmlTemplate(a.asset_url));
  if (!firstAssetWithTemplate) return undefined;

  const placementId = String(firstAssetWithTemplate.placement_id);
  const matchingPlacement = allPlacements.find(p => getPlacementId(p) === placementId);
  return matchingPlacement as PlacementWithSelected | undefined;
};