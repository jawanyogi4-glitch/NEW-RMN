import { Creative, CreativeSizeType, Maybe } from 'types';
import { useMemo } from 'react';
import { carterColors, Typography } from 'shyftlabs-dsl';
import startCase from 'lodash/startCase';
import CreativePreview from '@/components/creative-preview/creative-preview.component';
import { useVariablesForCreativeForm } from '@/modules/campaign-forms/creative/helper/creative-form-list.helper';
import FieldItem from '@/components/field-item/field-item.component';
import { convertToTitleCase } from '@/common/helpers';
import useChangeRequestDetailsHelper from '@/modules/change-requests/provider/change-request-details.hook';
import styles from './approval-creative-companion.module.scss';

interface IApprovalCreativeDetails {
  creative: Creative;
}

type VariableType = Record<'key' | 'name' | 'value' | 'placeholder', string>;
type CompanionFieldItem = {
  label: string;
  value: React.ReactNode;
  updatedValue?: Maybe<string>;
  isRemoved?: boolean;
};

const keysToIgnore = ['htmlContent', 'variable', 'templateContent', 'companionAdType'];

const formatCompanionFieldValue = (fieldValue: unknown): string => {
  if (fieldValue == null || fieldValue === '') {
    return '';
  }
  return typeof fieldValue === 'string' ? fieldValue : String(fieldValue);
};

const getCombinedVariables = ({
  original = [],
  updated,
  isDynamicApproval = false,
}: {
  original?: Array<VariableType>;
  updated?: Array<VariableType> | null;
  isDynamicApproval?: boolean;
}) => {
  const resolvedUpdated = updated ?? [];
  const baseArray: Array<CompanionFieldItem> = [];

  resolvedUpdated.forEach(updatedVariable => {
    const originalVariable = original?.find(item => item.key === updatedVariable.key);
    baseArray.push({
      label: updatedVariable.name || updatedVariable.placeholder,
      value: originalVariable?.value ?? '',
      updatedValue: updatedVariable.value,
    });
  });

  original
    ?.filter(item => resolvedUpdated.every(updatedItem => updatedItem.key !== item.key))
    .forEach(item => {
      if (!isDynamicApproval || item.value) {
        baseArray.push({
          label: item.name || item.placeholder,
          value: item.value ?? '',
          isRemoved: true,
        });
      }
    });

  return baseArray;
};

const isNativeAdType = (type?: Maybe<string>) =>
  [CreativeSizeType.NativeDynamic, CreativeSizeType.NativeFixed].includes(type as CreativeSizeType);

const isOtherAdType = (type?: Maybe<string>) =>
  [CreativeSizeType.Product, CreativeSizeType.Display].includes(type as CreativeSizeType);

const getContentForPreview = (adType?: Maybe<string>, metaData?: Record<'htmlContent' | 'contentUrl', string>) => {
  if (isNativeAdType(adType)) {
    return {
      content: metaData?.htmlContent ?? '',
      type: 'html',
    };
  } else if (isOtherAdType(adType)) {
    return {
      content: metaData?.contentUrl ?? '',
      type: 'url',
    };
  }
  return {};
};

const ApprovalCreativeCompanion: React.FC<IApprovalCreativeDetails> = props => {
  const { creative = {} } = props;
  const companionMetaData = creative?.companionMetadata;
  const { variables } = useVariablesForCreativeForm({ templateId: companionMetaData?.templateId as string });
  const { isDynamicApproval, getItemUpdatedFields } = useChangeRequestDetailsHelper();
  const updatedFields = getItemUpdatedFields(Number(creative?.id), 'creative');
  const previewContent = useMemo(() => {
    const content = {
      content: '',
      type: '',
      variables: companionMetaData?.variable as any,
    };

    if (updatedFields?.companionAd) {
      return {
        ...content,
        ...getContentForPreview(updatedFields?.companionAdType, updatedFields.companionMetadata),
      };
    } else {
      return {
        ...content,
        ...getContentForPreview(creative?.companionAdType, creative?.companionMetadata),
      };
    }
  }, [creative, variables, updatedFields]);

  const companionFields = useMemo(() => {
    let fields: Array<CompanionFieldItem> = [];
    const shouldConsiderUpdate = isDynamicApproval && updatedFields !== undefined;

    const isCompanionAdTypeRemoved = shouldConsiderUpdate && updatedFields?.hasOwnProperty('companionAdType') && updatedFields.companionAdType === null;

    fields.push({
      label: 'Companion Ad Type',
      value: convertToTitleCase(creative.companionAdType ?? ''),
      ...(shouldConsiderUpdate &&
        updatedFields?.companionAdType && {
          updatedValue: convertToTitleCase(updatedFields.companionAdType),
        }),
      ...(isCompanionAdTypeRemoved && { isRemoved: true }),
    });
    if (shouldConsiderUpdate) {
      Object.entries(updatedFields?.companionMetadata ?? {}).forEach(([key, value]) => {
        if (keysToIgnore.includes(key)) {
          return;
        }
        const oldValue = formatCompanionFieldValue(companionMetaData?.[key]);
        const isRemoved = value == null;

        fields.push({
          label: startCase(key),
          value: oldValue,
          ...(isRemoved ? { isRemoved: true } : { updatedValue: formatCompanionFieldValue(value) }),
        });
      });
    } else {
      Object.entries(companionMetaData).forEach(([key, value]) => {
        if (keysToIgnore.includes(key)) {
          return;
        }
        fields.push({
          label: startCase(key),
          value: value as string,
        });
      });
    }

    const combinedVariables = getCombinedVariables({
      original: companionMetaData?.variable,
      updated: updatedFields?.companionMetadata?.variable,
      isDynamicApproval,
    });

    if (combinedVariables.length > 0) {
      const templateNameIndex = fields?.findIndex(item => item.label === 'Template Name');
      if (templateNameIndex !== -1) {
        fields.splice(templateNameIndex + 1, 0, ...combinedVariables);
      }
    }
    if (!updatedFields) {
      fields = fields.map(({ updatedValue: _updatedValue, isRemoved: _isRemoved, ...rest }) => rest);
    }
    return fields;
  }, [creative, updatedFields, isDynamicApproval, companionMetaData]);

  return (
    <div className={styles.container}>
      <div className={styles.preview_container}>
        <Typography variant="body-regular" color={carterColors['text-900']}>
          Ad Preview
        </Typography>
        <Typography variant="body-regular" color={carterColors['text-600']}>
          View your creative ad
        </Typography>
        <CreativePreview
          {...(previewContent as any)}
          hideTitle
          creativeType={companionMetaData?.adSize}
          creativeSize={updatedFields?.companionAdType || creative?.companionAdType}
          className={styles.preview_wrapper}
        />
      </div>
      <div className={styles.info_wrapper}>
        {companionFields.map(field => (
          <FieldItem
            key={field.label}
            label={field.label}
            value={field.value}
            updatedValue={field.updatedValue}
            isRemoved={field.isRemoved}
          />
        ))}
      </div>
    </div>
  );
};

export default ApprovalCreativeCompanion;
