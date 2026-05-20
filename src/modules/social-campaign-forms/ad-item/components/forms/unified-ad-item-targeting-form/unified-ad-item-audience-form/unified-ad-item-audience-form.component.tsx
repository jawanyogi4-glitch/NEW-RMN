import { useFormikContext } from 'formik';
import { carterColors } from 'shyftlabs-dsl';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
import { useAdItemFormStatus } from '@/modules/social-campaign-forms/ad-item/context/ad-item-status.provider';
import {
  UnifiedAdItemFormInput,
  UnifiedAudienceTargetingOptionType,
} from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form-types';
import UnifiedAudienceSelector from '@/modules/social-campaign-forms/common/unified-audience-selector/unified-audience-selector.component';
import { UsersIcon } from '@/lib/icons';
import { useOffsiteCohortForAdItem } from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form.helper';
import { useCampaignDetails } from '@/modules/social-campaign-forms/contexts/campaign-details.provider';

interface IUnifiedAdItemAudienceForm {
  handleRemoveTargeting: (type: UnifiedAudienceTargetingOptionType) => void;
}
const UnifiedAdItemAudienceForm: React.FC<IUnifiedAdItemAudienceForm> = ({ handleRemoveTargeting }) => {
  const { isViewMode } = useAdItemFormStatus();
  const { values, initialValues } = useFormikContext<UnifiedAdItemFormInput>();
  const { campaign } = useCampaignDetails();
  const {
    list: cohortList,
    isLoading: isLoadingCohorts,
    handleSearch: handleCohortSearch,
    handleScroll: handleCohortScroll,
  } = useOffsiteCohortForAdItem({ advertiserId: campaign?.brandId as string, channels: values.adAccounts });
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
        isActive: Number(values?.cohorts?.length) > 0 || Boolean(values?.audienceUi?.interestAudienceActive),
        defaultExpanded:
          Number(initialValues.cohorts?.length) > 0 || Boolean(initialValues.audienceUi?.interestAudienceActive),
      }}
    >
      <UnifiedAudienceSelector
        cohortList={cohortList}
        isLoadingCohorts={isLoadingCohorts}
        handleCohortSearch={handleCohortSearch}
        handleCohortScroll={handleCohortScroll}
        disabled={isViewMode}
      />
    </FormCardLayout>
  );
};

export default UnifiedAdItemAudienceForm;
