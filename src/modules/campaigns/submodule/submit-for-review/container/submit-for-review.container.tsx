import { Campaign, StatusType } from 'types';
import { Button, carterColors, SearchInput, Typography } from 'shyftlabs-dsl';
import { showAlert } from '@/redux/actions';
import InfiniteList from '@/components/infinite-list/infinite-list.component';
import NoDataPlaceholder from '@/components/no-data-placeholder/no-data-placeholder.component';
import ChangeRequestService from '@/services/change-request/change-request.service';
import DuplicateDialogHeader from '../../common/duplicate-dialog-header/duplicate-dialog-header.component';
import useSubmitForReviewHelper, { AdItemMapping } from '../helper/submit-for-review.helper';
import SelectAllRow from '../../common/select-all-row/select-all-row.component';
import EntityRowSelector from '../../common/entity-row-selector/entity-row-selector.component';
import styles from './submit-for-review.module.scss';

type TSubmitForReview = {
  campaign: Campaign & { adItemMapping: AdItemMapping[] };
  onCloseClick: () => void;
  onSubmitClick: () => void;
};

const SubmitForReview: React.FC<TSubmitForReview> = props => {
  const { campaign, onCloseClick, onSubmitClick } = props;

  const { adItem, common, creative } = useSubmitForReviewHelper({
    adItemMapping: campaign.adItemMapping ?? [],
  });

  const handleSubmitForReview = async () => {
    const changeRequestService = new ChangeRequestService();
    const changeRequest = {
      campaignId: campaign.id ?? '',
      campaignName: campaign.name ?? '',
      campaignStatus: common.isSelectable(campaign.status) ? StatusType.Pending : (campaign.status as StatusType),
      adItemMapping: common.selectedEntities,
    };
    const response = await changeRequestService.createChangeRequest({
      changeRequest,
    });
    if (response?.createChangeRequest?.id) {
      showAlert({ title: 'Campaign has been submitted for approval', variant: 'success' });
      onSubmitClick();
    }
  };

  return (
    <div className={styles.container}>
      <DuplicateDialogHeader
        title="Select the Ad Items and Creatives for submission"
        subtitle="Choose Ad Items and Creatives that will be submitted for approval"
        ActionComponent={
          <>
            <Button label="Cancel" size="small" variant="text-only" onClick={onCloseClick} />
            <Button label="Submit" size="small" disabled={!common.canSubmit} onClick={handleSubmitForReview} />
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
                disabled={!common.isSelectable(item.status)}
                status={{ status: item.status }}
                isActive={adItem.isExpanded(item)}
                checked={adItem.isChecked(item)}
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
                disabled={!common.isSelectable(item.status)}
                status={{ status: item.status }}
                checked={creative.isChecked(item)}
                onCheckChange={() => creative.handleCheck(item)}
              />
            )}
          />
        </div>
      </div>
    </div>
  );
};

export default SubmitForReview;
