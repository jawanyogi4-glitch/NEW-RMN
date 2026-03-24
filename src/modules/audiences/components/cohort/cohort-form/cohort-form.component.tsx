import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/router';

import { Button } from 'shyftlabs-dsl';
import PageHeader from '@/components/page-header/page-header.component';
import ROUTES from '@/common/routes';
import SessionStorageService, { SESSION_STORAGE_KEYS } from '@/services/storage/session-storage.service';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import useUser from '@/contexts/user-data/user-data.hook';
import useAccountFeatures from '@/contexts/account-features/account-features.hook';
import { PlatformScope } from '@/common/constants';
import { CampaignDestinationSection } from '../sections';
import styles from '../../../styles/cohort-form.module.scss';
import OnsiteCohortForm from './onsite-cohort-form.component';
import OffsiteCohortForm from './offsite-cohort-form.component';

const CohortForm = () => {
  const router = useRouter();
  const { permission } = useUser();
  const { enableOnsiteAudience } = useFeatureFlag();
  const { query } = router;
  const { platformScope } = useAccountFeatures();
  const cohortId = query.id?.[0] as string;
  const destinationParam = query.destination as string | undefined;
  const sessionStorageService = useMemo(() => new SessionStorageService(), []);

  // Determine initial campaign destination based on query param
  const initialDestination = useMemo(() => {
    if (platformScope.both && enableOnsiteAudience) {
      return destinationParam === PlatformScope.OffSite ? PlatformScope.OffSite : PlatformScope.OnSite;
    }
    if (enableOnsiteAudience && platformScope.onsite) {
      return PlatformScope.OnSite;
    }
    return PlatformScope.OffSite;
  }, [enableOnsiteAudience, platformScope, destinationParam]);

  const [campaignDestination, setCampaignDestination] = useState<PlatformScope>(initialDestination);

  const onsiteCohortFormRef = React.useRef<any>(null);
  const offsiteCohortFormRef = React.useRef<any>(null);

  const handleFormSubmit = () => {
    if (campaignDestination === PlatformScope.OffSite) {
      offsiteCohortFormRef.current?.submit();
    } else {
      onsiteCohortFormRef.current?.submit();
    }
  };

  const isEditForm = !!router.query.id;

  const breadcrumbs = [
    { url: ROUTES.AUDIENCE.BASE, label: 'Audience' },
    { label: isEditForm ? 'Edit Audience' : 'Create New Audience' },
  ];

  const { enableSocialCampaign } = useFeatureFlag();
  const hasSocialCampaignAccess = enableSocialCampaign && !permission?.OFFSITE_CAMPAIGNS.noAccess;
  const enableDestinationSelection = enableOnsiteAudience && platformScope.both && hasSocialCampaignAccess && !cohortId;

  return (
    <div>
      <PageHeader
        showBackButton
        breadcrumbs={breadcrumbs}
        title={cohortId ? 'Edit Audience' : 'Create New Audience'}
        ActionComponent={() => (
          <div className={styles.form_action}>
            <Button
              variant="text-only"
              data-testid="cancel-button"
              onClick={() => {
                sessionStorageService.removeItem(SESSION_STORAGE_KEYS.AUDIENCE_WORKFLOW_DATA);
                router.replace(ROUTES.AUDIENCE.BASE);
              }}
              type="button"
              size="small"
              label="Cancel"
            />
            <Button
              data-testid="submit-button"
              variant="primary"
              label={cohortId ? 'Save Changes' : 'Create Audience'}
              type="button"
              size="small"
              onClick={handleFormSubmit}
            />
          </div>
        )}
      />
      <div className={styles.container}>
        {enableDestinationSelection && (
          <CampaignDestinationSection value={campaignDestination} onChange={setCampaignDestination} />
        )}

        {campaignDestination === PlatformScope.OffSite ? (
          <OffsiteCohortForm ref={offsiteCohortFormRef} cohortId={cohortId} />
        ) : (
          <OnsiteCohortForm ref={onsiteCohortFormRef} cohortId={cohortId} />
        )}
      </div>
    </div>
  );
};
export default CohortForm;
