import { Button, carterColors, Chips, StatusChip, Typography } from 'shyftlabs-dsl';
import useSWR from 'swr';
import { useMemo, useState } from 'react';
import { Creative, CreativeSizeType, Maybe, WarningType } from 'types';
import { Skeleton } from '@/lib/material-ui';
import { useCampaignNavHelper, useCreativeHelper } from '@/modules/campaign/helpers/campaign-navigation.helper';
import { toTitleCase } from '@/common/helpers';
import CreativeService from '@/services/creative/creative.service';
import { CloseIcon } from '@/lib/icons';
import PageHeader from '@/components/page-header/page-header.component';
import { AI_TOOLTIP_TITLE, CreativeWarnings } from '@/common/constants';
import Hyperlink from '@/components/hyperlink/hyperlink.component';
import FieldItem from '@/components/field-item/field-item.component';
import CreativePreview from '@/components/creative-preview/creative-preview.component';
import WarningBar from '@/components/warning-bar/warning-bar.component';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import ProductCardCompact from '@/components/product-card-compact/product-card-compact.component';
import { useCreativeDetailsDrawerHelper } from '../helper/use-creative-details-drawer.hook';
import styles from '../styles/creative-details-drawer.module.scss';

interface ICreativeDetailsDrawer {
  creativeId: string;
  campaignId?: string;
  handleCloseDrawer?: () => void;
}

const CreativeDetailsDrawer: React.FC<ICreativeDetailsDrawer> = props => {
  const { creativeId, campaignId = '', handleCloseDrawer } = props;
  const { onViewClick } = useCreativeHelper();
  const { enableCreativeTargeting, enableBidMultiplier } = useFeatureFlag();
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

  const {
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
  } = useCreativeDetailsDrawerHelper(creative);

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
                {enableBidMultiplier && (
                  <WarningBar label="If the creative's bid multiplier is higher, it will override any active multipliers on keywords and categories." />
                )}
                <div className={styles.targeting_layout}>
                  <Typography variant="body-regular">Page Category</Typography>
                  <FieldItem
                    label="Exact Matching"
                    value={
                      <Chips
                        options={pageCategoryExact ?? []}
                        aiTooltipTitle={AI_TOOLTIP_TITLE.PAGE_CATEGORY}
                        {...targetingChipsCommonProps}
                      />
                    }
                  />
                  <FieldItem
                    label="Broad Matching"
                    value={
                      <Chips
                        options={pageCategoryBroad ?? []}
                        aiTooltipTitle={AI_TOOLTIP_TITLE.PAGE_CATEGORY}
                        {...targetingChipsCommonProps}
                      />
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
                      <Chips
                        options={creative.keywordsResponse ?? []}
                        aiTooltipTitle={AI_TOOLTIP_TITLE.KEYWORD}
                        {...targetingChipsCommonProps}
                      />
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
                      <Chips
                        options={creative.excludedKeywordsResponse ?? []}
                        aiTooltipTitle={AI_TOOLTIP_TITLE.KEYWORD}
                        {...targetingChipsCommonProps}
                      />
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
              label={item ? CreativeWarnings[item] : ''}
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
