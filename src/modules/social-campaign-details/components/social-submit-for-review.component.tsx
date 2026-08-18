import { useState } from 'react';
import { UnifiedCampaign, MediaPlanRequestInput, UnifiedAdItemMappingInput } from 'types';
import { carterColors, SearchField, Typography } from 'carter-dsl';
import { ClipboardCheck } from 'lucide-react';
import { useRouter } from 'next/router';
import NoDataPlaceholder from '@/components/no-data-placeholder/no-data-placeholder.component';
import UnifiedMediaPlanService from '@/services/unified-media-plan/unified-media-plan.service';
import { showAlert } from '@/redux/actions';
import ROUTES from '@/common/routes';
import InfiniteList from '@/components/infinite-list/infinite-list.component';
import { UnifiedEditConfirmDialog } from '@/modules/social-campaign-forms/common/unified-edit-confirm';
import styles from '../styles/social-submit-for-review.module.scss';
import useSocialSubmitForReviewHelper from '../helpers/social-submit-for-review.helper';
import SocialSubmitForReviewSelectAllRow from './social-submit-for-review-select-all-row.component';
import SocialSubmitForReviewEntityRow from './social-submit-for-review-entity-row.component';

export type MediaPlanSubmissionMode = 'create' | 'republish';

interface IOffsiteSubmitForReview {
  campaign: UnifiedCampaign;
  onCloseClick: () => void;
  isOpen?: boolean;
  mode?: MediaPlanSubmissionMode;
  onRepublishNext?: (payload: { unifiedAdItemList: UnifiedAdItemMappingInput[] }) => void;
  isSubmitting?: boolean;
}

const SocialSubmitForReview: React.FC<IOffsiteSubmitForReview> = props => {
  const { campaign, onCloseClick, isOpen = true, mode = 'create', onRepublishNext, isSubmitting = false } = props;
  const router = useRouter();
  const isRepublish = mode === 'republish';
  const [isCreatingMediaPlan, setIsCreatingMediaPlan] = useState(false);

  const { adItem, common, creative } = useSocialSubmitForReviewHelper({
    campaignId: campaign?.id ?? '',
    isModalOpen: isOpen,
    isRepublish,
    hasUnifiedChanges: !!campaign?.hasUnifiedChanges,
  });

  const buildUnifiedAdItemList = (): UnifiedAdItemMappingInput[] =>
    common.selectedEntities.map(item => ({
      unifiedAdItemId: item.id,
      unifiedCreativeIds: common.getCompleteCreativeIds(item, common.adItemMapping || []),
    }));

  const generateMediaPlan = async () => {
    setIsCreatingMediaPlan(true);
    try {
      const unifiedMediaPlanService = new UnifiedMediaPlanService();
      const mediaPlanPayload: MediaPlanRequestInput = {
        unifiedCampaignId: campaign.id,
        unifiedAdItemList: buildUnifiedAdItemList(),
      };

      const response = await unifiedMediaPlanService.createMediaPlan({
        request: mediaPlanPayload,
      });

      if (response?.createMediaPlan?.mediaPlan?.id) {
        showAlert({
          title: 'Media Plan Created Successfully',
          variant: 'success',
        });
        router.push({
          pathname: ROUTES.SOCIAL_CAMPAIGNS.PUBLISH_CAMPAIGN,
          query: { id: response?.createMediaPlan?.mediaPlan?.id, unifiedCampaignId: campaign.id },
        });
      }
    } finally {
      setIsCreatingMediaPlan(false);
    }
  };

  const handlePrimaryAction = () => {
    if (isRepublish) {
      onRepublishNext?.({ unifiedAdItemList: buildUnifiedAdItemList() });
      return;
    }
    generateMediaPlan();
  };

  const isActionLoading = isSubmitting || isCreatingMediaPlan;

  return (
    <UnifiedEditConfirmDialog
      open={isOpen}
      icon={<ClipboardCheck size={20} />}
      title="Select the ad items and creatives for Media Plan Submission"
      description={
        <Typography variant="label-large" color={carterColors['text-tertiary']}>
          Choose Ad Items and Creatives that will be submitted for Media Plan.
        </Typography>
      }
      variant="neutral"
      onCancel={onCloseClick}
      onConfirm={handlePrimaryAction}
      confirmLabel={isRepublish ? 'Next' : 'Submit'}
      cancelLabel="Cancel"
      confirmDisabled={!common.canSubmit}
      isConfirming={isActionLoading}
      width="lg"
      className={styles.dialog}
    >
      <SocialSubmitForReviewSelectAllRow
        {...common.selectAllStats}
        label="Select All Ad Item and Creatives"
        onCheckChange={common.handleCheckAll}
      />
      <div className={styles.sections_wrapper}>
        <div className={styles.ad_item_section}>
          <div className={styles.top_container}>
            <div className={styles.header_container}>
              <Typography variant="body-medium" color={carterColors['brand-700']}>
                Ad Items
              </Typography>
              <Typography variant="body-default" color={carterColors['brand-600']}>
                Selected: {adItem.selectAllStats.selected}
              </Typography>
            </div>
            <div className={styles.search_field}>
              <SearchField onChange={e => adItem.handleSearch(e.target.value)} placeholder="Search Ad Item" />
            </div>
          </div>
          <div className={styles.section_select_all_row}>
            <SocialSubmitForReviewSelectAllRow
              {...adItem.selectAllStats}
              variant="section"
              onCheckChange={adItem.handleCheckAll}
            />
          </div>
          <InfiniteList
            list={adItem.list}
            className={styles.list_container}
            FallbackComponent={() => <NoDataPlaceholder className={styles.empty_container} title="No Ad Item(s)" />}
            renderItem={item => (
              <SocialSubmitForReviewEntityRow
                entity={item?.name as string}
                disabled={!common.isSelectable(item.status) && !common.isAlreadyInMediaPlan(item)}
                isActive={adItem.isExpanded(item)}
                checked={adItem.isChecked(item)}
                // inclusionLabel={
                //   common.isAlreadyInMediaPlan(item)
                //     ? 'In Media Plan'
                //     : item.isAlreadyIncludedInMediaPlan === false
                //     ? 'New'
                //     : undefined
                // }
                onExpandClick={() => adItem.handleExpand(item)}
                onCheckChange={() => adItem.handleCheck(item)}
              />
            )}
          />
        </div>

        <div className={styles.creative_section}>
          <div className={styles.top_container}>
            <div className={styles.header_container}>
              <Typography variant="body-medium" color={carterColors['brand-700']}>
                Creatives
              </Typography>
              <Typography variant="body-default" color={carterColors['brand-600']}>
                Selected: {creative.selectAllStats.selected}
              </Typography>
            </div>
            <div className={styles.search_field}>
              <SearchField onChange={e => creative.handleSearch(e.target.value)} placeholder="Search Creative" />
            </div>
          </div>
          <div className={styles.section_select_all_row}>
            <SocialSubmitForReviewSelectAllRow
              {...creative.selectAllStats}
              variant="section"
              onCheckChange={creative.handleCheckAll}
            />
          </div>
          <InfiniteList
            list={creative.list}
            className={styles.list_container}
            FallbackComponent={() => (
              <NoDataPlaceholder
                className={styles.empty_container}
                title="No Creative(s)"
                description={'No Creative Found for this Ad Item'}
              />
            )}
            renderItem={item => (
              <SocialSubmitForReviewEntityRow
                entity={item?.name as string}
                disabled={!common.isSelectable(item.status) || common.isAlreadyInMediaPlan(item)}
                checked={creative.isChecked(item)}
                // inclusionLabel={
                //   common.isAlreadyInMediaPlan(item)
                //     ? 'In Media Plan'
                //     : item.isAlreadyIncludedInMediaPlan === false
                //     ? 'New'
                //     : undefined
                // }
                onCheckChange={() => creative.handleCheck(item)}
              />
            )}
          />
        </div>
      </div>
    </UnifiedEditConfirmDialog>
  );
};

export default SocialSubmitForReview;
