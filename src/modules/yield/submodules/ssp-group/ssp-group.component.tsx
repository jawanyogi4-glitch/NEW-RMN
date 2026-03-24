import React, { ReactNode, useRef } from 'react';
import router from 'next/router';
import { Button, CarterTabs, CarterTabType } from 'shyftlabs-dsl';
import { FormikProps } from 'formik';
import { SspBidRequestSettingsInput } from 'types';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import PageHeader from '@/components/page-header/page-header.component';
import useTabChangeHelper from '@/common/hooks/tab-change.hook';
import ROUTES from '@/common/routes';
import useUser from '@/contexts/user-data/user-data.hook';
import SSPListingComponent from '../../components/ssp-listing/ssp-listing.component';
import BidRequestSetting from '../../components/bid-request-setting/bid-request-setting.component';
import styles from './ssp-group.module.scss';

const SSPContainer = () => {
  const { currentTab, handleTabChange } = useTabChangeHelper();
  const [selectedSSP, setSelectedSSP] = React.useState<string | null>(null);

  const { permission } = useUser();
  const hasEditAccess = permission?.YIELD.fullAccess;

  const formRef = useRef<FormikProps<SspBidRequestSettingsInput>>();

  const yieldTabs: CarterTabType[] = [
    {
      title: 'SSP Integrated',
      component: SSPListingComponent,
      additionalData: {
        selectedSSP,
        setSelectedSSP,
      },
    },
    {
      title: 'Bid Request Settings',
      component: BidRequestSetting,
      additionalData: {
        formRef,
      },
    },
  ];

  // yieldTabs = !hasEditAccess ? yieldTabs.filter(item => item.title != 'Bid Request Settings') : yieldTabs;

  return (
    <div className={styles.container}>
      <PageHeader
        title="SSP Integration Overview"
        ActionComponent={() =>
          hasEditAccess ? (
            <div className={styles.action_container}>
              {currentTab === 'Bid Request Settings'.toLowerCase() ? (
                <Button
                  size="small"
                  variant="primary"
                  label="Save Bid Request"
                  onClick={() => {
                    if (formRef.current) {
                      formRef.current.submitForm();
                    }
                  }}
                />
              ) : (
                <Button
                  size="small"
                  variant="primary"
                  label="Configure SSP"
                  disabled={!selectedSSP}
                  onClick={() => {
                    router.push(`${ROUTES.YIELD.SSP_CONFIGURE}/${selectedSSP}`);
                  }}
                />
              )}
            </div>
          ) : null
        }
      />

      <div className={styles.info_wrapper}>
        <CarterTabs tabs={yieldTabs} noPadding variant="pill" activeTab={currentTab} onChange={handleTabChange} />
      </div>
    </div>
  );
};

SSPContainer.getLayout = (page: ReactNode) => {
  return (
    <InternalLayout
      head={{
        title: 'SSP',
      }}
    >
      {page}
    </InternalLayout>
  );
};
export default SSPContainer;
