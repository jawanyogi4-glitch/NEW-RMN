import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { Badge, CarterTabs, CarterTabType, Tooltip } from 'shyftlabs-dsl';
import { BudgetType } from 'types';
import { CircularProgress } from '@/lib/material-ui';
import AdItemService from '@/services/ad-item/ad-item.service';
import { ChangeRequestItemMapping } from '@/modules/change-requests/provider/change-request-details.provider';
import useChangeRequestDetailsHelper from '@/modules/change-requests/provider/change-request-details.hook';
import { AD_ITEM_CHANGE_KEYS } from '@/modules/change-requests/helpers/change-request.helper';
import { AD_ITEM_COMPARISON_CHANGE_KEYS } from '@/modules/change-requests/helpers/change-request-comparison.helper';
import ApprovalAdItemConfiguration from './tabs/approval-ad-item-configuration/approval-ad-item-configuration.component';
import ApprovalAdItemTargeting from './tabs/approval-ad-item-targeting/approval-ad-item-targeting.component';
import ApprovalAdItemBudget from './tabs/approval-ad-item-budget/approval-ad-item-budget.component';
import styles from './approval-ad-item-details.module.scss';
import ApprovalAdItemCreatives from './tabs/approval-ad-item-creatives/approval-ad-item-creatives.component';
import ApprovalAdItemBidMultiplier from './tabs/approval-ad-item-bid-multiplier/approval-ad-item-bid-multiplier.component';

interface IApprovalAdItemDetails extends ChangeRequestItemMapping {}

const ApprovalAdItemDetails: React.FC<IApprovalAdItemDetails> = props => {
  const { id, creativeMapping } = props;
  const {
    isArchived,
    isBidMultiplierChangeRequest,
    isComparisonLoading,
    isDynamicApproval,
    comparisonFields,
    getChangedKeys,
    getItemUpdatedFields,
    getBidMultiplierRowsForAdItem,
    getCreativeLevelBidMultiplierChangesForAdItem,
  } = useChangeRequestDetailsHelper();

  const bidMultiplierLeafCount = getBidMultiplierRowsForAdItem(Number(id)).length;
  const creativeBidMultiplierChanges = getCreativeLevelBidMultiplierChangesForAdItem(Number(id));
  const creativeBidMultiplierCount = creativeBidMultiplierChanges.length;

  const [activeTab, setActiveTab] = useState('configuration');
  const adItemService = useMemo(() => new AdItemService(), []);

  const { data, isLoading, isValidating } = useSWR({ key: 'ad-item-details', adItemId: id, isArchived }, payload =>
    payload.adItemId && !payload.isArchived
      ? adItemService.getAdItemById({ id: `${payload.adItemId}` }, { silent: true })
      : undefined,
  );

  const adItem = isArchived ? props : data?.data?.adItemById;
  const updatedFields = getItemUpdatedFields(Number(id), 'ad-item');

  const changedKeys = getChangedKeys(Number(id), 'ad-item', adItem);
  const adItemChangeKeys = comparisonFields ? AD_ITEM_COMPARISON_CHANGE_KEYS : AD_ITEM_CHANGE_KEYS;
  const adItemTabs = useMemo(() => {
    const isConfigChanged = changedKeys.some(key => adItemChangeKeys.configurationKeys.includes(key)) && !isArchived;

    let budgetKeys = adItemChangeKeys.budgetKeys;
    if (updatedFields?.budgetType === BudgetType.Daily) {
      budgetKeys = budgetKeys.filter(item => item !== 'perDayBudget');
    }
    let isBudgetChanged = changedKeys.some(key => budgetKeys.includes(key)) && !isArchived;

    const isTargetingChanged = changedKeys.some(key => adItemChangeKeys.targetingKeys.includes(key)) && !isArchived;

    const baseTabs: CarterTabType[] = [
      {
        title: (
          <p className={styles.changes_indicator_container}>
            {isConfigChanged ? <span className={styles.changes_indicator}></span> : null}
            Configuration
          </p>
        ),
        tabKey: 'configuration',
        component: ApprovalAdItemConfiguration,
        additionalData: {
          adItem,
        },
      },
      {
        title: (
          <p className={styles.changes_indicator_container}>
            {isBudgetChanged ? <span className={styles.changes_indicator}></span> : null}
            Budget
          </p>
        ),
        tabKey: 'budget',
        component: ApprovalAdItemBudget,
        additionalData: { adItem },
      },
      {
        title: (
          <p className={styles.changes_indicator_container}>
            {isTargetingChanged ? <span className={styles.changes_indicator}></span> : null}
            Audience Targeting
          </p>
        ),
        tabKey: 'targeting',
        component: ApprovalAdItemTargeting,
        additionalData: { adItem },
      },
    ];
    if (bidMultiplierLeafCount > 0) {
      baseTabs.push({
        title: (
          <p className={styles.changes_indicator_container}>
            Bid Multiplier
            <span className={styles.creative_count}>
              <Badge variant="primary" label={String(bidMultiplierLeafCount)} />
            </span>
          </p>
        ),
        tabKey: 'bid-multiplier',
        component: ApprovalAdItemBidMultiplier,
        additionalData: { ...props },
      });
    }

    const creativeCount = isBidMultiplierChangeRequest ? creativeBidMultiplierCount : Number(creativeMapping?.length);

    if (creativeCount > 0) {
      baseTabs.push({
        title: (
          <p className={styles.changes_indicator_container}>
            {false ? <span className={styles.changes_indicator}></span> : null}
            Creatives
          </p>
        ),
        tabKey: 'creatives',
        iconProps: {
          icon: (
            <Tooltip title={`Total Creatives : ${`${creativeCount}`.padStart(2, '0')}`} placement="bottom-start">
              <div className={styles.creative_count}>
                <Badge variant="primary" label={`${creativeCount}`.padStart(2, '0')} />
              </div>
            </Tooltip>
          ),
        },
        component: ApprovalAdItemCreatives,
        additionalData: { ...props },
      });
    }
    return baseTabs;
  }, [
    adItem,
    props,
    changedKeys,
    comparisonFields,
    creativeMapping,
    isBidMultiplierChangeRequest,
    updatedFields,
    isArchived,
    id,
    bidMultiplierLeafCount,
    creativeBidMultiplierCount,
  ]);

  if (!isBidMultiplierChangeRequest && (isLoading || isValidating || (isDynamicApproval && isComparisonLoading))) {
    return (
      <div className={styles.loader_container}>
        <CircularProgress size={26} />
      </div>
    );
  }

  if (!adItemTabs.length) {
    return null;
  }

  return (
    <div>
      <CarterTabs
        variant="pill"
        noPadding
        className={styles.tabs_container}
        tabs={adItemTabs}
        activeTab={activeTab}
        onChange={setActiveTab}
      />
    </div>
  );
};

export default ApprovalAdItemDetails;
