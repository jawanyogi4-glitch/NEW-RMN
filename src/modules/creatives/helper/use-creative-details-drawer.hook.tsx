import { useMemo } from 'react';
import { carterColors, Typography } from 'shyftlabs-dsl';
import { Creative, CreativeSizeType, TargetingSourceType, ValueTargetingSourceResponse } from 'types';
import ROUTES from '@/common/routes';
import { convertToTitleCase } from '@/common/helpers';
import { AD_ITEM_SIZE, DATE_FORMAT } from '@/common/constants';
import Hyperlink from '@/components/hyperlink/hyperlink.component';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { toTitle } from '@/layouts/details-page-layout/helper/chart-plotter.helper';
import { useCreativeActionsHelper } from '@/modules/campaign-forms/creative/helper/creative-actons.helper';
import styles from '../styles/creative-details-drawer.module.scss';

type CreativeDetailsFieldRow = { label: string; value: any };
type PageCategoryChipOption = { value: string; targetingSourceType: TargetingSourceType };

type PageCategoryMappingRow = { id: string; name: string; isPageCategoryExact?: boolean };

function targetingSourceByCategoryId(
  responses: ReadonlyArray<ValueTargetingSourceResponse> | null | undefined,
): Map<string, TargetingSourceType> {
  return new Map((responses ?? []).map(row => [String(row.value), row.targetingSourceType] as const));
}

export const buildPageCategoryChipLists = (
  mapping: unknown[] | null | undefined,
  broadResponses: ReadonlyArray<ValueTargetingSourceResponse> | null | undefined,
  exactResponses: ReadonlyArray<ValueTargetingSourceResponse> | null | undefined,
): { exact: PageCategoryChipOption[]; broad: PageCategoryChipOption[] } => {
  const broadSourceById = targetingSourceByCategoryId(broadResponses);
  const exactSourceById = targetingSourceByCategoryId(exactResponses);

  const exact: PageCategoryChipOption[] = [];
  const broad: PageCategoryChipOption[] = [];

  for (const entry of mapping ?? []) {
    const row = entry as PageCategoryMappingRow;
    if (!row?.id) {
      continue;
    }

    const isExactMatch = Boolean(row.isPageCategoryExact);
    const lookup = isExactMatch ? exactSourceById : broadSourceById;
    const targetingSourceType = lookup.get(String(row.id)) ?? TargetingSourceType.Manual;

    const chip: PageCategoryChipOption = {
      value: `${row.id} - ${row.name}`,
      targetingSourceType,
    };

    if (isExactMatch) {
      exact.push(chip);
    } else {
      broad.push(chip);
    }
  }

  return { exact, broad };
};

export const useCreativeDetailsDrawerHelper = (creative: Creative) => {
  const { canEditCreative, canViewCreative } = useCreativeActionsHelper(creative);

  const creativeInfo = useMemo((): CreativeDetailsFieldRow[] => {
    if (!creative) {
      return [];
    }
    const creativeData: CreativeDetailsFieldRow[] = [
      {
        label: 'Name',
        value: creative.name,
      },
      {
        label: 'Creative Type',
        value: convertToTitleCase(creative.sizeType ?? ''),
      },
      {
        label: 'Creative Size',
        value:
          creative.sizeType !== CreativeSizeType.Display
            ? AD_ITEM_SIZE[creative.adSize as keyof typeof AD_ITEM_SIZE]
            : `${creative.adSize}`,
      },
      {
        label: 'Alt Text',
        value: creative.alternateText || '--',
      },
      {
        label: 'Comments',
        value: creative.comments || '--',
      },
      {
        label: 'Start Date',
        value: (
          <DateTime
            date={creative?.startDate}
            hideTime
            dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
            dateStyle={{ fontWeight: 'Semibold', color: carterColors['text-900'] }}
          />
        ),
      },
      {
        label: 'End Date',
        value: (
          <DateTime
            date={creative?.endDate}
            roundOff
            hideTime
            dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM}
            dateStyle={{ fontWeight: 'Semibold', color: carterColors['text-900'] }}
          />
        ),
      },
    ];
    const templateURL = `${ROUTES.CREATIVE.EDIT_TEMPLATE}/${creative?.templateId}`;
    creativeData.push({
      label: 'Template ID',
      value: creative?.templateId ? <Hyperlink label={creative?.templateId} url={templateURL} /> : 'N/A',
    });

    if (Number(creative.variable?.length) > 0) {
      creative.variable?.forEach(el => {
        creativeData.push({
          label: convertToTitleCase(el.name || el.placeholder),
          value: (
            <Typography variant="body-semibold" color={carterColors['text-900']} trimLength={25}>
              {el.value || '--'}
            </Typography>
          ),
        });
      });
    }
    return creativeData;
  }, [creative]);

  const creativeCompanionInfo = useMemo((): CreativeDetailsFieldRow[] => {
    if (!creative || !creative?.companionAd) {
      return [];
    }
    const creativeCompanionData: CreativeDetailsFieldRow[] = [
      {
        label: 'Companion Ad Type',
        value: convertToTitleCase(creative.companionAdType ?? ''),
      },
    ];

    let variables: CreativeDetailsFieldRow[] = [];

    if (creative.companionMetadata) {
      Object.entries(creative.companionMetadata)?.forEach(([key, value]: [string, any]) => {
        if (key === 'htmlContent' || key === 'templateContent') {
          return;
        }
        if (key === 'variable') {
          if (value && Array.isArray(value)) {
            variables =
              value.map((item: { name?: string; placeholder?: string; value?: string }) => ({
                label: item.name || item.placeholder || '',
                value: (
                  <Typography variant="body-semibold" color={carterColors['text-900']} trimLength={25}>
                    {item.value || '--'}
                  </Typography>
                ),
              })) ?? [];
          }
          return;
        }
        if (key === 'clickThroughUrl' && value) {
          let ctValue = value as string;
          if (!ctValue.startsWith('https://') && !ctValue.startsWith('http://')) {
            ctValue = `https://${ctValue}`;
          }
          creativeCompanionData.push({
            label: toTitle(key),
            value: ctValue ? (
              <Hyperlink label={ctValue} className={styles.link_container} url={ctValue} target="_blank" />
            ) : (
              '--'
            ),
          });
          return;
        }
        creativeCompanionData.push({
          label: toTitle(key),
          value: value || '--',
        });
      });
    }

    if (variables.length > 0) {
      const templateNameIndex = creativeCompanionData?.findIndex(item => item.label === 'Template Name');
      if (templateNameIndex !== -1) {
        creativeCompanionData.splice(templateNameIndex + 1, 0, ...variables);
      }
    }

    return creativeCompanionData;
  }, [creative]);

  const isCompanionAd = creative?.companionAd && creative?.sizeType === CreativeSizeType.Video;

  const isNativeAd = [CreativeSizeType.NativeFixed, CreativeSizeType.NativeDynamic].includes(
    creative?.sizeType as CreativeSizeType,
  );

  const isCompanionNativeAd = [CreativeSizeType.NativeFixed, CreativeSizeType.NativeDynamic].includes(
    creative?.companionAdType as CreativeSizeType,
  );

  const { exact: pageCategoryExact, broad: pageCategoryBroad } = useMemo(
    () =>
      buildPageCategoryChipLists(
        creative.pageCategoryMapping as unknown[] | undefined,
        creative.pageCategoriesResponse ?? [],
        creative.pageCategoriesExactResponse ?? [],
      ),
    [creative],
  );

  const targetingChipsCommonProps = {
    getLabel: (item: { value: string; targetingSourceType: TargetingSourceType }) => (
      <Typography trimLength={30} color={carterColors['brand-600']}>
        {item.value}
      </Typography>
    ),
    aiGenerated: (item: { targetingSourceType: TargetingSourceType }) =>
      item.targetingSourceType === TargetingSourceType.Auto,
    fallback: '--' as const,
  };

  const clickThroughUrl = useMemo(() => {
    let url = creative.clickThroughUrl;
    if (url && !url.startsWith('https://') && !url.startsWith('http://')) {
      url = `https://${url}`;
    }
    return url;
  }, [creative.clickThroughUrl]);

  return {
    creativeInfo,
    creativeCompanionInfo,
    isCompanionAd,
    isNativeAd,
    isCompanionNativeAd,
    pageCategoryExact,
    pageCategoryBroad,
    targetingChipsCommonProps,
    clickThroughUrl,
    canEditCreative,
    canViewCreative,
  };
};
