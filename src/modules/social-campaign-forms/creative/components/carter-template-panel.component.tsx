import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Typography, CarterInput, CarterRadioGroup, CarterSelect } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import { AdSlotData } from 'types';
import Field from '@/components/field/field.component';
import useAccount from '@/contexts/account/account-data.hook';
import { useCarterTemplates } from '../hooks/use-carter-templates.hook';
import { CarterTemplateVariable } from '../types/carter-template.types';
import { useCreativeStudioContext } from '../context/creative-studio.context';
import styles from '../styles/carter-template-panel.module.scss';
import { useAdItemDetails } from '../../contexts/ad-item-details.provider';
import { useSocialCreativeData } from '../hooks/useSocialCreativeData.hook';
import PlacementMediaPicker from './placement-media-picker.component';

interface CarterBidderTemplatePanelProps {
  onSubmitAfterUpload?: () => Promise<void>;
}

const CarterBidderTemplatePanel: React.FC<CarterBidderTemplatePanelProps> = () => {
  const { adItem } = useAdItemDetails();
  const { setFieldValue } = useFormikContext<any>();
  const { data } = useCreativeStudioContext();
  const { account } = useAccount();

  if (!data) {
    throw new Error('CreativeStudioContext data is required');
  }

  const { values } = data;

  const { socialPlacements } = useSocialCreativeData({
    adItem,
    adType: values?.adType,
  });

  const [selectedPlacementId, setSelectedPlacementId] = useState<string>('');
  const isFormPopulated = useRef(false);

  // Extract initial values from placementAsset for edit mode
  const initialTemplateData = useMemo(() => {
    const placementAssets = values?.placementAsset;
    if (!placementAssets || !Array.isArray(placementAssets) || placementAssets.length === 0) {
      return { initialTemplateId: undefined, initialFormData: undefined };
    }

    const firstAsset = placementAssets[0];
    if (!firstAsset?.templateId || !firstAsset?.templateVariables) {
      return { initialTemplateId: undefined, initialFormData: undefined };
    }

    return {
      initialTemplateId: firstAsset.templateId,
      initialFormData: {
        templateId: firstAsset.templateId,
        ...firstAsset.templateVariables,
      },
    };
  }, [values?.placementAsset]);

  const {
    templates,
    selectedTemplate,
    selectedTemplateId,
    accountConfig,
    isLoadingTemplates,
    formData,
    selectTemplate,
    updateFormData,
    hasMore,
    loadMore,
  } = useCarterTemplates({
    initialTemplateId: initialTemplateData.initialTemplateId,
    initialFormData: initialTemplateData.initialFormData,
  });

  // Auto-select template when placementAsset data becomes available (edit mode)
  useEffect(() => {
    const assets = values?.placementAsset;
    if (!assets || assets.length === 0) return;

    const firstAsset = assets[0];
    if (!firstAsset?.templateId) return;

    // Only select if not already selected
    if (selectedTemplateId !== firstAsset.templateId) {
      selectTemplate(firstAsset.templateId);
    }
  }, [values?.placementAsset, selectedTemplateId, selectTemplate]);

  // Populate form fields once template details are loaded (edit mode only, run once)
  useEffect(() => {
    const assets = values?.placementAsset;
    if (!assets || assets.length === 0) return;
    if (!selectedTemplate) return; // Wait for template details to load
    if (isFormPopulated.current) return; // Only populate once

    const firstAsset = assets[0];
    if (!firstAsset?.templateVariables) return;

    // Populate all form fields from templateVariables
    const variables = firstAsset.templateVariables as Record<string, any>;
    Object.keys(variables).forEach(key => {
      updateFormData(key, variables[key]);
    });

    isFormPopulated.current = true;
  }, [values?.placementAsset, selectedTemplate, updateFormData]);

  // Populate placement selection when editing
  useEffect(() => {
    const assets = values?.placementAsset;
    if (!assets || assets.length === 0) return;

    const firstAsset = assets[0];
    const placementId = firstAsset?.placement_id || firstAsset?.placementId;

    // Only set if we have a placementId and it's not already set
    if (placementId && !selectedPlacementId) {
      setSelectedPlacementId(String(placementId));
    }
  }, [values?.placementAsset, selectedPlacementId]);

  const getMainImageValidation = useCallback(() => {
    if (!selectedPlacementId || !socialPlacements?.channels?.[0]?.data?.[0]?.data?.[0]?.data) {
      return null;
    }

    const placements = socialPlacements.channels[0].data[0].data[0].data;
    const selectedPlacement = placements.find((p: AdSlotData) => p.placementId === selectedPlacementId);

    if (!selectedPlacement?.dimensions) {
      return null;
    }

    const [width, height] = selectedPlacement.dimensions.split('x').map(Number);

    return {
      recommendedWidth: width,
      recommendedHeight: height,
      recommendedFileSizeKB: 500,
    };
  }, [selectedPlacementId, socialPlacements]);

  // Update placementAssets whenever template data changes
  useEffect(() => {
    if (!formData.templateId || !selectedPlacementId || !selectedTemplate?.templateVariables) {
      return;
    }

    // Build templateVariables object from formData
    const templateVariables: Record<string, any> = {};
    selectedTemplate.templateVariables.forEach((variable: CarterTemplateVariable) => {
      const value = formData[variable.variable];
      if (value) {
        templateVariables[variable.variable] = value;
      }
    });

    // Extract dimensions from image fields based on accountConfig and placement
    const dimensions: Record<string, number | null> = {
      iconWidth: null,
      iconHeight: null,
      logoWidth: null,
      logoHeight: null,
      mainImageWidth: null,
      mainImageHeight: null,
    };

    if (selectedTemplate.templateVariables && accountConfig) {
      selectedTemplate.templateVariables.forEach((variable: CarterTemplateVariable) => {
        if (variable.category === 'img') {
          const varName = variable.variable.toLowerCase();

          // Icon image - use iabIconConfig
          if (varName.includes('icon')) {
            dimensions.iconWidth = accountConfig.iabIconConfig?.recommendedWidth || null;
            dimensions.iconHeight = accountConfig.iabIconConfig?.recommendedHeight || null;
          }
          // Logo image - use iabLogoConfig
          else if (varName.includes('logo') || variable.assetType === 2) {
            dimensions.logoWidth = accountConfig.iabLogoConfig?.[0]?.recommendedWidth || null;
            dimensions.logoHeight = accountConfig.iabLogoConfig?.[0]?.recommendedHeight || null;
          }
          // Main/primary image - use placement-specific dimensions
          else if (varName.includes('main') || varName.includes('image') || varName.includes('img')) {
            const mainImageValidation = getMainImageValidation();
            dimensions.mainImageWidth = mainImageValidation?.recommendedWidth || null;
            dimensions.mainImageHeight = mainImageValidation?.recommendedHeight || null;
          }
        }
      });
    }

    // Check if we have at least some filled fields
    if (Object.keys(templateVariables).length > 0) {
      // Create single placementAsset entry for the selected placement
      const placementAssets = [
        {
          placementId: selectedPlacementId,
          templateId: formData.templateId,
          templateVariables,
          ...dimensions,
        },
      ];

      setFieldValue('placementAssets', placementAssets);
    }
  }, [formData, selectedPlacementId, selectedTemplate, accountConfig, setFieldValue, getMainImageValidation]);

  const handleTemplateSelect = useCallback(
    (templateId: string) => {
      selectTemplate(templateId);
    },
    [selectTemplate],
  );

  const baseNumberInputProps: any = {
    type: 'number',
    step: 'any',
    pattern: '[0-9]+(.[0-9]+)?',
    onWheel: (e: any) => e.currentTarget.blur(),
    min: '0',
    placeholder: '0.00',
    iconProps: {
      start: [{ icon: <Typography>$</Typography> }],
      end: [{ icon: <Typography>{account?.currency}</Typography> }],
    },
  };

  // Render field based on variable category
  const renderField = (variable: CarterTemplateVariable) => {
    const { name, variable: varName, category, assetType } = variable;
    const value = formData[varName];

    // Image fields
    if (category === 'img') {
      const isMainImage = varName.toLowerCase().includes('main');

      // For main image, use placement-specific validation; for others, use accountConfig
      const config = isMainImage
        ? getMainImageValidation()
        : assetType === 2
        ? accountConfig?.iabLogoConfig?.[0]
        : accountConfig?.iabIconConfig;

      // Construct adSize string for dimension validation
      const adSize =
        config?.recommendedWidth && config?.recommendedHeight
          ? `${config.recommendedWidth}x${config.recommendedHeight}`
          : undefined;

      // Extract URL from array for main image (stored as array, but displayed as single)
      const displayValue = isMainImage ? (Array.isArray(value) ? value[0] : value) : value;

      return (
        <div key={varName} className={styles.formField}>
          <Field label={name}>
            <PlacementMediaPicker
              contentUrl={displayValue || ''}
              onMediaSelect={url => {
                // For main image, store as array; for others, store as single URL
                const finalValue = isMainImage
                  ? url
                    ? Array.isArray(url)
                      ? url
                      : [url]
                    : []
                  : Array.isArray(url)
                  ? url[0] || ''
                  : url || '';
                updateFormData(varName, finalValue);
              }}
              mediaType="image"
              multiple={false}
              validations={{
                adSize,
                maxFileSize: config?.recommendedFileSizeKB ? config.recommendedFileSizeKB * 1024 : 500 * 1024,
                acceptedExtensions: ['jpg', 'jpeg', 'png'],
              }}
            />
          </Field>
          {config && (
            <div className={styles.validationHint}>
              <Typography>
                Recommended: {config.recommendedWidth}x{config.recommendedHeight}, Max {config.recommendedFileSizeKB}KB
              </Typography>
            </div>
          )}
        </div>
      );
    }

    // Radio group for yes/no fields (sponsored, etc.)
    if (varName.toLowerCase().includes('sponsored')) {
      // Convert various value formats to 'yes' or 'no' string
      const getRadioValue = () => {
        if (value === undefined || value === null) return undefined;
        if (value === true || value === 'true' || value === 'yes') return 'yes';
        if (value === false || value === 'false' || value === 'no') return 'no';
        return undefined;
      };

      return (
        <div key={varName} className={styles.formField}>
          <Field label={name}>
            <CarterRadioGroup
              options={[
                { label: 'No', value: 'no' },
                { label: 'Yes', value: 'yes' },
              ]}
              value={getRadioValue()}
              radioFirst
              textProps={{
                fontWeight: '500',
                fontSize: '14px',
              }}
              onValueChange={newValue => updateFormData(varName, newValue === 'yes')}
            />
          </Field>
        </div>
      );
    }

    // Number fields
    if (varName.toLowerCase().includes('rating') || assetType === 7) {
      return (
        <div key={varName} className={styles.formField}>
          <Field label={name}>
            <CarterInput
              type="number"
              value={value || ''}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                updateFormData(varName, parseFloat(e.target.value) || 0)
              }
              min={0}
              placeholder={`Enter ${name.toLowerCase()}`}
            />
          </Field>
        </div>
      );
    }

    if (varName.toLowerCase().includes('price')) {
      return (
        <div key={varName} className={styles.formField}>
          <Field label={name}>
            <CarterInput
              {...baseNumberInputProps}
              type="number"
              value={value || ''}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                updateFormData(varName, parseFloat(e.target.value) || 0)
              }
              min={0}
              placeholder={`Enter ${name.toLowerCase()}`}
            />
          </Field>
        </div>
      );
    }

    // Text fields (title, description, cta, etc.)
    return (
      <div key={varName} className={styles.formField}>
        <Field label={name}>
          <CarterInput
            min={0}
            value={value || ''}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateFormData(varName, e.target.value)}
            placeholder={`Enter ${name.toLowerCase()}`}
          />
        </Field>
      </div>
    );
  };

  // Group fields into rows (2 per row)
  const renderFieldsInRows = () => {
    if (!selectedTemplate?.templateVariables) return null;

    const variables = selectedTemplate.templateVariables as CarterTemplateVariable[];
    const rows: CarterTemplateVariable[][] = [];

    for (let i = 0; i < variables.length; i += 2) {
      rows.push(variables.slice(i, i + 2));
    }

    return rows.map((row, index) => (
      <div key={index} className={styles.formRow}>
        {row.map(variable => renderField(variable))}
      </div>
    ));
  };

  return (
    <div className={styles.carterTemplatePanel}>
      <div className={styles.templateSection}>
        <Field label="Template" fullWidth required>
          <CarterSelect
            options={templates.map(t => ({ label: t.templateName, value: t.id }))}
            width="100%"
            isLoading={isLoadingTemplates}
            hasMore={hasMore}
            onLoadMore={loadMore}
            value={formData.templateId || ''}
            onChange={(e: React.ChangeEvent<HTMLSelectElement>) => handleTemplateSelect(e.target.value)}
            placeholder="Select a Carter DSP template"
          />
        </Field>

        {selectedTemplate && (
          <div className={styles.templateDetails}>
            <Field label="Placement for Carter Bidder" fullWidth required>
              <CarterSelect
                options={
                  socialPlacements?.channels?.[0]?.data?.[0]?.data?.[0]?.data
                    ?.map((channel: AdSlotData) => ({
                      label: channel.placementName || '',
                      value: channel.placementId || '',
                    }))
                    .filter((option: { label: any; value: any }) => option.label && option.value) ?? []
                }
                width="100%"
                hasMore={hasMore}
                onLoadMore={loadMore}
                value={selectedPlacementId || ''}
                onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setSelectedPlacementId(e.target.value)}
                placeholder="Select a placement"
              />
            </Field>
            <div className={styles.formFields}>{renderFieldsInRows()}</div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CarterBidderTemplatePanel;
