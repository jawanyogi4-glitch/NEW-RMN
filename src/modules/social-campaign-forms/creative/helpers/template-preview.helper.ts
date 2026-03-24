import { toBlob } from 'html-to-image';
import MediaService from '@/services/media/media.service';
import { PlacementAssetItem } from '../types/creative-studio.d';
import { PlacementWithSelected } from '../../ad-item/helper/placement.types';
import { StudioTemplate } from '../types/studio-template.types';
import { extractHtmlFromDataUrl } from './studio-template.helper';
import { getPlacementMeta, normalizeAspectRatio, PlacementWithMultipleIds } from './creative-studio.helper';

export const cleanupBlobUrls = (items: TemplatePreviewItem[]): void => {
  items.forEach(item => {
    if (item.imageUrl && item.imageUrl.startsWith('blob:')) {
      URL.revokeObjectURL(item.imageUrl);
    }
  });
};

export interface TemplatePreviewItem {
  placementId: string;
  placementName: string;
  aspectRatio: string;
  imageUrl: string; // Can be blob URL (for preview) or S3 URL (after upload)
  blob?: Blob; // Store blob for later upload to S3
  templateId?: string;
  templateName?: string;
}


const decodeHtmlEntities = (html: string): string => {
  const textarea = document.createElement('textarea');
  textarea.innerHTML = html;
  return textarea.value;
};

export const convertHtmlToImage = async (htmlContent: string): Promise<Blob> => {
  const decodedHtml = decodeHtmlEntities(htmlContent);
  
  const container = document.createElement('div');
  container.style.position = 'absolute';
  container.style.left = '-9999px';
  container.style.top = '0';
  container.style.width = 'auto';
  container.style.height = 'auto';
  container.style.overflow = 'visible';
  container.style.pointerEvents = 'none';
  
  let contentToRender = decodedHtml;
  if (decodedHtml.includes('<body')) {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(decodedHtml, 'text/html');
      const bodyContent = doc.body?.innerHTML || decodedHtml;
      contentToRender = bodyContent;
      
      const styles = doc.head?.querySelectorAll('style, link[rel="stylesheet"]');
      if (styles && styles.length > 0) {
        const styleContainer = document.createElement('div');
        Array.from(styles).forEach(style => {
          styleContainer.appendChild(style.cloneNode(true));
        });
        contentToRender = styleContainer.innerHTML + contentToRender;
      }
    } catch {
      contentToRender = decodedHtml;
    }
  }
  
  container.innerHTML = contentToRender;
  document.body.appendChild(container);

  try {
    void container.offsetHeight;
    
    const images = container.querySelectorAll('img');
    const imagePromises = Array.from(images).map((img) => {
      if (img.complete && img.naturalWidth > 0) return Promise.resolve();
      return new Promise((resolve) => {
        img.onload = resolve;
        img.onerror = resolve;
        setTimeout(resolve, 3000);
      });
    });

    await Promise.all(imagePromises);
    await new Promise((resolve) => setTimeout(resolve, 500));

    const mainDiv = container.querySelector('div[style*="width"]') as HTMLElement;
    const elementToCapture = mainDiv || container;
    
    const width = elementToCapture.scrollWidth || elementToCapture.offsetWidth;
    const height = elementToCapture.scrollHeight || elementToCapture.offsetHeight;

    if (width === 0 || height === 0) {
      throw new Error('Content has zero dimensions. Please check your HTML.');
    }

    const blob = await toBlob(elementToCapture, {
      quality: 1.0,
      pixelRatio: 2,
      width: width,
      height: height,
      cacheBust: true,
      filter: (node) => {
        if (node.tagName === 'SCRIPT') return false;
        return true;
      },
    });

    if (!blob) {
      throw new Error('Failed to generate image blob');
    }

    return blob;
  } catch (error) {
    throw error;
  } finally {
    if (container.parentNode) {
      document.body.removeChild(container);
    }
  }
};

export const convertAndUploadTemplateToS3 = async (
  template: { htmlContent: string; templateId: string; aspectRatio: string }
): Promise<string | null> => {
  try {
    const blob = await convertHtmlToImage(template.htmlContent);
    return await uploadBlobToS3(blob, template.templateId, template.aspectRatio);
  } catch {
    return null;
  }
};

/**
 * Generates a unique key for a template based on aspect ratio and HTML content
 */
export const generateTemplateKey = (
  aspectRatio: string,
  htmlContent: string
): string => {
  const contentHash = htmlContent.substring(0, 200).replace(/\s+/g, '');
  return `${aspectRatio}-${contentHash}`;
};

export const getUniqueTemplates = (
  placementAssets: PlacementAssetItem[],
  templates: StudioTemplate[]
): Map<string, { htmlContent: string; templateId: string; aspectRatio: string }> => {
  const uniqueTemplates = new Map<string, { htmlContent: string; templateId: string; aspectRatio: string }>();

  placementAssets.forEach((asset) => {
    if (!asset.asset_url?.startsWith('data:text/html')) {
      return;
    }

    const htmlContent = extractHtmlFromDataUrl(asset.asset_url);
    if (!htmlContent) {
      return;
    }

    const aspectRatio = asset.aspect_ratio || '';
    const templateKey = generateTemplateKey(aspectRatio, htmlContent);

    if (!uniqueTemplates.has(templateKey)) {
      const matchingTemplate = templates.find(
        (t) => t.aspectRatio === aspectRatio && t.htmlContent.includes(htmlContent.substring(0, 50))
      );

      uniqueTemplates.set(templateKey, {
        htmlContent,
        templateId: matchingTemplate?.id || 'unknown',
        aspectRatio,
      });
    }
  });

  return uniqueTemplates;
};

export const processPlacementsForPreview = async (
  selectedPlacements: PlacementWithSelected[],
  placementAssets: PlacementAssetItem[],
  templates: StudioTemplate[],
  allPlacements: PlacementWithMultipleIds[]
): Promise<TemplatePreviewItem[]> => {
  const uniqueTemplates = getUniqueTemplates(placementAssets, templates);
  const templateBlobMap = new Map<string, { blob: Blob; blobUrl: string }>();

  await Promise.all(
    Array.from(uniqueTemplates.entries()).map(async ([key, template]) => {
      try {
        const blob = await convertHtmlToImage(template.htmlContent);
        if (blob) {
          const blobUrl = URL.createObjectURL(blob);
          templateBlobMap.set(key, { blob, blobUrl });
        }
      } catch {
        console.error(`Failed to convert template to image for key: ${key}`);
      }
    })
  );

  const previewItems: TemplatePreviewItem[] = [];

  for (const placement of selectedPlacements) {
    const placementId = String(
      placement.placementId ?? (placement as { placement_id?: string | number }).placement_id
    );

    const assetItem = placementAssets.find((a) => String(a.placement_id) === placementId);

    if (!assetItem?.asset_url) {
      continue;
    }

    const placementMeta = getPlacementMeta(placementId, allPlacements);
    const placementAspectRatio = normalizeAspectRatio(String(placementMeta?.aspectRatio || assetItem.aspect_ratio || ''));

    if (assetItem.asset_url.startsWith('data:text/html')) {
      const htmlContent = extractHtmlFromDataUrl(assetItem.asset_url);
      if (htmlContent) {
        const templateKey = generateTemplateKey(placementAspectRatio, htmlContent);
        const blobData = templateBlobMap.get(templateKey);

        if (blobData) {
          const template = uniqueTemplates.get(templateKey);
          previewItems.push({
            placementId,
            placementName: placement.placementName || 'Unknown',
            aspectRatio: placementAspectRatio,
            imageUrl: blobData.blobUrl,
            blob: blobData.blob,
            templateId: template?.templateId,
            templateName: template ? templates.find((t) => t.id === template.templateId)?.templateName : undefined,
          });
        }
      }
    } else {
      previewItems.push({
        placementId,
        placementName: placement.placementName || 'Unknown',
        aspectRatio: placementAspectRatio,
        imageUrl: assetItem.asset_url,
      });
    }
  }

  return previewItems;
};

export const uploadBlobToS3 = async (
  blob: Blob,
  templateId: string,
  aspectRatio: string
): Promise<string | null> => {
  try {
    const mediaService = new MediaService();
    const file = new File([blob], `template-${templateId}-${aspectRatio}-${Date.now()}.png`, {
      type: 'image/png',
    });
    const response = await mediaService.uploadMedia(file);
    const imageUrl = response?.signedUrl || response?.downloadUrl || '';
    return imageUrl || null;
  } catch {
    return null;
  }
};

export const uploadPreviewItemsToS3 = async (
  previewItems: TemplatePreviewItem[],
  onProgress?: (current: number, total: number) => void
): Promise<TemplatePreviewItem[]> => {
  const uniqueImageMap = new Map<string, { blob: Blob; templateId: string; aspectRatio: string; imageUrl: string }>();
  const placementToUniqueKey = new Map<string, string>();
  
  for (const item of previewItems) {
    if (!item.blob || item.imageUrl.startsWith('http')) {
      continue;
    }

    const templateId = item.templateId || 'unknown';
    const uniqueKey = `${templateId}-${item.aspectRatio}`;
    
    if (!uniqueImageMap.has(uniqueKey)) {
      uniqueImageMap.set(uniqueKey, {
        blob: item.blob,
        templateId,
        aspectRatio: item.aspectRatio,
        imageUrl: item.imageUrl,
      });
    }
    
    placementToUniqueKey.set(item.placementId, uniqueKey);
  }

  const uniqueImages = Array.from(uniqueImageMap.entries());
  const uploadedUrlMap = new Map<string, string>();
  
  for (let i = 0; i < uniqueImages.length; i++) {
    const [uniqueKey, imageData] = uniqueImages[i];
    
    const s3Url = await uploadBlobToS3(imageData.blob, imageData.templateId, imageData.aspectRatio);
    
    if (s3Url) {
      URL.revokeObjectURL(imageData.imageUrl);
      uploadedUrlMap.set(uniqueKey, s3Url);
    }
    
    if (onProgress) {
      onProgress(i + 1, uniqueImages.length);
    }
  }

  const uploadedItems = previewItems.map(item => {
    if (!item.blob || item.imageUrl.startsWith('http')) {
      return item;
    }

    const uniqueKey = placementToUniqueKey.get(item.placementId);
    if (uniqueKey && uploadedUrlMap.has(uniqueKey)) {
      return {
        ...item,
        imageUrl: uploadedUrlMap.get(uniqueKey)!,
        blob: undefined,
      };
    }

    return item;
  });

  return uploadedItems;
};

export const applyPreviewItemsToPlacementAssets = (
  previewItems: TemplatePreviewItem[],
  existingPlacementAssets: PlacementAssetItem[]
): PlacementAssetItem[] => {
  const previewItemMap = new Map<string, TemplatePreviewItem>();
  previewItems.forEach(item => {
    previewItemMap.set(item.placementId, item);
  });

  const updatedAssets = existingPlacementAssets.map(asset => {
    const placementId = String(asset.placement_id);
    const previewItem = previewItemMap.get(placementId);

    if (previewItem?.imageUrl) {
      return {
        ...asset,
        asset_url: previewItem.imageUrl,
        // Preserve template data from existing asset
        templateId: asset.templateId,
        templateVariables: asset.templateVariables,
        creativeStudioTemplateId: asset.creativeStudioTemplateId,
      };
    }

    return asset;
  });

  previewItems.forEach(previewItem => {
    const exists = updatedAssets.some(
      asset => String(asset.placement_id) === previewItem.placementId
    );
    if (!exists) {
      // Try to find template data from existing assets with same templateId
      const existingAssetWithTemplate = existingPlacementAssets.find(
        asset => asset.templateId === previewItem.templateId
      );
      
      updatedAssets.push({
        placement_id: previewItem.placementId,
        asset_url: previewItem.imageUrl,
        aspect_ratio: previewItem.aspectRatio,
        // Preserve template data if available
        templateId: previewItem.templateId || existingAssetWithTemplate?.templateId,
        templateVariables: existingAssetWithTemplate?.templateVariables,
        creativeStudioTemplateId: existingAssetWithTemplate?.creativeStudioTemplateId,
      });
    }
  });

  return updatedAssets;
};
