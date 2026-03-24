import { Button, carterColors, Tooltip, Typography } from 'shyftlabs-dsl';
import { useEffect, useMemo, useState } from 'react';
import useSWR from 'swr';
import { AdItemInsightsInput, StatusType } from 'types';
import { ChevronsUpIcon } from 'lucide-react';
import { Dialog, Skeleton } from '@/lib/material-ui';
import { useAdItemDetailsView } from '@/modules/ad-item-details/context/ad-item-details-view.context';
import {
  getRecommendationMetaForAdItem,
  getRecommendationsMetaForAdItemDialog,
  normalizeAdItemRecommendationApiResponse,
  getRecommendationImpactDisplay,
  RecommendationKey,
  RecommendationMeta,
} from '@/modules/ad-item-details/helper/ad-item-recommendations.helper';
import { ArrowLeftIcon, ArrowRightIcon, CloseIcon, InfoIcon } from '@/lib/icons';
import { showAlert } from '@/redux/actions';
import AdItemService from '@/services/ad-item/ad-item.service';
import { AdItemRecommendationsApprovalDialog } from '../ad-item-recommendations-approval-dialog/ad-item-recommendations-approval-dialog.component';
import styles from './ad-item-recommendations.module.scss';

const MAX_VISIBLE_CARDS = 3;

const AdItemRecommendations = () => {
  const { adItem, isLoading, canEditAdItem, refetchAdItemDetails } = useAdItemDetailsView();
  const adItemService = useMemo(() => new AdItemService(), []);

  const adItemId = adItem?.id;
  const { data: recommendationApiResponse } = useSWR(
    adItemId ? ['getAdItemRecommendationById', adItemId] : null,
    ([, id]) => adItemService.getAdItemRecommendationById({ id: id as string }),
    { revalidateOnFocus: false },
  );

  const { recommendations: normalizedRecs, impacts } = useMemo(
    () => normalizeAdItemRecommendationApiResponse(recommendationApiResponse),
    [recommendationApiResponse],
  );

  const recommendationsSource = useMemo(() => {
    if (normalizedRecs && Object.keys(normalizedRecs).length > 0) {
      return normalizedRecs;
    }
    return adItem?.recommendations;
  }, [normalizedRecs, adItem?.recommendations]);

  const [recommendations, setRecommendations] = useState<Array<RecommendationMeta>>([]);
  const [initialRecommendation, setInitialRecommendation] = useState<RecommendationKey>();
  const [currentPage, setCurrentPage] = useState(0);
  const [isApplyDialogVisible, setIsApplyDialogVisible] = useState<boolean>(false);

  const isAutoUpdateKeywords = !!adItem?.autoUpdateKeywords;
  const isAutoUpdatePageCategories = !!adItem?.autoUpdatePageCategories;

  useEffect(() => {
    if (isApplyDialogVisible) {
      setIsApplyDialogVisible(false);
    }
    const rec = getRecommendationMetaForAdItem(recommendationsSource, impacts);
    setRecommendations(rec);
  }, [recommendationsSource, impacts]);

  const { totalPages, canGoNext, canGoPrev, translateX } = useMemo(() => {
    const totalPages = Math.ceil(recommendations.length / MAX_VISIBLE_CARDS);
    const canGoNext = currentPage < totalPages - 1;
    const canGoPrev = currentPage > 0;

    const translateX = -(currentPage * 100);
    return {
      totalPages,
      canGoNext,
      canGoPrev,
      translateX,
    };
  }, [currentPage, recommendations]);

  const noRecommendationText = useMemo(() => {
    switch (adItem?.status) {
      case StatusType.Active:
        return 'Your Ad Item is performing optimally. There are no new recommendations at the moment';
      case StatusType.Completed:
        return 'This Ad Item is complete. No further recommendations will be generated.';
      default:
        return 'There are no recommendations at the moment.';
    }
  }, [adItem?.status]);

  const recommendationForDialog = getRecommendationsMetaForAdItemDialog(recommendationsSource, {
    adItem,
    visibleRecommendations: recommendations,
    isAutoUpdateKeywords,
    isAutoUpdatePageCategories,
    impacts,
  });

  const handleCloseClick = (key: RecommendationKey) => {
    setRecommendations(prev => {
      const newRecommendations = prev.filter(prevItem => prevItem.key !== key);

      // Check if we need to auto-navigate to previous page
      const newTotalPages = Math.ceil(newRecommendations.length / MAX_VISIBLE_CARDS);
      if (currentPage >= newTotalPages && newTotalPages > 0) {
        setCurrentPage(newTotalPages - 1);
      }

      return newRecommendations;
    });
  };

  const handleNext = () => {
    setCurrentPage(prev => Math.min(prev + 1, totalPages - 1));
  };

  const handlePrev = () => {
    setCurrentPage(prev => Math.max(prev - 1, 0));
  };

  const handleDialogClose = () => {
    setInitialRecommendation(undefined);
    setIsApplyDialogVisible(false);
  };

  const handleDialogApply = async (options: {
    selected?: Array<{
      title: string;
      key: RecommendationKey;
      current?: string | number;
      recommended?: string | Array<string>;
      meta?: string | Array<string>;
    }>;
    type: 'draft' | 'approve';
  }) => {
    handleDialogClose();

    const recommendation = options.selected?.reduce(
      (acc, curr) => ({
        ...acc,
        [curr.key]: curr.meta,
      }),
      {},
    );

    const adItemInsightsInput: AdItemInsightsInput = {
      adItemId: adItem?.id,
      underReview: options.type === 'approve',
      recommendation,
    };

    const response = await adItemService.applyAdItemSuggestions({ adItemInsightsInput });
    if (response?.applyAdItemSuggestion?.id) {
      showAlert({
        title:
          options.type === 'approve'
            ? 'Your Suggestions are sent for approval!'
            : 'Your Suggestions are saved as Draft!',
        variant: 'success',
      });
      refetchAdItemDetails();
    }
  };

  if (isLoading) {
    return (
      <div className={styles.container}>
        <Typography variant="body-large-semibold" color={carterColors['text-900']}>
          Optimization Suggestions
        </Typography>
        <div className={styles.body_container}>
          <div className={styles.recommendations_list}>
            <Skeleton
              variant="rectangular"
              height={160}
              className={styles.recommendation_card}
              style={{ borderLeftColor: carterColors['grey-700'] }}
            />
            <Skeleton
              variant="rectangular"
              height={160}
              className={styles.recommendation_card}
              style={{ borderLeftColor: carterColors['grey-700'] }}
            />
            <Skeleton
              variant="rectangular"
              height={160}
              className={styles.recommendation_card}
              style={{ borderLeftColor: carterColors['grey-700'] }}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <Typography variant="body-large-semibold" color={carterColors['text-900']}>
        Optimization Suggestions
      </Typography>
      {!recommendations.length ? (
        <div className={styles.no_data_container}>
          <Typography variant="body-medium" color={carterColors['text-500']}>
            {noRecommendationText}
          </Typography>
        </div>
      ) : (
        <>
          <div className={styles.body_container}>
            <div
              className={styles.recommendations_list}
              style={{
                transform: `translateX(${translateX}%)`,
                width: `${(recommendations.length / MAX_VISIBLE_CARDS) * 100}%`,
              }}
            >
              {recommendations.map(item => (
                <div
                  className={styles.recommendation_card}
                  key={item.key}
                  style={{
                    borderLeftColor: item.color,
                  }}
                >
                  <div className={styles.card_header}>
                    <div
                      className={styles.caption_container}
                      style={{
                        backgroundColor: item.backgroundColor,
                      }}
                    >
                      <Typography variant="caption-medium" color={item.color}>
                        {item.caption}
                      </Typography>
                      <Tooltip title={item.description}>
                        <InfoIcon size={12} color={item.color} />
                      </Tooltip>
                    </div>
                    <CloseIcon size={16} onClick={() => handleCloseClick(item.key)} />
                  </div>
                  <div className={styles.card_content}>
                    <Typography variant="caption-medium" color={carterColors['text-900']}>
                      {item.title}
                    </Typography>
                    {item.impact &&
                      (() => {
                        const display = getRecommendationImpactDisplay(item.impact);
                        if (!display) return null;
                        const { percentageValues, label } = display;
                        return (
                          <div className={styles.impact_text}>
                            <div className={styles.impact_chips}>
                              {percentageValues.map((val, idx) => (
                                <>
                                  <span key={idx} className={styles.impact_chip}>
                                    <Typography variant="body-medium" color={carterColors['green-700']}>
                                      {val}%
                                    </Typography>
                                    <ChevronsUpIcon size={16} color={carterColors['green-700']} />
                                  </span>
                                  {idx < percentageValues.length - 1 && (
                                    <span className={styles.impact_separator}>-</span>
                                  )}
                                </>
                              ))}
                            </div>
                            <Typography variant="caption-regular" color={carterColors['text-700']}>
                              {label}
                            </Typography>
                          </div>
                        );
                      })()}
                  </div>
                  {item.actionable && (
                    <div className={styles.card_footer}>
                      <button
                        className={styles.card_button}
                        type="button"
                        onClick={() => {
                          const isDisabled = recommendationForDialog.some(
                            recItem => recItem.key === item.key && recItem.disabled,
                          );
                          if (!isDisabled) {
                            setInitialRecommendation(item.key);
                          }
                          setIsApplyDialogVisible(true);
                        }}
                      >
                        <Typography variant="caption-semibold" color={carterColors['brand-600']}>
                          View Detail
                        </Typography>
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
          {totalPages > 1 && (
            <div className={styles.list_actions}>
              <Button
                label="Previous"
                size="small"
                variant="text-only"
                icon={<ArrowLeftIcon />}
                iconPosition="left"
                onClick={handlePrev}
                disabled={!canGoPrev}
              />
              <div className={styles.pagination}>
                {Array.from({ length: totalPages }, (_, idx) => (
                  <div key={idx} className={styles.dot} data-active={idx === currentPage} />
                ))}
              </div>
              <Button
                label="Next"
                size="small"
                variant="text-only"
                icon={<ArrowRightIcon />}
                onClick={handleNext}
                disabled={!canGoNext}
              />
            </div>
          )}
        </>
      )}
      <Dialog open={isApplyDialogVisible} maxWidth="md" onClose={handleDialogClose}>
        <AdItemRecommendationsApprovalDialog
          recommendations={recommendationForDialog as any}
          initialSelection={initialRecommendation}
          handleClose={handleDialogClose}
          handleApply={handleDialogApply}
          autoUpdate={{
            keywords: isAutoUpdateKeywords,
            pageCategories: isAutoUpdatePageCategories,
          }}
          isActionable={{
            saveAsDraft: canEditAdItem,
            saveAndSubmit: canEditAdItem && adItem?.status === StatusType.Active,
          }}
        />
      </Dialog>
    </div>
  );
};

export default AdItemRecommendations;
