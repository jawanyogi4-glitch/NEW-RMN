import { Button, carterColors, Chips, StatusChip, Typography } from 'shyftlabs-dsl';
import useSWR from 'swr';
import { useMemo, useState } from 'react';
import { Creative, CreativeSizeType, Maybe, WarningType } from 'types';
import { Skeleton } from '@/lib/material-ui';
import ROUTES from '@/common/routes';
import { useCampaignNavHelper, useCreativeHelper } from '@/modules/campaign/helpers/campaign-navigation.helper';
import { convertToTitleCase, toTitleCase } from '@/common/helpers';
import CreativeService from '@/services/creative/creative.service';
import { CloseIcon } from '@/lib/icons';
import PageHeader from '@/components/page-header/page-header.component';
import { AD_ITEM_SIZE, AdItemWarnings, DATE_FORMAT } from '@/common/constants';
import Hyperlink from '@/components/hyperlink/hyperlink.component';
import FieldItem from '@/components/field-item/field-item.component';
import CreativePreview from '@/components/creative-preview/creative-preview.component';
import WarningBar from '@/components/warning-bar/warning-bar.component';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import { useCreativeActionsHelper } from '@/modules/campaign-forms/creative/helper/creative-actons.helper';
import { toTitle } from '@/layouts/details-page-layout/helper/chart-plotter.helper';
import ProductCardCompact from '@/components/product-card-compact/product-card-compact.component';
import styles from '../styles/creative-details-drawer.module.scss';

interface ICreativeDetailsDrawer {
  creativeId: string;
  campaignId?: string;
  handleCloseDrawer?: () => void;
}

const CreativeDetailsDrawer: React.FC<ICreativeDetailsDrawer> = props => {
  const { creativeId, campaignId = '', handleCloseDrawer } = props;
  const { onViewClick } = useCreativeHelper();
  const { enableCreativeTargeting } = useFeatureFlag();
  const { enableKeywordBroadMatch } = useConfigs();
  const { handleCreativeEdit } = useCampaignNavHelper();
  const creativeService = useMemo(() => new CreativeService(), []);
  const [creativeWarnings, setCreativeWarnings] = useState<Maybe<WarningType>[]>([]);

  const { data, isLoading, isValidating } = useSWR(
    { key: 'creative-details-for-preview-drawer', creativeId },
    payload => (payload.creativeId ? creativeService.getCreativeById({ id: creativeId }, { silent: true }) : undefined),
    {
      onSuccess: response => {
        if (response?.data?.creativeById?.warnings?.length) {
          setCreativeWarnings(response?.data?.creativeById?.warnings ?? []);
        }
      },
    },
  );

  const creative = (data?.data?.creativeById as Creative) ?? {};

  const creativeInfo = useMemo(() => {
    if (!creative) {
      return [];
    }
    const creativeData: Array<{ label: string; value: any }> = [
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

  const creativeCompanionInfo = useMemo(() => {
    if (!creative || !creative?.companionAd) {
      return [];
    }
    const creativeCompanionData: Array<{ label: string; value: any }> = [
      {
        label: 'Companion Ad Type',
        value: convertToTitleCase(creative.companionAdType ?? ''),
      },
    ];

    let variables: Array<{ label: string; value: any }> = [];

    if (creative.companionMetadata) {
      Object.entries(creative.companionMetadata)?.forEach(([key, value]: any) => {
        if (key === 'htmlContent' || key === 'templateContent') {
          return;
        }
        if (key === 'variable') {
          if (value && Array.isArray(value)) {
            variables =
              value.map(item => ({
                label: item.name || item.placeholder,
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
          let ctValue = value;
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

  const { canEditCreative, canViewCreative } = useCreativeActionsHelper(creative);

  const { exact: pageCategoryExact, broad: pageCategoryBroad } = creative.pageCategoryMapping?.reduce(
    (acc, item) => {
      const key = item.isPageCategoryExact ? 'exact' : 'broad';
      return { ...acc, [key]: acc[key].concat(`${item.id} - ${item.name}`) };
    },
    { exact: [], broad: [] },
  ) ?? { exact: [], broad: [] };

  const getChipLabel = (item: string | null) => (
    <Typography color={carterColors['brand-700']} trimLength={30}>
      {item}
    </Typography>
  );

  let { clickThroughUrl } = creative;
  if (clickThroughUrl && !clickThroughUrl.startsWith('https://') && !clickThroughUrl.startsWith('http://')) {
    clickThroughUrl = `https://${clickThroughUrl}`;
  }

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <PageHeader title="Creative Preview" ActionComponent={() => <CloseIcon onClick={handleCloseDrawer} />} />
      </div>
      <div className={styles.body_container}>
        <CreativePreview
          content={(isNativeAd ? creative?.htmlContent : creative?.contentUrl) ?? ''}
          subtitleUrl={creative?.subtitleUrl}
          variables={creative?.variable ?? []}
          type={creative?.sizeType === CreativeSizeType.Video ? 'video' : isNativeAd ? 'html' : 'url'}
        />
        {isLoading || isValidating ? (
          <Skeleton height={200} variant="rectangular" />
        ) : (
          <>
            <div className={styles.card_layout}>
              <Typography variant="body-large-semibold" color={carterColors['text-900']}>
                General Information
              </Typography>
              <div className={styles.grid_layout}>
                {creativeInfo.map(item => (
                  <FieldItem key={item.label} label={item.label} value={item.value} />
                ))}
              </div>
              <div className={styles.products_container}>
                <Typography variant="body-medium" color={carterColors['text-600']}>
                  Products
                </Typography>
                {Number(creative.productMapping?.length) > 0 ? (
                  <div className={styles.product_layout}>
                    {creative.productMapping?.map(item => (
                      <ProductCardCompact key={item?.partNumber} {...item} />
                    ))}
                  </div>
                ) : (
                  <StatusChip label="Unassigned" variant="inactive" />
                )}
              </div>
              <div className={styles.link_container}>
                <FieldItem
                  label="Click-through link"
                  value={
                    clickThroughUrl ? (
                      <Hyperlink label={clickThroughUrl} url={clickThroughUrl} target="_blank" />
                    ) : (
                      'N/A'
                    )
                  }
                />
              </div>
            </div>
            {isCompanionAd && (
              <div className={styles.card_layout}>
                <Typography variant="body-large-semibold" color={carterColors['text-900']}>
                  Companion Information
                </Typography>
                <CreativePreview
                  content={
                    (isCompanionNativeAd
                      ? creative?.companionMetadata?.htmlContent
                      : creative?.companionMetadata?.contentUrl) ?? ''
                  }
                  subtitleUrl={creative?.companionMetadata?.subtitleUrl}
                  variables={creative?.companionMetadata?.variable ?? []}
                  type={isCompanionNativeAd ? 'html' : 'url'}
                />
                <div className={styles.grid_layout}>
                  {creativeCompanionInfo.map(item => (
                    <FieldItem key={item.label} label={item.label} value={item.value} />
                  ))}
                </div>
              </div>
            )}
            {enableCreativeTargeting && (
              <div className={styles.card_layout}>
                <Typography variant="body-large-semibold" color={carterColors['text-900']}>
                  Targeting Information
                </Typography>
                <div className={styles.targeting_layout}>
                  <Typography variant="body-regular">Page Category</Typography>
                  <FieldItem
                    label="Exact Matching"
                    value={
                      Number(pageCategoryExact?.length) > 0 ? (
                        <Chips options={pageCategoryExact} getLabel={getChipLabel} />
                      ) : (
                        '--'
                      )
                    }
                  />
                  <FieldItem
                    label="Broad Matching"
                    value={
                      Number(pageCategoryBroad?.length) > 0 ? (
                        <Chips options={pageCategoryBroad} getLabel={getChipLabel} />
                      ) : (
                        '--'
                      )
                    }
                  />
                </div>
                <div className={styles.targeting_layout}>
                  <Typography variant="body-regular">Keywords</Typography>
                  <FieldItem
                    label={
                      creative.keywordType
                        ? `${toTitleCase(creative.keywordType)} (Positive Match)`
                        : 'Not Selected (Positive Match)'
                    }
                    value={
                      Number(creative.keywords?.length) > 0 ? (
                        <Chips options={creative.keywords ?? []} getLabel={getChipLabel} />
                      ) : (
                        '--'
                      )
                    }
                  />
                  <FieldItem
                    label={
                      enableKeywordBroadMatch
                        ? creative.excludeKeywordType
                          ? `${toTitleCase(creative.excludeKeywordType)} (Negative Match)`
                          : 'Not Selected (Negative Match)'
                        : 'Negative Match'
                    }
                    value={
                      Number(creative.excludedKeywords?.length) > 0 ? (
                        <Chips options={creative.excludedKeywords ?? []} getLabel={getChipLabel} />
                      ) : (
                        '--'
                      )
                    }
                  />
                </div>
              </div>
            )}
          </>
        )}
      </div>
      {creativeWarnings.length > 0 && (
        <div className={styles.warnings_container}>
          {creativeWarnings.map(item => (
            <WarningBar
              label={item ? AdItemWarnings[item as WarningType] : ''}
              key={item}
              onCloseClick={() => setCreativeWarnings(prev => prev.filter(prevItem => prevItem !== item))}
            />
          ))}
        </div>
      )}
      <div className={styles.footer_container}>
        {canEditCreative && (
          <Button
            label="Edit Creative"
            variant="tertiary"
            disabled={!creative.id}
            onClick={() => {
              handleCreativeEdit(creative, campaignId);
            }}
          />
        )}
        {canViewCreative && (
          <Button
            label="More Details"
            variant="text-only"
            onClick={() => {
              onViewClick(creative, campaignId);
            }}
          />
        )}
      </div>
    </div>
  );
};

export default CreativeDetailsDrawer;
