import { UnifiedCampaign, MediaPlanRequestInput } from 'types';
import { Button, carterColors, SearchInput, Typography } from 'shyftlabs-dsl';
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
import useSocialSubmitForReviewHelper, { AdItemMapping } from '../helpers/social-submit-for-review.helper';

interface IOffsiteSubmitForReview {
  campaign: UnifiedCampaign & { adItemMapping: AdItemMapping[] };
  onCloseClick: () => void;
  isOpen?: boolean;
}

const SocialSubmitForReview: React.FC<IOffsiteSubmitForReview> = props => {
  const { campaign, onCloseClick, isOpen = true } = props;
  const router = useRouter();

  const { adItem, common, creative } = useSocialSubmitForReviewHelper({
    campaignId: campaign.id ?? '',
    isModalOpen: isOpen,
  });

  const generateMediaPlan = async () => {
    const unifiedMediaPlanService = new UnifiedMediaPlanService();
    const mediaPlanPayload: MediaPlanRequestInput = {
      unifiedCampaignId: campaign.id,
      unifiedAdItemList: common.selectedEntities.map(item => ({
        unifiedAdItemId: item.id,
        unifiedCreativeIds: common.getCompleteCreativeIds(item, campaign.adItemMapping || []),
      })),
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

  return (
    <div className={styles.container}>
      <DuplicateDialogHeader
        title="Select the ad items and creatives for Media Plan Submission"
        subtitle="Choose Ad Items and Creatives that will be submitted for Media Plan."
        ActionComponent={
          <>
            <Button label="Cancel" size="small" variant="text-only" onClick={onCloseClick} />
            <Button label="Submit" size="small" disabled={!common.canSubmit} onClick={generateMediaPlan} />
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
              <Typography variant="body-large-semibold" color={carterColors['text-700']}>
                Ad Items
              </Typography>
            </div>
            <SearchInput onSearch={adItem.handleSearch} placeholder="Search Ad Item" />
          </div>
          <SelectAllRow {...adItem.selectAllStats} onCheckChange={adItem.handleCheckAll} />
          <InfiniteList
            list={adItem.list}
            className={styles.list_container}
            FallbackComponent={() => <NoDataPlaceholder className={styles.empty_container} title="No Ad Item(s)" />}
            renderItem={item => (
              <EntityRowSelector
                entity={item?.name as string}
                disabled={!common.isSelectable(item.status) && !common.isAlreadyInMediaPlan(item.status)}
                isActive={adItem.isExpanded(item)}
                checked={adItem.isChecked(item) || common.isAlreadyInMediaPlan(item.status)}
                onExpandClick={() => adItem.handleExpand(item)}
                onCheckChange={() => adItem.handleCheck(item)}
              />
            )}
          />
        </div>

        <div className={styles.creative_section}>
          <div className={styles.top_container}>
            <div className={styles.header_container}>
              <Typography variant="body-large-semibold" color={carterColors['text-700']}>
                Creatives
              </Typography>
            </div>
            <SearchInput placeholder="Search Creative" onSearch={creative.handleSearch} />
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
                disabled={!common.isSelectable(item.status) || common.isAlreadyInMediaPlan(item.status)}
                checked={creative.isChecked(item) || common.isAlreadyInMediaPlan(item.status)}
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
