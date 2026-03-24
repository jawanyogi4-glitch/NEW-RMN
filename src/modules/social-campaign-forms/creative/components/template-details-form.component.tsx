import React, { useState, useMemo, useEffect } from 'react';
import { Button, CarterAccordion, CarterInput, carterColors, Typography } from 'shyftlabs-dsl';
import Field from '@/components/field/field.component';
import styles from '../styles/template-details-form.module.scss';
import { TemplateFormData, TemplateDetailsFormProps } from '../types/studio-template.types';
import { createDefaultFormData } from '../helpers/studio-template.helper';
import TemplateColorPicker from './template-color-picker.component';
import PlacementMediaPicker from './placement-media-picker.component';

const TemplateDetailsForm: React.FC<TemplateDetailsFormProps> = ({
  selectedTemplate,
  onSave,
  disabled = false,
  initialFormData,
  defaultValues,
  setHasFieldEdited,
}) => {
  const [formData, setFormData] = useState<TemplateFormData>(
    initialFormData || {
      heading: '',
      productDescription: '',
      productPrice: '',
      productImage: '',
      brandLogo: '',
      backgroundColor: '#667eea',
      headingTextColor: '#ffffff',
      descriptionTextColor: '#ffffff',
      tagline: '',
      taglineColor: '#ffffff',
      description: '',
      descriptionColor: '#ffffff',
    },
  );

  useEffect(() => {
    if (initialFormData) {
      setFormData(initialFormData);
    } else {
      const emptyDefaults: TemplateFormData = {
        heading: '',
        productDescription: '',
        productPrice: '',
        productImage: '',
        brandLogo: '',
        backgroundColor: '#667eea',
        headingTextColor: '#ffffff',
        descriptionTextColor: '#ffffff',
        tagline: '',
        taglineColor: '#ffffff',
        description: '',
        descriptionColor: '#ffffff',
      };
      setFormData(emptyDefaults);
    }
  }, [initialFormData]);

  const [isUploadingProductImage, setIsUploadingProductImage] = useState(false);
  const [isUploadingBrandLogo, setIsUploadingBrandLogo] = useState(false);

  // Get the baseline form data to compare against (defaults or initial)
  const baselineFormData = useMemo(() => {
    if (initialFormData) {
      return initialFormData;
    }
    if (defaultValues) {
      return createDefaultFormData(defaultValues);
    }
    return createDefaultFormData({});
  }, [initialFormData, defaultValues]);

  // Check if form has been modified from baseline
  const hasFormChanges = useMemo(() => {
    const formKeys = Object.keys(formData) as Array<keyof TemplateFormData>;
    return formKeys.some(key => {
      const currentValue = formData[key];
      const baselineValue = baselineFormData[key];
      return currentValue !== baselineValue;
    });
  }, [formData, baselineFormData]);

  const handleFieldChange = (field: keyof TemplateFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleColorReset = (field: keyof TemplateFormData) => {
    if (defaultValues && defaultValues[field] !== null && defaultValues[field] !== undefined) {
      const defaultValue = String(defaultValues[field] || '');
      handleFieldChange(field, defaultValue);
    }
  };

  const getDefaultColor = (field: keyof TemplateFormData): string | undefined => {
    if (!defaultValues) return undefined;
    const value = defaultValues[field];
    return value !== null && value !== undefined ? String(value) : undefined;
  };

  const handleProductImageSelect = async (url: string | string[]) => {
    setIsUploadingProductImage(true);
    try {
      const imageUrl = Array.isArray(url) ? url[0] : url;
      handleFieldChange('productImage', imageUrl);
    } finally {
      setIsUploadingProductImage(false);
    }
  };

  const handleBrandLogoSelect = async (url: string | string[]) => {
    setIsUploadingBrandLogo(true);
    try {
      const logoUrl = Array.isArray(url) ? url[0] : url;
      handleFieldChange('brandLogo', logoUrl);
    } finally {
      setIsUploadingBrandLogo(false);
    }
  };

  const handleSave = () => {
    setHasFieldEdited?.(true);
    onSave(formData);
  };

  const isFormDisabled = disabled;
  // Button should be disabled if form is disabled OR if there are no changes
  const isSaveButtonDisabled = isFormDisabled || !hasFormChanges;

  const shouldShowField = (fieldName: keyof TemplateFormData): boolean => {
    if (!defaultValues) return true;
    const value = defaultValues[fieldName];
    return value !== null && value !== undefined;
  };

  return (
    <CarterAccordion
      variant="secondary"
      backgroundColor={carterColors.white}
      hoverColor={carterColors['grey-100']}
      defaultOpen={true}
      title={
        <Typography variant="body-semibold" color={carterColors['text-900']}>
          Template Details
        </Typography>
      }
      contentPadding={16}
      headerHeight={56}
      themeProps={{
        container: { style: { border: `1px solid ${carterColors['grey-300']}`, borderRadius: '8px' } },
      }}
    >
      <div className={styles.container}>
        {selectedTemplate && (
          <div className={styles.subtitle}>
            <Typography variant="body-regular" color={carterColors['text-500']}>
              {selectedTemplate.templateName}
            </Typography>
          </div>
        )}

        <div className={styles.formFields}>
          <div className={styles.textFieldsRow}>
            {shouldShowField('heading') && (
              <Field label="Heading" errorMessage="">
                <CarterInput
                  value={formData.heading}
                  onChange={({ target }) => handleFieldChange('heading', target.value)}
                  placeholder="Enter a name for your creative"
                  disabled={isFormDisabled}
                />
              </Field>
            )}

            {shouldShowField('productPrice') && (
              <Field label="Product Price" errorMessage="">
                <CarterInput
                  value={formData.productPrice}
                  onChange={({ target }) => handleFieldChange('productPrice', target.value)}
                  placeholder="Enter product price"
                  iconProps={{
                    end: [{ icon: <Typography>$</Typography> }],
                  }}
                  disabled={isFormDisabled}
                />
              </Field>
            )}

            {shouldShowField('tagline') && (
              <Field label="Tagline" errorMessage="">
                <CarterInput
                  value={formData.tagline}
                  onChange={({ target }) => handleFieldChange('tagline', target.value)}
                  placeholder="Enter tagline"
                  disabled={isFormDisabled}
                />
              </Field>
            )}

            {shouldShowField('description') && (
              <Field label="Description" errorMessage="">
                <CarterInput
                  value={formData.description}
                  onChange={({ target }) => handleFieldChange('description', target.value)}
                  placeholder="Enter description"
                  disabled={isFormDisabled}
                />
              </Field>
            )}
          </div>

          {(shouldShowField('backgroundColor') ||
            (shouldShowField('headingTextColor') && shouldShowField('heading')) ||
            (shouldShowField('descriptionTextColor') && shouldShowField('productPrice')) ||
            (shouldShowField('taglineColor') && shouldShowField('tagline')) ||
            (shouldShowField('descriptionColor') && shouldShowField('description'))) && (
            <div className={styles.colorRow}>
              {shouldShowField('backgroundColor') && (
                <Field label="" errorMessage="">
                  <TemplateColorPicker
                    label="Background"
                    currentColor={formData.backgroundColor}
                    handleColorChange={color => handleFieldChange('backgroundColor', color)}
                    disabled={isFormDisabled}
                    defaultColor={getDefaultColor('backgroundColor')}
                    onReset={() => handleColorReset('backgroundColor')}
                  />
                </Field>
              )}

              {shouldShowField('headingTextColor') && shouldShowField('heading') && (
                <Field label="" errorMessage="">
                  <TemplateColorPicker
                    label="Heading Text"
                    currentColor={formData.headingTextColor}
                    handleColorChange={color => handleFieldChange('headingTextColor', color)}
                    disabled={isFormDisabled}
                    defaultColor={getDefaultColor('headingTextColor')}
                    onReset={() => handleColorReset('headingTextColor')}
                  />
                </Field>
              )}

              {shouldShowField('descriptionTextColor') && shouldShowField('productPrice') && (
                <Field label="" errorMessage="">
                  <TemplateColorPicker
                    label="Price Text"
                    currentColor={formData.descriptionTextColor}
                    handleColorChange={color => handleFieldChange('descriptionTextColor', color)}
                    disabled={isFormDisabled}
                    defaultColor={getDefaultColor('descriptionTextColor')}
                    onReset={() => handleColorReset('descriptionTextColor')}
                  />
                </Field>
              )}

              {shouldShowField('taglineColor') && shouldShowField('tagline') && (
                <Field label="" errorMessage="">
                  <TemplateColorPicker
                    label="Tagline Color"
                    currentColor={formData.taglineColor}
                    handleColorChange={color => handleFieldChange('taglineColor', color)}
                    disabled={isFormDisabled}
                    defaultColor={getDefaultColor('taglineColor')}
                    onReset={() => handleColorReset('taglineColor')}
                  />
                </Field>
              )}

              {shouldShowField('descriptionColor') && shouldShowField('description') && (
                <Field label="" errorMessage="">
                  <TemplateColorPicker
                    label="Description Color"
                    currentColor={formData.descriptionColor}
                    handleColorChange={color => handleFieldChange('descriptionColor', color)}
                    disabled={isFormDisabled}
                    defaultColor={getDefaultColor('descriptionColor')}
                    onReset={() => handleColorReset('descriptionColor')}
                  />
                </Field>
              )}
            </div>
          )}

          <div className={styles.uploadRow}>
            {shouldShowField('brandLogo') && (
              <Field label="Brand Logo" errorMessage="">
                <PlacementMediaPicker
                  contentUrl={formData.brandLogo}
                  onMediaSelect={handleBrandLogoSelect}
                  fetchMetadata={false}
                  mediaType="image"
                  disabled={isFormDisabled || isUploadingBrandLogo}
                />
              </Field>
            )}

            {shouldShowField('productImage') && (
              <Field label="Product image" errorMessage="">
                <PlacementMediaPicker
                  contentUrl={formData.productImage}
                  onMediaSelect={handleProductImageSelect}
                  fetchMetadata={false}
                  mediaType="image"
                  disabled={isFormDisabled || isUploadingProductImage}
                />
              </Field>
            )}
          </div>
        </div>

        <div className={styles.actions}>
          <Button
            label="Save Template Variables"
            variant="primary"
            onClick={handleSave}
            disabled={isSaveButtonDisabled}
          />
        </div>
      </div>
    </CarterAccordion>
  );
};

export default TemplateDetailsForm;
