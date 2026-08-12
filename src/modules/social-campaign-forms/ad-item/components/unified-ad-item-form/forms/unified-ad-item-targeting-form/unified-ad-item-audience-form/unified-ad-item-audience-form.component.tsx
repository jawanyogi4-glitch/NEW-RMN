import { useMemo } from 'react';
import { useFormikContext } from 'formik';
import { carterColors } from 'shyftlabs-dsl';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
import { useAdItemFormStatus } from '@/modules/social-campaign-forms/ad-item/context/ad-item-status.provider';
import { isAlreadyInMediaPlan } from '@/modules/social-campaign-forms/common/unified-edit-confirm/unified-edit-confirm.helper';
import { useAdItemDetails } from '@/modules/social-campaign-forms/contexts/ad-item-details.provider';
import {
  UnifiedAdItemFormInput,
  UnifiedAudienceTargetingOptionType,
} from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form-types';
import UnifiedAudienceSelector from '@/modules/social-campaign-forms/common/unified-audience-selector/unified-audience-selector.component';
import { UsersIcon } from '@/lib/icons';
import { useFirstPartyAudienceForAdItem } from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form.helper';

interface IUnifiedAdItemAudienceForm {
  handleRemoveTargeting: (type: UnifiedAudienceTargetingOptionType) => void;
}
const UnifiedAdItemAudienceForm: React.FC<IUnifiedAdItemAudienceForm> = ({ handleRemoveTargeting }) => {
  const { isViewMode } = useAdItemFormStatus();
  const { adItem } = useAdItemDetails();
  const { values, initialValues } = useFormikContext<UnifiedAdItemFormInput>();
  const isAutoOptimizeLocked = useMemo(
    () =>
      isAlreadyInMediaPlan({
        status: adItem?.status,
        isAlreadyIncludedInMediaPlan: (adItem as { isAlreadyIncludedInMediaPlan?: boolean | null })
          ?.isAlreadyIncludedInMediaPlan,
      }) && Boolean(values.audienceUi?.interestAudienceActive),
    [adItem, values.audienceUi?.interestAudienceActive],
  );
  const {
    list: cohortList,
    isLoading: isLoadingCohorts,
    handleSearch: handleCohortSearch,
    handleScroll: handleCohortScroll,
  } = useFirstPartyAudienceForAdItem({ channels: values.adAccounts });
  return (
    <FormCardLayout
      headerProps={{
        icon: <UsersIcon color={carterColors['yellow-700']} />,
        iconVariant: 'warning',
        title: 'Select Audience Cohorts',
        subTitle: 'Select cohorts you want your campaign to target',
      }}
      collapseProps={{
        onDismiss: () => handleRemoveTargeting('audience'),
        showAddRemoveActions: true,
        isActive:
          Number(values?.firstPartyCohorts?.length) > 0 || Boolean(values?.audienceUi?.interestAudienceActive),
        defaultExpanded:
          Number(initialValues.firstPartyCohorts?.length) > 0 ||
          Boolean(initialValues.audienceUi?.interestAudienceActive),
      }}
    >
      <UnifiedAudienceSelector
        cohortList={cohortList}
        isLoadingCohorts={isLoadingCohorts}
        handleCohortSearch={handleCohortSearch}
        handleCohortScroll={handleCohortScroll}
        disabled={isViewMode}
        isAutoOptimizeLocked={isAutoOptimizeLocked}
      />
    </FormCardLayout>
  );
};

export default UnifiedAdItemAudienceForm;
