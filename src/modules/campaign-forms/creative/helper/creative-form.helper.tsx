import {
  AdItem,
  AdItemType,
  ApprovalRules,
  AudienceTargetExcludeKeywordType,
  AudienceTargetIncludeKeywordType,
  Creative,
  CreativeInput,
  CreativeSizeType,
  GetCreativeApprovalRulesMutationVariables,
  Maybe,
  PageCategory,
  TargetingSourceType,
} from 'types';
import { carterColors, Typography } from 'shyftlabs-dsl';
import DateTimeParser from '@/lib/date-time-parser';
import MediaService from '@/services/media/media.service';
import { DATE_FORMAT, AUTO_APPROVAL_HELPER_NOTE } from '@/common/constants';
import { DateUtils } from '@/components/date-picker/helper/date-utils';
import { showAlert } from '@/redux/actions';
import PageCategoryService from '@/services/page-category/page-category.service';
import CreativeService from '@/services/creative/creative.service';
import { CreativeFormInput } from '../context/creative-form.provider';
import styles from '../styles/creative-form.module.scss';

const creativeFormKeys = [
  'adItemId',
  'adSize',
  'alternateText',
  'clickThroughUrl',
  'companionAd',
  'companionAdType',
  'companionMetadata',
  'clickUrl',
  'comments',
  'contentUrl',
  'conversionUrl',
  'duration',
  'endDate',
  'htmlContent',
  'impressionUrl',
  'matchDates',
  'muted',
  'name',
  'productId',
  'productsRequired',
  'productIdList',
  'showProducts',
  'sizeType',
  'skipAllowed',
  'skipTime',
  'startDate',
  'subtitleUrl',
  'templateContent',
  'templateId',
  'templateName',
  'variable',
  'pageCategoriesInput',
  'pageCategoriesExactInput',
  'keywordType',
  'keywordsInput',
  'excludeKeywordType',
  'excludedKeywordsInput',
  'autoUpdateKeywords',
  'autoUpdatePageCategories',
  'isTargetingSystemGenerated',
] as const;

export const CREATIVE_FORM_INITIAL_VALUES: Record<(typeof creativeFormKeys)[number], any> = {
  adItemId: '',
  adSize: '',
  companionAd: false,
  companionAdType: '',
  companionMetadata: null,
  alternateText: '',
  clickThroughUrl: '',
  clickUrl: '',
  comments: '',
  contentUrl: '',
  conversionUrl: '',
  duration: '',
  endDate: DateTimeParser(),
  htmlContent: '',
  impressionUrl: '',
  matchDates: true,
  muted: false,
  name: '',
  productId: '',
  productIdList: [],
  productsRequired: false,
  showProducts: false,
  sizeType: '',
  skipAllowed: false,
  skipTime: '',
  startDate: DateTimeParser(),
  subtitleUrl: '',
  templateContent: '',
  templateId: '',
  templateName: '',
  variable: [],
  pageCategoriesInput: [],
  pageCategoriesExactInput: [],
  keywordType: '',
  excludeKeywordType: AudienceTargetExcludeKeywordType.ExactMatch,
  keywordsInput: [],
  excludedKeywordsInput: [],
  autoUpdateKeywords: false,
  autoUpdatePageCategories: false,
  isTargetingSystemGenerated: false,
};

export const getCreativeInitialValues = async ({
  creative,
  adItem,
  timeZone,
  isAdvertiser,
}: {
  creative?: Maybe<Creative>;
  adItem?: AdItem;
  timeZone?: string;
  isAdvertiser?: boolean;
}) => {
  const baseInitialValues: CreativeFormInput = {
    ...CREATIVE_FORM_INITIAL_VALUES,
    keywordType: isAdvertiser
      ? AudienceTargetIncludeKeywordType.PhraseMatch
      : AudienceTargetIncludeKeywordType.BroadMatch,
    excludeKeywordType: AudienceTargetExcludeKeywordType.ExactMatch,
    keywordsInput: [],
    excludedKeywordsInput: [],
    pageCategoriesInput: [],
    pageCategoriesExactInput: [],
  };

  let formValues: CreativeFormInput = creativeFormKeys.reduce(
    (acc, item) => ({
      ...acc,
      [item]: (creative as any)?.[item] || baseInitialValues[item],
    }),
    baseInitialValues,
  );

  if (!creative?.id && adItem?.id) {
    formValues = {
      ...formValues,
      adItemId: adItem.id,
      startDate: adItem.startDate,
      endDate: !DateUtils.isEOD(adItem.endDate, timeZone)
        ? DateTimeParser.utc(adItem.endDate).add(1, 'second')
        : adItem?.endDate,
      adSize: adItem.adSize?.[0] as AdItemType,
      sizeType: adItem.type as any,
      productsRequired: adItem.type === AdItemType.NativeFixed,
      matchDates: true,
      showProducts: [AdItemType.Video, AdItemType.NativeFixed].includes(adItem.type as AdItemType),
    };
    return formValues;
  }

  let productIdList: Array<any> = [];

  if (Number(creative?.productIdList?.length) > 0) {
    productIdList = creative?.productMapping ?? [];
    formValues.productIdList = productIdList;
  }

  if (creative?.keywordsResponse?.length || creative?.excludedKeywordsResponse?.length) {
    if (Number(creative?.keywordsResponse?.length) > 0) {
      formValues.keywordsInput =
        creative?.keywordsResponse?.map(item => ({
          value: item.value,
          targetingSourceType: item.targetingSourceType,
        })) ?? [];
    }
    if (Number(creative?.excludedKeywordsResponse?.length) > 0) {
      formValues.excludedKeywordsInput =
        creative?.excludedKeywordsResponse?.map(item => ({
          value: item.value,
          targetingSourceType: item.targetingSourceType,
        })) ?? [];
    }
  }

  if (creative?.pageCategoriesResponse?.length || creative?.pageCategoriesExactResponse?.length) {
    const pageCategoryService = new PageCategoryService();
    if (Number(creative?.pageCategoriesResponse?.length) > 0) {
      const pageCategoriesResponse = await pageCategoryService.getPageCategories({
        page: 1,
        pageSize: creative.pageCategoriesResponse?.length,
        filters: {
          sourceIds: creative?.pageCategoriesResponse?.map(item => item.value) ?? [],
        },
      });
      formValues.pageCategoriesInput =
        pageCategoriesResponse.data?.pageCategories.content.map(item => ({
          category: item as PageCategory,
          targetingSourceType:
            creative.pageCategoriesResponse?.find(response => response.value === item?.sourceId)?.targetingSourceType ??
            TargetingSourceType.Manual,
        })) ?? [];
    }
    if (Number(creative.pageCategoriesExactResponse?.length) > 0) {
      const pageCategoryExactResponse = await pageCategoryService.getPageCategories({
        page: 1,
        pageSize: creative.pageCategoriesExactResponse?.length,
        filters: {
          sourceIds: creative.pageCategoriesExactResponse?.map(item => item.value) ?? [],
        },
      });
      formValues.pageCategoriesExactInput =
        pageCategoryExactResponse.data?.pageCategories.content.map(item => ({
          category: item as PageCategory,
          targetingSourceType:
            creative.pageCategoriesExactResponse?.find(response => response.value === item?.sourceId)
              ?.targetingSourceType ?? TargetingSourceType.Manual,
        })) ?? [];
    }
  }

  return {
    ...formValues,
    endDate: !DateUtils.isEOD(formValues.endDate, timeZone)
      ? DateTimeParser.utc(formValues.endDate).add(1, 'second')
      : formValues?.endDate,
    ...(creative?.id && { matchDates: creative?.matchDates }),
    ...(creative?.id && { isTargetingSystemGenerated: creative?.isTargetingSystemGenerated }),
    ...(formValues.adSize === AdItemType.Product &&
      productIdList.length > 0 && {
        contentUrl: productIdList[0]?.thumbnail,
      }),
    ...(creative?.id && { autoUpdatePageCategories: creative.autoUpdatePageCategories }),
    ...(creative?.id && { autoUpdateKeywords: creative.autoUpdateKeywords }),
  };
};

type TNativeAdPayload = {
  variables: Array<any>;
  templateContent: string;
  htmlContent: string;
  name: string;
  campaignId: string;
  adItemId: string;
};

const sanitizeFileName = (fileName: string, charsToRemove: string[]): string => {
  const regex = new RegExp(`[${charsToRemove.join('')}]`, 'g');
  return fileName.replace(regex, '_');
};

const constructNativeAdPayload = async ({
  templateContent,
  htmlContent: prevHtmlContent,
  variables,
  name,
  campaignId,
  adItemId,
}: TNativeAdPayload) => {
  const htmlContent = variables?.reduce((acc, curr) => {
    return acc.replaceAll(`%${curr.placeholder}%`, curr.value);
  }, templateContent);
  let response = { htmlContent: prevHtmlContent };
  if (prevHtmlContent !== htmlContent) {
    response.htmlContent = htmlContent;
    try {
      const mediaService = new MediaService();
      const rawFileName = `${name.split(' ').join('_')}_${adItemId}_${campaignId}_${DateTimeParser().format(
        DATE_FORMAT.TIME_STAMP,
      )}.html`;
      const fileName = sanitizeFileName(rawFileName, [':']);
      const blob = new Blob([htmlContent], { type: 'text/html' });
      const fileURL = await mediaService.uploadMedia(blob, fileName);

      return { ...response, contentUrl: fileURL.signedUrl || '' };
    } catch (error) {
      showAlert({ title: (error as any)?.message, variant: 'danger' });
      throw error;
    }
  }
};

export const constructCreativePayload = async (values: CreativeFormInput, adItem?: AdItem, timeZone?: string) => {
  const { id: adItemId, type } = adItem ?? {};
  // When Creating a Creative, Value is initialized as an array, but while editing creative we can only single ad size
  const adSize = Array.isArray(values.adSize) ? values.adSize[0] : values.adSize ?? '';

  const formattedValues: CreativeInput = {
    ...values,
    productIdList: values.productIdList?.map(item => item.id) ?? [],
    name: values.name,
    adItemId: values.adItemId ?? adItemId ?? '',
    adSize,
    sizeType: values.sizeType ?? type,
    startDate: DateUtils.getStartDateInUTC(values.startDate, timeZone) as string,
    endDate: DateUtils.getEndDateInUTC(values.endDate, timeZone) as string,
    pageCategoriesInput:
      values?.pageCategoriesInput.map(item => ({
        value: item.category.sourceId,
        targetingSourceType: item.targetingSourceType,
      })) ?? undefined,
    pageCategoriesExactInput:
      values?.pageCategoriesExactInput.map(item => ({
        value: item.category.sourceId,
        targetingSourceType: item.targetingSourceType,
      })) ?? undefined,
    ...(values.keywordsInput?.length
      ? {
          keywordsInput: values.keywordsInput,
          keywordType: values.keywordType,
        }
      : {
          keywordsInput: null,
          keywordType: null,
        }),
    ...(values.excludedKeywordsInput?.length
      ? {
          excludedKeywordsInput: values.excludedKeywordsInput,
          excludeKeywordType: values.excludeKeywordType,
        }
      : {
          excludedKeywordsInput: null,
          excludeKeywordType: null,
        }),
    autoUpdateKeywords: values.autoUpdateKeywords,
    autoUpdatePageCategories: values.autoUpdatePageCategories,
    ...(!values.companionAd && {
      companionAdType: null,
    }),
  };

  if (!formattedValues.duration) {
    delete formattedValues.duration;
  } else {
    formattedValues.duration = Number(formattedValues.duration);
  }

  if (
    [CreativeSizeType.NativeFixed, CreativeSizeType.NativeDynamic].includes(
      formattedValues.sizeType as CreativeSizeType,
    )
  ) {
    const payload = await constructNativeAdPayload({
      campaignId: adItem?.campaignId as string,
      adItemId: adItem?.id as string,
      name: formattedValues.name,
      htmlContent: (formattedValues.htmlContent as string) ?? '',
      templateContent: (formattedValues.templateContent as string) ?? '',
      variables: formattedValues.variable ?? [],
    });
    if (payload?.contentUrl && payload.htmlContent) {
      formattedValues.contentUrl = payload.contentUrl;
      formattedValues.htmlContent = payload.htmlContent;
    }
  }

  if (
    formattedValues.companionAd &&
    [CreativeSizeType.NativeFixed, CreativeSizeType.NativeDynamic].includes(
      formattedValues.companionAdType as CreativeSizeType,
    )
  ) {
    const payload = await constructNativeAdPayload({
      campaignId: adItem?.campaignId as string,
      adItemId: adItem?.id as string,
      name: formattedValues.name,
      htmlContent: (formattedValues.companionMetadata.htmlContent as string) ?? '',
      templateContent: (formattedValues.companionMetadata.templateContent as string) ?? '',
      variables: formattedValues.companionMetadata.variable ?? [],
    });
    if (payload?.contentUrl && payload.htmlContent) {
      formattedValues.companionMetadata.contentUrl = payload.contentUrl;
      formattedValues.companionMetadata.htmlContent = payload.htmlContent;
    }
  }
  return formattedValues;
};

export const validateCreativeSize = (
  url: string,
  { width, height }: { width: number; height: number },
): Promise<{
  width: number;
  height: number;
  isDimensionsMatch: boolean;
  isAspectRatioMatch: boolean;
  isValid: boolean;
}> => {
  return new Promise((resolve, reject) => {
    const img = new Image();

    // To avoid cross-origin errors when just reading width/height
    img.crossOrigin = 'anonymous';

    img.onload = function () {
      // Calculate the aspect ratio of the provided ad size
      const expectedAspectRatio = (width / height).toFixed(2);

      // Calculate the actual aspect ratio of the loaded image
      const actualAspectRatio = (img.width / img.height).toFixed(2);

      // Check if both dimensions and aspect ratio match
      const isDimensionsMatch = img.width === width && img.height === height;
      const isAspectRatioMatch = expectedAspectRatio === actualAspectRatio;
      resolve({
        width: img.width,
        height: img.height,
        isDimensionsMatch,
        isAspectRatioMatch,
        isValid: isDimensionsMatch && isAspectRatioMatch,
      });
    };

    img.onerror = function () {
      reject(new Error('Failed to load image or image is blocked by CORS. Image URL might not be whitelisted'));
    };

    img.src = url;
  });
};

export const getCreativeDynamicApprovalWarningMessage = () => {
  return (
    <div>
      <Typography color={carterColors['text-700']} variant="body-bold">
        Submit for Approval:
      </Typography>
      <Typography color={carterColors['text-700']} variant="body-regular">
        Select to send your creative for approval. It will run with current settings until it's approved. Once approved,
        new settings will be applied.
      </Typography>
      <br />
      <Typography color={carterColors['text-700']} variant="body-bold">
        Save as Draft:
      </Typography>
      <Typography color={carterColors['text-700']} variant="body-regular">
        Select to save your creative as Draft. You can submit it for approval as you want.
      </Typography>
      <div className={styles.dynamic_approval_note}>
        <Typography variant="caption-regular">
          <strong>Note: </strong> {AUTO_APPROVAL_HELPER_NOTE}
        </Typography>
      </div>
    </div>
  );
};

export const getAutoFillTargetingErrorMsg = ({
  hasMissingKeywords,
  hasMissingPageCategory,
}: Record<'hasMissingPageCategory' | 'hasMissingKeywords', boolean>) => {
  if (hasMissingKeywords && hasMissingPageCategory) {
    return 'Auto Targeting not available for the product selected. Please add it manually.';
  } else if (hasMissingPageCategory) {
    return 'Categories not available for the product selected. Please add it manually.';
  } else if (hasMissingKeywords) {
    return 'Keywords not available for the product selected. Please add it manually.';
  }
};

export const getCreativeApprovalRules = async (
  payload: GetCreativeApprovalRulesMutationVariables,
  config: { isEditMode: boolean },
): Promise<ApprovalRules> => {
  if (config?.isEditMode) {
    const creativeService = new CreativeService();
    const response = await creativeService.getCreativeApprovalRules(payload);
    if (response?.getCreativeApprovalRules) {
      return response.getCreativeApprovalRules;
    }
    // Edit mode but no valid approval rules came back (backend error / empty response). Do NOT
    // fall back to the permissive default below - that would let updateCreative run despite the
    // failure. Throw so handleCreativeSubmit blocks the update.
    throw new Error('Unable to fetch creative approval rules.');
  }
  return { isActiveUnderReviewAllowed: false, isDraftAllowed: true, isPopUpNeeded: false };
};
