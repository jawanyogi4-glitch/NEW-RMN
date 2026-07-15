import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { CarterTabs, CarterTabType } from 'shyftlabs-dsl';
import { Creative } from 'types';
import { CircularProgress } from '@/lib/material-ui';
import CreativeService from '@/services/creative/creative.service';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import useChangeRequestDetailsHelper from '@/modules/change-requests/provider/change-request-details.hook';
import { CREATIVE_CHANGE_KEYS } from '@/modules/change-requests/helpers/change-request.helper';
import { CREATIVE_COMPARISON_CHANGE_KEYS } from '@/modules/change-requests/helpers/change-request-comparison.helper';
import ApprovalCreativeConfiguration from './tabs/approval-creative-configuration/approval-creative-configuration.component';
import ApprovalCreativeTargeting from './tabs/approval-creative-targeting/approval-creative-targeting.component';
import ApprovalCreativeCompanion from './tabs/approval-creative-companion/approval-creative-companion.component';
import styles from './approval-creative-details.module.scss';

interface IApprovalCreativeDetails {
  creativeId: string;
  adItemId?: number;
  companionMetadata?: Record<string, any>;
}

const ApprovalCreativeDetails: React.FC<IApprovalCreativeDetails> = props => {
  const { creativeId, adItemId, companionMetadata } = props;
  const {
    getChangedKeys,
    getItemUpdatedFields,
    isArchived,
    isBidMultiplierChangeRequest,
    isComparisonLoading,
    isDynamicApproval,
    comparisonFields,
  } = useChangeRequestDetailsHelper();
  const { enableCreativeTargeting } = useFeatureFlag();
  const creativeService = useMemo(() => new CreativeService(), []);
  const [activeTab, setActiveTab] = useState<string>('configuration');

  const { data, isLoading, isValidating } = useSWR(
    { key: 'creative-details-for-approval-creative-details', creativeId, isArchived },
    payload =>
      payload.creativeId && !payload.isArchived
        ? creativeService.getCreativeById({ id: payload.creativeId }, { silent: true })
        : undefined,
  );
  const creative = isArchived ? (props as Creative) : data?.data?.creativeById;
  const companion = isArchived ? companionMetadata : data?.data?.creativeById?.companionMetadata;
  const updatedFields = getItemUpdatedFields(Number(creativeId), 'creative');
  const changedKeys = getChangedKeys(Number(creativeId), 'creative', creative);
  const companionChangedKeys = getChangedKeys(Number(creativeId), 'companion', companion);
  const creativeChangeKeys = comparisonFields ? CREATIVE_COMPARISON_CHANGE_KEYS : CREATIVE_CHANGE_KEYS;

  const creativeTabs: CarterTabType[] = useMemo(() => {
    const configChanged =
      changedKeys.some(key => creativeChangeKeys.configurationKeys.includes(key)) || isBidMultiplierChangeRequest;
    const targetingChanged = changedKeys.some(key => creativeChangeKeys.targetingKeys.includes(key));
    const companionChanged = companionChangedKeys.some(key => creativeChangeKeys.companionKeys.includes(key));
    const tabsArr = [
      {
        title: (
          <p className={styles.changes_indicator_container}>
            {configChanged && !isArchived ? <span className={styles.changes_indicator}></span> : null}
            Configuration
          </p>
        ),
        tabKey: 'configuration',
        component: ApprovalCreativeConfiguration,
        additionalData: { creative },
      },
    ];

    const showCompanionTab = updatedFields?.companionAd || creative?.companionAd;
    if (enableCreativeTargeting) {
      tabsArr.push({
        title: (
          <p className={styles.changes_indicator_container}>
            {targetingChanged && !isArchived ? <span className={styles.changes_indicator}></span> : null}
            Audience Targeting
          </p>
        ),
        tabKey: 'targeting',
        component: ApprovalCreativeTargeting,
        additionalData: { creative },
      });
    }
    if (showCompanionTab) {
      tabsArr.push({
        title: (
          <p className={styles.changes_indicator_container}>
            {companionChanged && !isArchived ? <span className={styles.changes_indicator}></span> : null}
            Companion Banner
          </p>
        ),
        tabKey: 'companion',
        component: ApprovalCreativeCompanion,
        additionalData: { creative },
      });
    }
    return tabsArr;
  }, [
    creative,
    enableCreativeTargeting,
    updatedFields,
    changedKeys,
    companion,
    companionChangedKeys,
    creativeChangeKeys,
    isBidMultiplierChangeRequest,
    adItemId,
    isArchived,
  ]);

  if (isLoading || isValidating || (isDynamicApproval && isComparisonLoading)) {
    return (
      <div className={styles.loader_container}>
        <CircularProgress size={26} />
      </div>
    );
  }

  return (
    <div>
      <CarterTabs variant="pill" noPadding tabs={creativeTabs} activeTab={activeTab} onChange={setActiveTab} />
    </div>
  );
};

export default ApprovalCreativeDetails;
