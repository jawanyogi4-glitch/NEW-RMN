import React, { useMemo } from 'react';
import { useFormikContext } from 'formik';
import { EditableTypedTranslation } from 'types';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
import { BookCheck, ImageIcon } from '@/lib/icons';
import ConfigurableFormField from '@/components/configurable-form-field/configurable-form-field.component';
import {
  applyEffectiveEditability,
  EditableAssetTranslation,
  groupOffsiteCreativeFields,
  OFFSITE_CREATIVE_FORM_NOTES,
  toAssetFormKey,
} from '../../helper/offsite-creative-form.helper';
import { resolveOffsiteCreativeAdType } from '../../helper/offsite-creative-unified-bridge.helper';
import { partitionOffsiteDisplayFormAssets } from '../../helper/offsite-creative-display.helper';
import styles from '../../styles/offsite-creative-edit-form.module.scss';
import OffsiteCreativeAssetField from './common/offsite-creative-asset-field/offsite-creative-asset-field.component';
import OffsiteDisplayCreativeUpload from './offsite-display-creative-upload/offsite-display-creative-upload.component';
import OffsiteAssetGridUploadSection from './offsite-asset-grid-upload-section/offsite-asset-grid-upload-section.component';

interface OffsiteCreativeFormProps {
  entityData: unknown;
  translations: EditableTypedTranslation[];
  assets: EditableAssetTranslation[];
  canEditAll: boolean;
  isCreativeAccepted: boolean;
}

const OffsiteCreativeForm: React.FC<OffsiteCreativeFormProps> = ({
  entityData,
  translations,
  assets,
  canEditAll,
  isCreativeAccepted,
}) => {
  const { values, setFieldValue, errors, touched, submitCount } = useFormikContext<Record<string, unknown>>();

  const getFieldError = (key: string) => {
    const error = errors[key];
    if (!error) return undefined;
    return touched[key] || submitCount > 0 ? String(error) : undefined;
  };

  const adType = useMemo(
    () => resolveOffsiteCreativeAdType(values, entityData, translations),
    [values, entityData, translations],
  );
  const isDisplay = adType === 'DISPLAY';
  const { setupFields, otherFields } = useMemo(() => groupOffsiteCreativeFields(translations), [translations]);
  const { metadataAssets } = useMemo(
    () => (isDisplay ? partitionOffsiteDisplayFormAssets(assets) : { metadataAssets: [] }),
    [assets, isDisplay],
  );
  const hasSetupFields = setupFields.length > 0 || otherFields.length > 0;

  const renderTranslationField = (field: EditableTypedTranslation) => {
    const effectiveField = applyEffectiveEditability(field, canEditAll, isCreativeAccepted);

    return (
      <ConfigurableFormField
        key={field.key}
        field={effectiveField}
        value={values[field.key]}
        onChange={newValue => setFieldValue(field.key, newValue, true)}
        errorMessage={getFieldError(field.key)}
      />
    );
  };

  const renderAssetField = (asset: EditableAssetTranslation) => {
    const formKey = toAssetFormKey(asset.index, asset.key);
    const effectiveAsset = applyEffectiveEditability(asset, canEditAll, isCreativeAccepted);

    return (
      <OffsiteCreativeAssetField
        key={formKey}
        asset={effectiveAsset}
        assets={assets}
        formValues={values}
        value={values[formKey]}
        onChange={newValue => setFieldValue(formKey, newValue, true)}
        setFieldValue={setFieldValue}
        errorMessage={getFieldError(formKey)}
        canEditAll={canEditAll}
        adType={adType}
      />
    );
  };

  return (
    <div className={styles.form_container}>
      {hasSetupFields && (
        <FormCardLayout
          headerProps={{
            icon: <BookCheck />,
            title: OFFSITE_CREATIVE_FORM_NOTES.creativeSetup.cardTitle,
            subTitle: OFFSITE_CREATIVE_FORM_NOTES.creativeSetup.cardSubtitle,
          }}
        >
          <div className={styles.fields_grid}>
            {setupFields.map(renderTranslationField)}
            {otherFields.map(renderTranslationField)}
          </div>
        </FormCardLayout>
      )}

      {isDisplay ? (
        <>
          <OffsiteDisplayCreativeUpload
            assets={assets}
            canEditAll={canEditAll}
            isCreativeAccepted={isCreativeAccepted}
          />
          {metadataAssets.length > 0 && (
            <FormCardLayout
              headerProps={{
                icon: <ImageIcon />,
                title: 'Additional Asset Fields',
                subTitle: 'Destination, call to action, and other asset metadata',
              }}
            >
              <OffsiteAssetGridUploadSection
                assets={metadataAssets}
                renderAssetField={renderAssetField}
                withCard={false}
              />
            </FormCardLayout>
          )}
        </>
      ) : (
        <OffsiteAssetGridUploadSection assets={assets} renderAssetField={renderAssetField} />
      )}
    </div>
  );
};

export default OffsiteCreativeForm;
