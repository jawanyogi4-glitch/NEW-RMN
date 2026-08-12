import { UnifiedCampaign, MediaPlanRequestInput, UnifiedAdItemMappingInput } from 'types';
import { Button, carterColors, SearchField, Typography } from 'carter-dsl';
import { useRouter } from 'next/router';
import NoDataPlaceholder from '@/components/no-data-placeholder/no-data-placeholder.component';
import UnifiedMediaPlanService from '@/services/unified-media-plan/unified-media-plan.service';
import { showAlert } from '@/redux/actions';
import ROUTES from '@/common/routes';
import InfiniteList from '@/components/infinite-list/infinite-list.component';
import EntityRowSelector from '@/modules/campaigns/submodule/common/entity-row-selector/entity-row-selector.component';
import DuplicateDialogHeader from '@/modules/campaigns/submodule/common/duplicate-dialog-header/duplicate-dialog-header.component';
import SelectAllRow from '@/modules/campaigns/submodule/common/select-all-row/select-all-row.component';
import styles from '../styles/social-submit-for-review.module.scss';
import useSocialSubmitForReviewHelper from '../helpers/social-submit-for-review.helper';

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
  const {
    campaign,
    onCloseClick,
    isOpen = true,
    mode = 'create',
    onRepublishNext,
    isSubmitting = false,
  } = props;
  const router = useRouter();
  const isRepublish = mode === 'republish';

  const { adItem, common, creative } = useSocialSubmitForReviewHelper({
    campaignId: campaign.id ?? '',
    isModalOpen: isOpen,
    isRepublish,
    hasUnifiedChanges: !!campaign.hasUnifiedChanges,
  });

  const buildUnifiedAdItemList = (): UnifiedAdItemMappingInput[] =>
    common.selectedEntities.map(item => ({
      unifiedAdItemId: item.id,
      unifiedCreativeIds: common.getCompleteCreativeIds(item, common.adItemMapping || []),
    }));

  const generateMediaPlan = async () => {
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
  };

  const handlePrimaryAction = () => {
    if (isRepublish) {
      onRepublishNext?.({ unifiedAdItemList: buildUnifiedAdItemList() });
      return;
    }
    generateMediaPlan();
  };

  return (
    <div className={styles.container}>
      <DuplicateDialogHeader
        title="Select the ad items and creatives for Media Plan Submission"
        subtitle="Choose Ad Items and Creatives that will be submitted for Media Plan."
        ActionComponent={
          <>
            <Button size="small" variant="tertiary" onClick={onCloseClick} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button
              size="small"
              disabled={!common.canSubmit || isSubmitting}
              loading={isSubmitting}
              onClick={handlePrimaryAction}
            >
              {isRepublish ? 'Next' : 'Submit'}
            </Button>
          </>
        }
      />
      <SelectAllRow
        {...common.selectAllStats}
        label="Select All Ad Item and Creatives"
        onCheckChange={common.handleCheckAll}
      />
      <div className={styles.sections_wrapper}>
        <div className={styles.ad_item_section}>
          <div className={styles.top_container}>
            <div className={styles.header_container}>
              <Typography variant="body-strong" color={carterColors['text-secondary']}>
                Ad Items
              </Typography>
              <Typography variant="label-default" color={carterColors['text-tertiary']}>
                Selected: {adItem.selectAllStats.selected}
              </Typography>
            </div>
            <SearchField onChange={e => adItem.handleSearch(e.target.value)} placeholder="Search Ad Item" />
          </div>
          <SelectAllRow {...adItem.selectAllStats} onCheckChange={adItem.handleCheckAll} />
          <InfiniteList
            list={adItem.list}
            className={styles.list_container}
            FallbackComponent={() => <NoDataPlaceholder className={styles.empty_container} title="No Ad Item(s)" />}
            renderItem={item => (
              <EntityRowSelector
                entity={item?.name as string}
                disabled={!common.isSelectable(item.status) && !common.isAlreadyInMediaPlan(item)}
                isActive={adItem.isExpanded(item)}
                checked={adItem.isChecked(item)}
                inclusionLabel={
                  common.isAlreadyInMediaPlan(item)
                    ? 'In Media Plan'
                    : item.isAlreadyIncludedInMediaPlan === false
                      ? 'New'
                      : undefined
                }
                onExpandClick={() => adItem.handleExpand(item)}
                onCheckChange={() => adItem.handleCheck(item)}
              />
            )}
          />
        </div>

        <div className={styles.creative_section}>
          <div className={styles.top_container}>
            <div className={styles.header_container}>
              <Typography variant="body-strong" color={carterColors['text-secondary']}>
                Creatives
              </Typography>
              <Typography variant="label-default" color={carterColors['text-tertiary']}>
                Selected: {creative.selectAllStats.selected}
              </Typography>
            </div>
            <SearchField onChange={e => creative.handleSearch(e.target.value)} placeholder="Search Creative" />
          </div>
          <SelectAllRow {...creative.selectAllStats} onCheckChange={creative.handleCheckAll} />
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
              <EntityRowSelector
                entity={item?.name as string}
                disabled={!common.isSelectable(item.status) || common.isAlreadyInMediaPlan(item)}
                checked={creative.isChecked(item)}
                inclusionLabel={
                  common.isAlreadyInMediaPlan(item)
                    ? 'In Media Plan'
                    : item.isAlreadyIncludedInMediaPlan === false
                      ? 'New'
                      : undefined
                }
                onCheckChange={() => creative.handleCheck(item)}
              />
            )}
          />
        </div>
      </div>
    </div>
  );
};

export default SocialSubmitForReview;
