import React, { useMemo } from 'react';
import { useRouter } from 'next/router';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import useAccountFeatures from '@/contexts/account-features/account-features.hook';
import { PlatformScope } from '@/common/constants';
import ROUTES from '@/common/routes';
import { handleNavigateBack } from '@/common/routing-helper';
import OnsiteCohortForm from '@/modules/audiences/forms/onsite-cohort/onsite-cohort-form.component';
import UnifiedCohortForm from '@/modules/audiences/forms/unified-cohort/unified-cohort-form.component';
import { NextPageWithLayout } from '@/types/common';
import InternalLayout from '@/layouts/internal-layout/internal-layout';

const CohortFormShell: NextPageWithLayout = () => {
  const router = useRouter();
  const { enableOnsiteAudience } = useFeatureFlag();
  const { platformScope } = useAccountFeatures();
  const cohortId = router.query.id?.[0] as string | undefined;
  const destinationParam = router.query.destination as string | undefined;

  const campaignDestination = useMemo(() => {
    if (
      platformScope.both &&
      (destinationParam === PlatformScope.OffSite || destinationParam === PlatformScope.OnSite)
    ) {
      return destinationParam;
    }

    if (enableOnsiteAudience && platformScope.onsite && !platformScope.offsite) {
      return PlatformScope.OnSite;
    }
    if (platformScope.offsite && !platformScope.onsite) {
      return PlatformScope.OffSite;
    }
    if (enableOnsiteAudience && platformScope.onsite) {
      return PlatformScope.OnSite;
    }
    return PlatformScope.OffSite;
  }, [enableOnsiteAudience, platformScope, destinationParam]);

  const isUnified = campaignDestination === PlatformScope.OffSite;
  const listTab = isUnified ? 'unified-cohorts' : 'onsite-cohorts';
  const listHref = `${ROUTES.AUDIENCE.BASE}?tab=${listTab}`;
  const pageTitle = cohortId ? 'Edit Audience' : 'Create New Audience';

  const pageHeader = {
    title: pageTitle,
    description: 'Create an audience by using specific criteria to target the right audience for your Campaign.',
    breadcrumbs: [{ href: listHref, label: 'Audience' }, { label: pageTitle }],
    onBack: () => handleNavigateBack(router, listHref),
  };

  if (isUnified) {
    return <UnifiedCohortForm cohortId={cohortId} {...pageHeader} />;
  }

  return <OnsiteCohortForm cohortId={cohortId} {...pageHeader} />;
};

CohortFormShell.getLayout = page => <InternalLayout>{page}</InternalLayout>;

export default CohortFormShell;
