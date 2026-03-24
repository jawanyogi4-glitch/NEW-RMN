import { Creative, CreativeSizeType, Maybe, ProductMapping } from 'types';
import { useMemo } from 'react';
import { carterColors, StatusChip, Typography } from 'shyftlabs-dsl';
import CreativePreview from '@/components/creative-preview/creative-preview.component';
import { useVariablesForCreativeForm } from '@/modules/campaign-forms/creative/helper/creative-form-list.helper';
import FieldItem from '@/components/field-item/field-item.component';
import { convertToTitleCase } from '@/common/helpers';
import { AD_ITEM_SIZE, DATE_FORMAT } from '@/common/constants';
import useChangeRequestDetailsHelper from '@/modules/change-requests/provider/change-request-details.hook';
import { DateUtils } from '@/components/date-picker/helper/date-utils';
import useAccount from '@/contexts/account/account-data.hook';
import { annotateApprovalChanges } from '@/modules/change-requests/helpers/change-request.helper';
import ProductCardCompact from '@/components/product-card-compact/product-card-compact.component';
import styles from './approval-creative-configuration.module.scss';

interface IApprovalCreativeDetails {
  creative: Creative;
}

const ApprovalCreativeConfiguration: React.FC<IApprovalCreativeDetails> = props => {
  const { creative = {} } = props;
  const { timeZone } = useAccount();
  const { variables } = useVariablesForCreativeForm({ templateId: creative?.templateId as string });
  const { isDynamicApproval, getItemUpdatedFields } = useChangeRequestDetailsHelper();
  const updatedFields = getItemUpdatedFields(Number(creative?.id), 'creative');

  const previewContent = useMemo(() => {
    const content = {
      content: '',
      type: '',
      variables: creative?.variable as any,
      originalVariables: variables as any,
      subtitleUrl: '',
    };
    if (
      [CreativeSizeType.NativeDynamic, CreativeSizeType.NativeFixed].includes(creative?.sizeType as CreativeSizeType)
    ) {
      content.content = updatedFields?.htmlContent || (creative?.htmlContent as string);
      content.type = 'html';
    }
    if ([CreativeSizeType.Product, CreativeSizeType.Display].includes(creative?.sizeType as CreativeSizeType)) {
      content.content = updatedFields?.contentUrl || (creative.contentUrl as string);
      content.type = 'url';
    }
    if (creative?.sizeType === CreativeSizeType.Video) {
      content.content = updatedFields?.contentUrl || (creative.contentUrl as string);
      content.type = 'video';
      content.subtitleUrl = updatedFields?.subtitleUrl || (creative.subtitleUrl as string);
    }
    return content;
  }, [creative, variables, updatedFields]);

  const creativeFields = useMemo(() => {
    let fields: Array<{ label: string; value: React.ReactNode; updatedValue?: Maybe<string> }> = [];
    const shouldConsiderUpdate = isDynamicApproval && updatedFields !== undefined;

    const getCreativeSize = (sizeType: CreativeSizeType, adSize: string) => {
      if (sizeType === CreativeSizeType.Display) {
        return `${adSize}`;
      }
      return AD_ITEM_SIZE[adSize as keyof typeof AD_ITEM_SIZE];
    };

    fields.push({
      label: 'Creative ID',
      value: creative?.id,
    });
    if (creative?.templateId) {
      fields.push({
        label: 'Template ID',
        value: `${creative?.templateId}`,
        updatedValue: updatedFields?.templateId ? `${updatedFields.templateId}` : undefined,
      });
    }

    fields.push({
      label: 'Creative Type',
      value: convertToTitleCase(creative.sizeType ?? ''),
    });

    fields.push({
      label: 'Creative Size',
      value: getCreativeSize(creative.sizeType as CreativeSizeType, creative?.adSize as string),
      ...(updatedFields?.adSize && {
        updatedValue: getCreativeSize(updatedFields?.sizeType as CreativeSizeType, updatedFields?.adSize ?? ''),
      }),
    });
    fields.push({
      label: 'Name',
      value: creative.name,
      updatedValue: updatedFields?.name,
    });
    fields.push({
      label: 'Comments',
      value: creative?.comments,
      updatedValue: updatedFields?.comments,
    });
    fields.push({
      label: 'Alt Text',
      value: creative.alternateText,
      updatedValue: updatedFields?.alternateText,
    });

    const updatedStartDate = DateUtils.getFormattedDateTime({
      date: updatedFields?.startDate,
      timeZone,
      dateFormat: DATE_FORMAT.MMM_DD_YYYY_HH_MM,
    }).finalDate;
    const updatedEndDate = DateUtils.getFormattedDateTime({
      date: updatedFields?.endDate,
      timeZone,
      dateFormat: DATE_FORMAT.MMM_DD_YYYY_HH_MM,
      roundOff: true,
    }).finalDate;

    fields.push({
      label: 'Start Date',
      value: DateUtils.getFormattedDateTime({
        date: creative.startDate,
        timeZone,
        dateFormat: DATE_FORMAT.MMM_DD_YYYY_HH_MM,
      }).finalDate,
      ...(updatedStartDate && {
        updatedValue: updatedStartDate,
      }),
    });
    fields.push({
      label: 'End Date',
      value: DateUtils.getFormattedDateTime({
        date: creative.endDate,
        timeZone,
        roundOff: true,
        dateFormat: DATE_FORMAT.MMM_DD_YYYY_HH_MM,
      }).finalDate,
      ...(updatedEndDate && {
        updatedValue: updatedEndDate,
      }),
    });

    fields.push({
      label: 'Click-through Link',
      value: creative.clickThroughUrl,
      updatedValue: updatedFields?.clickThroughUrl,
    });

    if (shouldConsiderUpdate) {
      if (Number(updatedFields?.variable?.length) > 0) {
        updatedFields?.variable?.sort((a, b) => a.name.trim().localeCompare(b.name.trim()));
        updatedFields?.variable?.forEach(el => {
          fields.push({
            label: convertToTitleCase(el.name.trim()),
            value: creative?.variable?.find(item => item.key === el.key)?.value ?? '',
            updatedValue: el.value,
          });
        });
      }
    } else if (Number(creative?.variable?.length) > 0) {
      creative?.variable?.sort((a, b) => a.name.trim().localeCompare(b.name.trim()));
      creative?.variable?.forEach(el => {
        fields.push({
          label: convertToTitleCase(el.name.trim()),
          value: el.value,
        });
      });
    }

    if (!updatedFields) {
      fields = fields.map(({ updatedValue: _updatedValue, ...rest }) => rest);
    }

    return fields;
  }, [creative, updatedFields, isDynamicApproval]);

  const linkedProducts = useMemo(() => {
    let products: Array<ProductMapping & Partial<Record<'added' | 'removed', boolean>>> = [];
    if (!isDynamicApproval) {
      products = (creative.productMapping as Array<ProductMapping>) ?? [];
    } else {
      const shouldConsiderUpdate = isDynamicApproval && updatedFields !== undefined;
      products = annotateApprovalChanges({
        key: 'partNumber',
        original: (creative.productMapping as Array<ProductMapping>) ?? [],
        updated: updatedFields?.productMapping ?? [],
        shouldConsiderUpdate,
      });
    }
    products = products.sort((a, b) => Number(a?.outOfStockFlag) - Number(b?.outOfStockFlag));

    return products;
  }, [creative, updatedFields, isDynamicApproval]);

  return (
    <div className={styles.container}>
      <div className={styles.body_container}>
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
            creativeType={creative?.sizeType}
            creativeSize={updatedFields?.adSize || creative?.adSize}
            className={creative?.sizeType !== CreativeSizeType.NativeFixed ? styles.preview_wrapper : undefined}
          />
        </div>
        <div className={styles.info_wrapper}>
          {creativeFields.map(field => (
            <FieldItem key={field.label} label={field.label} value={field.value} updatedValue={field.updatedValue} />
          ))}
        </div>
      </div>
      <div className={styles.linked_products_container}>
        <Typography variant="caption-medium" color={carterColors['text-600']}>
          Linked Product Ads
        </Typography>
        {Number(linkedProducts?.length) > 0 ? (
          <div className={styles.products_layout}>
            {linkedProducts?.map(item => (
              <ProductCardCompact
                key={item?.partNumber}
                {...item}
                variant={item?.added ? 'success' : item?.removed ? 'danger' : 'regular'}
              />
            ))}
          </div>
        ) : (
          <StatusChip label="Unassigned" variant="inactive" />
        )}
      </div>
    </div>
  );
};

export default ApprovalCreativeConfiguration;
