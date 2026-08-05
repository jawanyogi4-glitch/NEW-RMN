import React, { useMemo } from 'react';
import { Button, CarterTabs, CarterTabType } from 'shyftlabs-dsl';
import { CircularProgress } from '@mui/material';
import { useRouter } from 'next/router';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { PlusIcon } from '@/lib/icons';
import { NextPageWithLayout } from '@/types/common';
import CampaignWarningProvider from '@/contexts/campaign-warning/campaign-warning.provider';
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
  const router = useRouter();
  const { hasFullAccess } = useSocialCampaignPermission();
  const { currentTab, handleTabChange } = useTabChangeHelper();

  const { seats, activeSeats, isLoading } = useSocialChannels();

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
    if (isLoading) {
      tabList.push({
        title: <CircularProgress size={14} />,
        tabKey: 'loading',
        component: () => null,
      });
    } else if (seats.length) {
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
  }, [seats, isLoading]);

  const selectedChannelCode = tabs.find(
    tab => typeof tab?.title === 'string' && tab.title.toLowerCase() === String(currentTab).toLowerCase(),
  )?.additionalData?.channelCode;

  const handleNewCampaignClick = () => {
    if (!activeSeats.length) {
      showAlert({
        title: 'No Active Unified Integrations Found. Please Activate a Channel to Create a Campaign',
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
        title="Unified Campaigns Overview"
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
        <SocialCampaignOverview channelCode={selectedChannelCode} />
        <CarterTabs
          tabs={tabs}
          noPadding
          variant="pill"
          onChange={tab => tab !== 'loading' && handleTabChange(tab)}
          activeTab={currentTab}
        />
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
