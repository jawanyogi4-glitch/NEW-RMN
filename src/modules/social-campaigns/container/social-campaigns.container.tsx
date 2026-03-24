import React, { useMemo, useState } from 'react';
import { Button, CarterTabs, CarterTabType } from 'shyftlabs-dsl';
import { useRouter } from 'next/router';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { PlusIcon } from '@/lib/icons';
import { NextPageWithLayout } from '@/types/common';
import CampaignWarningProvider from '@/contexts/campaign-warning/campaign-warning.provider';
import useAccount from '@/contexts/account/account-data.hook';
import DateService from '@/services/date-service/date.service';
import PageHeader from '@/components/page-header/page-header.component';
import ROUTES from '@/common/routes';
import useTabChangeHelper from '@/common/hooks/tab-change.hook';
import useSocialCampaignPermission from '@/contexts/social-campaign-permission/social-campaign-permission.hook';
import SocialChannelProvider from '@/contexts/social-channels/social-channels.provider';
import { showAlert } from '@/redux/actions';
import useSocialChannels from '@/contexts/social-channels/social-channels.hook';
import styles from '../styles/social-campaigns.module.scss';
import SocialCampaignList from '../components/social-campaign-list.component';
import SocialCampaignOverview from '../components/social-campaign-performance.component';
import ArchivedSocialCampaigns from '../components/archived-social-campaigns.component';

const Campaign: NextPageWithLayout = () => {
  const { timeZone } = useAccount();
  const router = useRouter();
  const { hasFullAccess } = useSocialCampaignPermission();
  const { currentTab } = useTabChangeHelper();

  const handleCustomTabChange = (tab: string) => {
    router.push({
      pathname: router.asPath.split('?')[0],
      query: { ...router.query, tab, pageNo: 1 },
    });
  };
  const dateService = useMemo(() => new DateService(), []);
  const defaultLast7Days = dateService.getDateRange('last_7_days', timeZone);
  const [performanceDates, setPerformanceDates] = useState(defaultLast7Days);

  const { seats, activeSeats } = useSocialChannels();

  const tabs: CarterTabType[] = useMemo(() => {
    const tabList: CarterTabType[] = [
      {
        title: 'Unified Campaigns',
        component: SocialCampaignList,
        additionalData: {
          seats,
        },
      },
    ];
    if (seats.length) {
      seats.forEach(item =>
        tabList.push({
          title: item.channelName ?? '',
          component: SocialCampaignList,
          additionalData: {
            channelCode: item.channelCode,
          },
          iconProps: {
            icon: (
              <span
                className={styles.channel_logo_wrapper}
                title={item.hasActiveCampaigns ? 'Active campaigns' : 'No active campaigns'}
              >
                <img src={item.logoUrl as string} width={16} height={16} alt={item.channelCode as string} />
                <span className={`${styles.status_dot} ${item.hasActiveCampaigns ? styles.active : styles.inactive}`} />
              </span>
            ),
            horizontalAlign: 'left',
          },
        }),
      );
    }
    tabList.push({
      title: 'Archived Campaigns',
      component: ArchivedSocialCampaigns,
      additionalData: {
        seats,
      },
    });
    return tabList;
  }, [seats]);

  const selectedChannelCode = tabs.find(
    tab => typeof tab?.title === 'string' && tab.title.toLowerCase() === String(currentTab).toLowerCase(),
  )?.additionalData?.channelCode;

  const handleNewCampaignClick = () => {
    if (!activeSeats.length) {
      showAlert({
        title: 'No Active Social Integrations Found. Please Activate a Channel to Create a Campaign',
        variant: 'warning',
        autoCloseDuration: 5000,
      });
      return;
    }
    router.push({ pathname: ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_CREATE, query: { step: 0 } });
  };

  return (
    <div className={styles.container}>
      <PageHeader
        title="Off-Site Campaigns Overview"
        ActionComponent={() =>
          hasFullAccess ? (
            <Button
              onClick={handleNewCampaignClick}
              size="small"
              icon={<PlusIcon />}
              iconPosition="left"
              label="New Campaign"
            />
          ) : null
        }
      />
      <div className={styles.body_container}>
        <SocialCampaignOverview
          title="Overall Performance"
          dates={performanceDates}
          channelCode={selectedChannelCode}
          onDateChange={setPerformanceDates}
        />
        <CarterTabs tabs={tabs} noPadding variant="pill" onChange={handleCustomTabChange} activeTab={currentTab} />
      </div>
    </div>
  );
};

Campaign.getLayout = page => {
  return (
    <InternalLayout head={{ title: 'Campaign' }}>
      <CampaignWarningProvider>
        <SocialChannelProvider>{page}</SocialChannelProvider>
      </CampaignWarningProvider>
    </InternalLayout>
  );
};

export default Campaign;
