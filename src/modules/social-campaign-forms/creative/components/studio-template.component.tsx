import { useMemo, useState, useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import { Typography } from 'shyftlabs-dsl';
import { StudioTemplate, TemplateFormData } from '../types/studio-template.types';
import {
  groupTemplatesByAspectRatio,
  assignTemplatesToPlacements,
  getPreviewTemplateForPlacement,
  getPlacementId,
  getPlacementAssetsFromValues,
  getPlacementImageUrl,
  createDefaultFormData,
  mergeEditedFieldsWithDefaults,
  updateAssetWithTemplate,
  getTemplateGroup,
  getTemplates1to1,
  extractTemplateDimensions,
  updateAssetsForTemplate,
  trackEditedFields,
  findFirstPlacementWithTemplate,
  findFirstPlacementFromAssets,
} from '../helpers/studio-template.helper';
import {
  processPlacementsForPreview,
  TemplatePreviewItem,
  applyPreviewItemsToPlacementAssets,
  uploadPreviewItemsToS3,
  cleanupBlobUrls,
} from '../helpers/template-preview.helper';
import { getPlacementMeta, normalizeAspectRatio } from '../helpers/creative-studio.helper';
import { useStudioTemplates } from '../hooks/useStudioTemplates';
import { useCreativeStudioContext } from '../context/creative-studio.context';
import { shouldShowPreviewForPlacement } from '../helpers/creative-upload.helper';
import { PlacementWithSelected } from '../../ad-item/helper/placement.types';
import { flattenPlacementData } from '../../ad-item/helper/social-ad-item-form.helper';
import UnifiedPlacementFormV2 from '../../common/unified-placement-form-v2/unified-placement-form-v2.component';
import styles from '../styles/studio-templates-panel.module.scss';
import TemplateDetailsForm from './template-details-form.component';
import TemplatePreviewModal from './template-preview-modal.component';
import AspectRatioSelector from './AspectRatioSelector';

interface StudioTemplatePanelProps {
  onSubmitAfterUpload?: () => Promise<void>;
}

export interface StudioTemplatePanelRef {
  triggerReview: () => Promise<void>;
}

const StudioTemplatePanel = forwardRef<StudioTemplatePanelRef, StudioTemplatePanelProps>(
  ({ onSubmitAfterUpload }, ref) => {
    const { data, actions } = useCreativeStudioContext();

    if (!data || !actions) {
      throw new Error('CreativeStudioContext data and actions are required');
    }

    const {
      socialPlacements,
      selectedPlacementsDetailed,
      remainingAspectRatios,
      missingPlacementGroupsTemplates,
      allPlacements: contextAllPlacements,
      setFieldValue,
      values,
      setHasFieldEdited,
    } = data;
    const { onUpdateSelectedPlacement, onUpdateBatchPlacements } = actions;

    const resolvedChannels = socialPlacements?.channels || [];
    const { templates, templateGroups } = useStudioTemplates();
    const [selectedTemplate, setSelectedTemplate] = useState<StudioTemplate | null>(null);
    const [selectedPlacementForPreview, setSelectedPlacementForPreview] = useState<PlacementWithSelected | null>(null);
    // Initialize with empty defaults so form can be filled even without template
    const [templateFormData, setTemplateFormData] = useState<TemplateFormData | null>(() => createDefaultFormData({}));
    const [previewModalOpen, setPreviewModalOpen] = useState(false);
    const [previewItems, setPreviewItems] = useState<TemplatePreviewItem[]>([]);
    const [isProcessingPreview, setIsProcessingPreview] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState<{ current: number; total: number } | undefined>(undefined);
    const [editedFields, setEditedFields] = useState<Map<keyof TemplateFormData, string>>(new Map());
    const [selectedAspectRatio, setSelectedAspectRatio] = useState<string>('1:1');
    // Track original API values to preserve them when switching templates in edit mode
    const [originalApiValues, setOriginalApiValues] = useState<TemplateFormData | null>(null);

    useEffect(() => {
      return () => {
        cleanupBlobUrls(previewItems);
      };
    }, [previewItems]);

    const allPlacements = useMemo(
      () => contextAllPlacements || flattenPlacementData(resolvedChannels),
      [resolvedChannels, contextAllPlacements],
    );

    const templates1to1 = useMemo(() => getTemplates1to1(templateGroups), [templateGroups]);

    const missingPlacementGroups = missingPlacementGroupsTemplates || [];

    const handleShowPreviewForPlacement = useMemo(
      () => (placement: PlacementWithSelected) =>
        shouldShowPreviewForPlacement(placement, missingPlacementGroups, remainingAspectRatios),
      [missingPlacementGroups, remainingAspectRatios],
    );

    const availableAspectRatios = useMemo(() => {
      // Get unique aspect ratios from selected placements on the left side
      if (!selectedPlacementsDetailed || selectedPlacementsDetailed.length === 0) return [];

      const aspectRatios = new Set<string>();
      selectedPlacementsDetailed.forEach(placement => {
        const placementId = getPlacementId(placement);
        const placementMeta = getPlacementMeta(placementId, allPlacements);
        const placementAspectRatio = normalizeAspectRatio(String(placementMeta?.aspectRatio || ''));
        if (placementAspectRatio) {
          aspectRatios.add(placementAspectRatio);
        }
      });

      return Array.from(aspectRatios).sort();
    }, [selectedPlacementsDetailed, allPlacements]);

    const placementsForSelectedAspectRatio = useMemo(() => {
      if (!selectedPlacementsDetailed || selectedPlacementsDetailed.length === 0) return [];
      return selectedPlacementsDetailed.filter(placement => {
        const placementId = getPlacementId(placement);
        const placementMeta = getPlacementMeta(placementId, allPlacements);
        const placementAspectRatio = normalizeAspectRatio(String(placementMeta?.aspectRatio || ''));
        return placementAspectRatio === selectedAspectRatio;
      });
    }, [selectedPlacementsDetailed, selectedAspectRatio, allPlacements]);

    useEffect(() => {
      if (availableAspectRatios.length > 0 && !availableAspectRatios.includes(selectedAspectRatio)) {
        setSelectedAspectRatio(availableAspectRatios[0]);
      }
    }, [availableAspectRatios, selectedAspectRatio]);

    useEffect(() => {
      if (placementsForSelectedAspectRatio.length > 0 && !selectedPlacementForPreview) {
        setSelectedPlacementForPreview(placementsForSelectedAspectRatio[0]);
      } else if (selectedPlacementForPreview) {
        const currentPlacementId = getPlacementId(selectedPlacementForPreview);
        const currentPlacementMeta = getPlacementMeta(currentPlacementId, allPlacements);
        const currentAspectRatio = normalizeAspectRatio(String(currentPlacementMeta?.aspectRatio || ''));
        if (currentAspectRatio !== selectedAspectRatio) {
          const matchingPlacement = placementsForSelectedAspectRatio[0];
          if (matchingPlacement) {
            setSelectedPlacementForPreview(matchingPlacement);
          }
        }
      }
    }, [selectedAspectRatio, placementsForSelectedAspectRatio, selectedPlacementForPreview, allPlacements]);

    const previewTemplate = useMemo(() => {
      if (!selectedPlacementForPreview) return null;
      const placementAssets = getPlacementAssetsFromValues(values);
      const placementId = getPlacementId(selectedPlacementForPreview);
      const htmlContent = getPreviewTemplateForPlacement(placementId, placementAssets);
      if (!htmlContent) return null;

      // Wrap HTML with styles to prevent scrolling in iframe
      // Check if HTML already has <html> or <body> tags
      if (htmlContent.includes('<html') || htmlContent.includes('<body')) {
        // Inject overflow: hidden into existing style or add it
        let wrappedHtml = htmlContent;
        // Add overflow hidden to html and body if not already present
        if (!wrappedHtml.includes('overflow')) {
          wrappedHtml = wrappedHtml.replace(
            /<html([^>]*)>/i,
            '<html$1 style="overflow: hidden; width: 100%; height: 100%; margin: 0; padding: 0;">',
          );
          wrappedHtml = wrappedHtml.replace(
            /<body([^>]*)>/i,
            '<body$1 style="overflow: hidden; width: 100%; height: 100%; margin: 0; padding: 0;">',
          );
        }
        return wrappedHtml;
      }

      // If no html/body tags, wrap the content
      return `
    ${htmlContent}
`;
    }, [selectedPlacementForPreview, values?.placementAsset, templateFormData]);

    const previewImageUrl = useMemo(() => {
      if (!selectedPlacementForPreview) return null;
      const placementAssets = getPlacementAssetsFromValues(values);
      const placementId = getPlacementId(selectedPlacementForPreview);
      return getPlacementImageUrl(placementId, placementAssets);
    }, [selectedPlacementForPreview, values?.placementAsset]);

    const iframeWrapperRef = useRef<HTMLDivElement>(null);
    const iframeRef = useRef<HTMLIFrameElement>(null);

    const templateDimensions = useMemo(() => extractTemplateDimensions(previewTemplate), [previewTemplate]);

    const [scale, setScale] = useState(1);

    useEffect(() => {
      if (!iframeWrapperRef.current || !templateDimensions) {
        setScale(1);
        return;
      }

      const updateScale = () => {
        const container = iframeWrapperRef.current;
        if (!container || !templateDimensions) {
          setScale(1);
          return;
        }

        // Get actual available space (accounting for any padding)
        const containerWidth = container.clientWidth;
        const containerHeight = container.clientHeight;

        if (containerWidth === 0 || containerHeight === 0 || !templateDimensions.width || !templateDimensions.height) {
          setScale(1);
          return;
        }

        // Calculate scale to fit both width and height
        // Scale down if content is larger than container (e.g., 1300px -> container width)
        const scaleX = containerWidth / templateDimensions.width;
        const scaleY = containerHeight / templateDimensions.height;
        // Use the smaller scale to ensure content fits in both dimensions
        // Don't cap at 1 - allow scaling down for large content like 1300px
        const newScale = Math.min(scaleX, scaleY);

        // Ensure scale is valid (greater than 0)
        const finalScale = newScale > 0 ? newScale : 1;
        setScale(finalScale);
      };

      // Initial scale calculation
      updateScale();

      // Also update on next frame to ensure DOM is fully rendered
      const rafId = requestAnimationFrame(() => {
        updateScale();
      });

      window.addEventListener('resize', updateScale);
      return () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener('resize', updateScale);
      };
    }, [templateDimensions]);

    const handlePlacementClick = (placement: PlacementWithSelected) => {
      const placementId = getPlacementId(placement);
      const placementMeta = getPlacementMeta(placementId, allPlacements);
      const placementAspectRatio = normalizeAspectRatio(String(placementMeta?.aspectRatio || ''));

      if (placementAspectRatio && availableAspectRatios.includes(placementAspectRatio)) {
        setSelectedAspectRatio(placementAspectRatio);
      }

      setSelectedPlacementForPreview(placement);
    };

    const handleTemplateSelect = (template: StudioTemplate) => {
      const isDifferentTemplate =
        selectedTemplate?.id !== template.id || selectedTemplate?.templateName !== template.templateName;

      setSelectedTemplate(template);

      const templateGroup = getTemplateGroup(template.templateName, templateGroups);

      let mergedFormData: TemplateFormData;

      // If we have original API values (edit mode), preserve them instead of using template defaults
      if (originalApiValues) {
        mergedFormData = { ...originalApiValues };
      } else {
        // Create mode: use template defaults
        const defaultFormData = templateGroup?.defaultValues
          ? createDefaultFormData(templateGroup.defaultValues)
          : createDefaultFormData({});

        // Merge existing form data with template defaults, preserving user's edits
        mergedFormData = mergeEditedFieldsWithDefaults(defaultFormData, editedFields, templateGroup?.defaultValues);

        // Also preserve any non-empty values from current templateFormData that aren't in template defaults
        if (templateFormData) {
          Object.keys(templateFormData).forEach(key => {
            const fieldName = key as keyof TemplateFormData;
            const existingValue = templateFormData[fieldName];
            // Preserve if value exists and template doesn't have a default for this field
            if (
              existingValue &&
              existingValue !== '' &&
              (!templateGroup?.defaultValues ||
                templateGroup.defaultValues[fieldName] === null ||
                templateGroup.defaultValues[fieldName] === undefined)
            ) {
              mergedFormData[fieldName] = existingValue;
            }
          });
        }
      }

      setTemplateFormData(mergedFormData);

      if (isDifferentTemplate) {
        setSelectedPlacementForPreview(null);
      }

      if (!setFieldValue) {
        return;
      }

      const templateByAspectRatio = groupTemplatesByAspectRatio(templates, template.templateName);
      const existingPlacementAssets = getPlacementAssetsFromValues(values);
      const updatedAssets = updateAssetsForTemplate(
        existingPlacementAssets,
        templateByAspectRatio,
        mergedFormData,
        allPlacements,
      );

      if (selectedPlacementsDetailed && selectedPlacementsDetailed.length > 0) {
        const assignmentResult = assignTemplatesToPlacements(
          selectedPlacementsDetailed,
          templateByAspectRatio,
          mergedFormData,
          allPlacements,
          updatedAssets,
          templateGroup?.id,
        );

        if (assignmentResult.hasMatches) {
          setFieldValue('placementAsset', Array.from(assignmentResult.placementAssetMap.values()));
          const firstPlacementWithTemplate = findFirstPlacementWithTemplate(
            selectedPlacementsDetailed,
            assignmentResult.placementAssetMap,
          );
          if (firstPlacementWithTemplate) {
            setSelectedPlacementForPreview(firstPlacementWithTemplate);
          }
        } else {
          setFieldValue('placementAsset', updatedAssets);
        }
      } else {
        setFieldValue('placementAsset', updatedAssets);
      }
    };

    const handleTemplateFormSave = (formData: TemplateFormData) => {
      // Always save form data, even when no template is selected
      setTemplateFormData(formData);

      // Update original API values when user makes changes
      if (originalApiValues) {
        setOriginalApiValues(formData);
      }

      const templateGroup = selectedTemplate ? getTemplateGroup(selectedTemplate.templateName, templateGroups) : null;

      // Track edited fields based on template defaults (if template exists) or empty defaults
      const defaultsToCompare = templateGroup?.defaultValues || createDefaultFormData({});
      const newEditedFields = trackEditedFields(formData, defaultsToCompare);
      setEditedFields(newEditedFields);

      if (!setFieldValue) {
        return;
      }

      const existingPlacementAssets = getPlacementAssetsFromValues(values);

      // Apply the same template variables to ALL placement assets (across all templates)
      const updatedAssets = existingPlacementAssets.map(asset =>
        updateAssetWithTemplate(asset, formData, templates, selectedTemplate, allPlacements),
      );

      if (selectedTemplate && selectedPlacementsDetailed && selectedPlacementsDetailed.length > 0) {
        const templateByAspectRatio = groupTemplatesByAspectRatio(templates, selectedTemplate.templateName);
        const assignmentResult = assignTemplatesToPlacements(
          selectedPlacementsDetailed,
          templateByAspectRatio,
          formData,
          allPlacements,
          updatedAssets,
          templateGroup?.id,
        );

        if (assignmentResult.hasMatches) {
          setFieldValue('placementAsset', Array.from(assignmentResult.placementAssetMap.values()));
          const firstPlacementWithTemplate = findFirstPlacementWithTemplate(
            selectedPlacementsDetailed,
            assignmentResult.placementAssetMap,
          );
          if (firstPlacementWithTemplate) {
            setSelectedPlacementForPreview(firstPlacementWithTemplate);
          }
        } else {
          setFieldValue('placementAsset', updatedAssets);
        }
      } else {
        setFieldValue('placementAsset', updatedAssets);
        if (!selectedPlacementForPreview && updatedAssets.length > 0) {
          const matchingPlacement = findFirstPlacementFromAssets(updatedAssets, allPlacements);
          if (matchingPlacement) {
            setSelectedPlacementForPreview(matchingPlacement);
          }
        }
      }
    };

    // Initialize template and variables from existing placement assets in edit mode
    useEffect(() => {
      if (!templates.length || selectedTemplate || originalApiValues) return;

      const placementAssets = getPlacementAssetsFromValues(values);
      // Find the first placement asset that has template data
      const assetWithTemplate = placementAssets.find(
        asset => asset.creativeStudioTemplateId || asset.templateId || asset.templateVariables,
      );

      if (assetWithTemplate && assetWithTemplate.creativeStudioTemplateId) {
        // creativeStudioTemplateId is 1-based and refers to template group ID
        // Find the template group by ID, then get the 1:1 aspect ratio template from it
        const templateGroup = templateGroups.find(g => g.id === assetWithTemplate.creativeStudioTemplateId);

        if (templateGroup) {
          // Get the 1:1 version from this template group
          const version1to1 = templateGroup.versions.find(v => v.aspectRatio === '1:1');

          if (version1to1) {
            const matchingTemplate: StudioTemplate = {
              ...version1to1,
              templateName: templateGroup.templateName,
              image: templateGroup.image,
            };

            setSelectedTemplate(matchingTemplate);

            // Populate template form data from existing template variables
            if (assetWithTemplate.templateVariables) {
              const formData = createDefaultFormData(assetWithTemplate.templateVariables);
              setTemplateFormData(formData);
              // Store original API values to preserve when switching templates
              setOriginalApiValues(formData);
            }
          }
        }
      }
    }, [templates, templateGroups, values?.placementAsset, selectedTemplate, originalApiValues]);

    // Select first template as default when templates are loaded (only in create mode)
    useEffect(() => {
      if (templates1to1.length > 0 && !selectedTemplate) {
        const placementAssets = getPlacementAssetsFromValues(values);
        const hasExistingTemplate = placementAssets.some(
          asset => asset.creativeStudioTemplateId || asset.templateId || asset.templateVariables,
        );

        // Only auto-select first template if there's no existing template data
        if (!hasExistingTemplate) {
          const firstTemplate = templates1to1[0];
          if (firstTemplate) {
            handleTemplateSelect(firstTemplate);
          }
        }
      }
    }, [templates1to1, selectedTemplate, handleTemplateSelect, values?.placementAsset]);

    const handleReviewClick = async () => {
      if (!selectedPlacementsDetailed || selectedPlacementsDetailed.length === 0) {
        return;
      }

      setIsProcessingPreview(true);
      setPreviewModalOpen(true);

      try {
        const placementAssets = getPlacementAssetsFromValues(values);
        cleanupBlobUrls(previewItems);
        const items = await processPlacementsForPreview(
          selectedPlacementsDetailed,
          placementAssets,
          templates,
          allPlacements,
        );

        setPreviewItems(items);
      } catch {
        setPreviewItems([]);
      } finally {
        setIsProcessingPreview(false);
      }
    };

    // Expose review handler via ref
    useImperativeHandle(
      ref,
      () => ({
        triggerReview: handleReviewClick,
      }),
      [selectedPlacementsDetailed, values, templates, allPlacements, previewItems],
    );

    const handleApplyPreview = async (previewItems: TemplatePreviewItem[]) => {
      if (!setFieldValue || !previewItems || previewItems.length === 0) {
        return;
      }

      const uniqueKeys = new Set<string>();
      previewItems.forEach(item => {
        if (item.blob && !item.imageUrl.startsWith('http')) {
          const templateId = item.templateId || 'unknown';
          uniqueKeys.add(`${templateId}-${item.aspectRatio}`);
        }
      });

      setIsUploading(true);
      setUploadProgress({ current: 0, total: uniqueKeys.size });

      try {
        const itemsWithS3Urls = await uploadPreviewItemsToS3(previewItems, (current, total) =>
          setUploadProgress({ current, total }),
        );
        const existingPlacementAssets = getPlacementAssetsFromValues(values);
        const updatedAssets = applyPreviewItemsToPlacementAssets(itemsWithS3Urls, existingPlacementAssets);

        // Wait for form values to be updated before submitting
        setFieldValue('placementAsset', updatedAssets);

        // Small delay to ensure form state is updated
        await new Promise(resolve => setTimeout(resolve, 100));

        // After upload, submit the form to create creative API
        // This will trigger handleCreativeSubmit -> onSubmit -> createUnifiedCreative
        if (onSubmitAfterUpload) {
          await onSubmitAfterUpload();
        }
      } catch (error) {
        console.error('Error in handleApplyPreview:', error);
        throw error; // Re-throw so modal can handle it
      } finally {
        setIsUploading(false);
        setUploadProgress(undefined);
      }
    };

    if (resolvedChannels?.length === 0) {
      return (
        <div className={styles.container}>
          <div className={styles.emptyState}>
            <Typography variant="body-regular" color="#9ca3af">
              No social channels available for template selection.
            </Typography>
          </div>
        </div>
      );
    }

    return (
      <div className={styles.container}>
        <div className={styles.templateSection}>
          <div className={styles.templateTitle}>
            <Typography variant="body-semibold">Available Templates</Typography>
          </div>
          <div className={styles.templateGrid}>
            {templates1to1.map(template => (
              <div
                key={template.id}
                className={styles.templateItem}
                onClick={() => handleTemplateSelect(template)}
                style={{
                  border: selectedTemplate?.id === template.id ? '2px solid #667eea' : '1px solid #e5e7eb',
                }}
              >
                <div className={styles.templatePreview}>
                  {template.image && (
                    <img src={template.image} alt={template.templateName} className={styles.templateImage} />
                  )}
                </div>
                <div className={styles.templateName}>
                  <Typography variant="caption-regular">{template.templateName}</Typography>
                </div>
              </div>
            ))}
          </div>
        </div>

        <TemplateDetailsForm
          selectedTemplate={selectedTemplate}
          onSave={handleTemplateFormSave}
          initialFormData={templateFormData}
          setHasFieldEdited={setHasFieldEdited}
          defaultValues={
            selectedTemplate ? getTemplateGroup(selectedTemplate.templateName, templateGroups)?.defaultValues : null
          }
        />

        <div className={styles.contentRow}>
          <div className={styles.placementSection}>
            <div className={styles.sectionHeader}>
              <Typography variant="body-semibold">Placement Selection</Typography>
            </div>

            <UnifiedPlacementFormV2
              data={{
                channels: resolvedChannels,
                selectedPlacements: selectedPlacementsDetailed && selectedPlacementsDetailed,
                disableUnselected: selectedPlacementsDetailed.length > 0,
                forceSelected: selectedPlacementsDetailed.length > 0,
                missingPlacementGroups,
                remainingAspectRatios,
                availableImages: [],
                aspectRatioToUrls: {},
                isTemplateMode: true,
              }}
              actions={{
                updateSelectedPlacement: onUpdateSelectedPlacement ?? (() => {}),
                updateBatchPlacements: onUpdateBatchPlacements ?? (() => {}),
                showPreviewForPlacement: handleShowPreviewForPlacement,
                onPlacementClick: handlePlacementClick,
              }}
            />
          </div>

          <div className={styles.previewSection}>
            <div className={styles.sectionHeader}>
              <Typography variant="body-semibold">Preview</Typography>
            </div>
            <div className={styles.previewContainer}>
              {previewImageUrl ? (
                <div className={styles.canvasWrapper}>
                  <img
                    src={previewImageUrl}
                    alt={`Preview for ${selectedPlacementForPreview?.placementName || 'placement'}`}
                    style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                  />
                </div>
              ) : previewTemplate ? (
                <div
                  ref={iframeWrapperRef}
                  className={styles.canvasWrapper}
                  style={{
                    overflow: 'hidden',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '100%',
                    height: '100%',
                  }}
                >
                  <div
                    style={{
                      transform: `scale(${scale})`,
                      transformOrigin: 'center center',
                      width: templateDimensions?.width ? `${templateDimensions.width}px` : '100%',
                      height: templateDimensions?.height ? `${templateDimensions.height}px` : '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                      position: 'relative',
                      flexShrink: 0,
                    }}
                  >
                    <iframe
                      ref={iframeRef}
                      key={`preview-${selectedPlacementForPreview?.placementId || 'none'}-${previewTemplate.length}-${
                        templateFormData
                          ? `${templateFormData.heading}-${templateFormData.backgroundColor}-${templateFormData.headingTextColor}`
                          : ''
                      }`}
                      className={styles.studioIframe}
                      srcDoc={previewTemplate}
                      title={`Template preview for ${selectedPlacementForPreview?.placementName || 'placement'}`}
                      style={{
                        width: templateDimensions?.width ? `${templateDimensions.width}px` : '100%',
                        height: templateDimensions?.height ? `${templateDimensions.height}px` : '100%',
                        border: 'none',
                        display: 'block',
                        overflow: 'hidden',
                        pointerEvents: 'none',
                        flexShrink: 0,
                      }}
                    />
                  </div>
                </div>
              ) : (
                <div className={styles.emptyState}>
                  <Typography variant="body-regular" color="#9ca3af">
                    {selectedPlacementForPreview
                      ? `No template assigned to ${selectedPlacementForPreview.placementName}`
                      : 'Select a placement to preview template'}
                  </Typography>
                </div>
              )}
            </div>
            {availableAspectRatios.length > 0 && (
              <AspectRatioSelector
                availableAspectRatios={availableAspectRatios}
                selectedAspectRatio={selectedAspectRatio}
                onAspectRatioChange={setSelectedAspectRatio}
              />
            )}
          </div>
        </div>

        <TemplatePreviewModal
          open={previewModalOpen}
          onClose={() => {
            cleanupBlobUrls(previewItems);
            setPreviewModalOpen(false);
          }}
          onApply={handleApplyPreview}
          previewItems={previewItems}
          isLoading={isProcessingPreview}
          isUploading={isUploading}
          uploadProgress={uploadProgress}
        />
      </div>
    );
  },
);

StudioTemplatePanel.displayName = 'StudioTemplatePanel';

export default StudioTemplatePanel;
