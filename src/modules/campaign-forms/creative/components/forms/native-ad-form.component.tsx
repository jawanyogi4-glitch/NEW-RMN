import { AdItemType, StatusType, Variable } from 'types';
import { carterColors, CarterInput, CarterRadioGroup, CarterSelect, Typography } from 'shyftlabs-dsl';
import { FormikErrors, FormikTouched, useFormikContext } from 'formik';
import { SetStateAction, useEffect, useState } from 'react';
import Field from '@/components/field/field.component';
import CreativePreview from '@/components/creative-preview/creative-preview.component';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { useAdItemDetails } from '@/modules/campaign-forms/contexts/ad-item-details.provider';
import { BOOLEAN_OPTIONS } from '@/common/picker-options';
import { BOOLEAN_ENUM } from '@/common/constants';
import VariableService from '@/services/variables/variables.service';
import LinkedProducts from '../common/linked-product.component';
import styles from '../../styles/forms/native-ad-form.module.scss';
import { useTemplateForCreativeForm } from '../../helper/creative-form-list.helper';
import { CreativeFormInput, useCreativeFormContext } from '../../context/creative-form.provider';
import VariableFields from '../common/variable-fields.component';

interface INativeAdForm {
  isCompanionAd?: boolean;
  values: CreativeFormInput;
  rootValues: CreativeFormInput;
  errors?: FormikErrors<CreativeFormInput>;
  touched?: FormikTouched<CreativeFormInput>;
  setFieldValue: (key: string, value: any) => void;
  adType?: AdItemType;
  setValues: (
    values: SetStateAction<CreativeFormInput>,
    shouldValidate?: boolean,
  ) => Promise<void | FormikErrors<CreativeFormInput>>;
}

const NativeAdForm: React.FC<INativeAdForm> = props => {
  const { isCompanionAd, touched = {}, errors = {}, values, rootValues, adType, setFieldValue, setValues } = props;
  const { client } = useConfigs();
  const [variables, setVariables] = useState<Array<Variable>>([]);
  const [isLoadingVariables, setIsLoadingVariables] = useState<boolean>(false);
  const { adItem } = useAdItemDetails();

  const { isViewMode, isEditMode, creative } = useCreativeFormContext();
  const { submitCount } = useFormikContext<CreativeFormInput>();

  const { isLoading, templateList, handleSearch, handleScroll, hasMore } = useTemplateForCreativeForm({
    platformIds: adItem?.platformIds,
    size: adType,
    status: StatusType.Active,
  });

  const fetchVariablesForTemplate = async (templateId?: string) => {
    if (!templateId) {
      return [];
    }
    const response = await new VariableService().getVariables({
      page: 1,
      pageSize: 20,
      filters: {
        templateId,
      },
    });
    return (response?.variables?.content as Array<Variable>) ?? [];
  };

  useEffect(() => {
    const templateId = isCompanionAd ? creative?.companionMetadata?.templateId : creative?.templateId;
    if (isEditMode && templateId) {
      fetchVariablesForTemplate(templateId).then(response => setVariables(response));
    }
  }, [isEditMode, creative, isCompanionAd]);

  const handleTemplateChange = async (templateId: string) => {
    const selectedTemplate = templateList.find(item => item.value === templateId);
    const baseValues = {
      templateId: selectedTemplate?.value ?? '',
      templateName: selectedTemplate?.item?.name ?? '',
      templateContent: selectedTemplate?.item?.htmlContent ?? '',
      variable: [],
    };
    if (isCompanionAd) {
      setValues(prev => ({
        ...prev,
        companionMetadata: {
          ...prev.companionMetadata,
          ...baseValues,
        },
      }));
    } else {
      setValues(prev => ({
        ...prev,
        ...baseValues,
      }));
    }

    // Logic to Fetch and set Variables;
    setIsLoadingVariables(true);
    const newVariables = await fetchVariablesForTemplate(templateId);
    setVariables(newVariables);
    let variableValues = [];
    const currentTemplateId = isCompanionAd ? values.templateId : creative?.templateId;
    if (templateId === currentTemplateId) {
      variableValues = isCompanionAd ? values.variable ?? [] : creative?.variable ?? [];
    } else {
      variableValues = newVariables.map(item => ({
        key: item?.id,
        name: item?.name,
        placeholder: item?.placeholder ? item?.placeholder.slice(1, -1) : '',
        value: '',
      }));
    }
    setFieldValue('variable', variableValues);
    setIsLoadingVariables(false);
  };

  return (
    <div className={styles.container}>
      <div className={styles.section}>
        <Field
          label="Template Id"
          required
          errorMessage={
            (touched.templateId || submitCount > 0) && ((!isLoadingVariables && errors.templateId) || errors.variable)
          }
        >
          <CarterSelect
            options={templateList}
            width="100%"
            isLoading={isLoading}
            hasMore={hasMore}
            disabled={isViewMode}
            onSearch={handleSearch}
            onLoadMore={handleScroll}
            value={values.templateId ?? ''}
            fallbackLabel={values.templateName ?? ''}
            trimLabelLength={50}
            onChange={({ target }) => {
              handleTemplateChange(target.value);
            }}
          />
        </Field>
        <VariableFields
          values={values.variable ?? []}
          variables={variables as Variable[]}
          disabled={isViewMode}
          handleValueChange={newValues => setFieldValue('variable', newValues)}
        />
        <Field label="Alt Text">
          <CarterInput
            name="alternateText"
            onChange={({ target }) => setFieldValue('alternateText', target.value)}
            disabled={isViewMode}
            placeholder="Alternate Text"
            value={values.alternateText as string}
          />
        </Field>
        {adType === AdItemType.NativeFixed && (
          <Field label="Does selected template need Product asset?">
            <CarterRadioGroup
              options={BOOLEAN_OPTIONS}
              value={rootValues.productsRequired ? BOOLEAN_ENUM.YES : BOOLEAN_ENUM.NO}
              radioFirst
              onValueChange={value => {
                const isChecked = value === BOOLEAN_ENUM.YES;
                setValues(prev => ({
                  ...prev,
                  productsRequired: isChecked,
                  showProducts: isChecked,
                  productIdList: [],
                }));
              }}
            />
          </Field>
        )}
        {adType === AdItemType.NativeDynamic && (
          <div>
            <Field label="Click through Link">
              <CarterInput
                value={values.clickThroughUrl as string}
                name="clickThroughUrl"
                disabled={isViewMode}
                onChange={({ target }) => setFieldValue('clickThroughUrl', target.value)}
                placeholder="Enter a Link"
              />
            </Field>
            <Typography fontSize="xs" verticalPadding="8px" color={carterColors['text-400']}>
              Click through link shall be within the {client?.name} domain
            </Typography>
          </div>
        )}
      </div>
      <div className={styles.section}>
        <CreativePreview
          content={values.templateContent ?? ''}
          type="html"
          variables={values.variable as Variable[]}
          originalVariables={variables as Variable[]}
        />
        <LinkedProducts isCompanionAd={isCompanionAd} />
      </div>
    </div>
  );
};

export default NativeAdForm;
