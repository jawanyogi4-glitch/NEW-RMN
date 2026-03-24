import React, { useMemo, useState } from 'react';
import { Button, carterColors, CarterTabs, CarterTabType, Tooltip, Typography } from 'shyftlabs-dsl';
import { useRouter } from 'next/router';
import { Popover } from '@mui/material';
import useSWR from 'swr';
import { BackgroundJob, BackgroundJobStatusType } from 'types';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { InfoIcon, PlusIcon, CheckCircle2Icon } from '@/lib/icons';
import { NextPageWithLayout } from '@/types/common';
import CampaignWarningProvider from '@/contexts/campaign-warning/campaign-warning.provider';
import NetworkPerformance from '@/modules/dashboard/components/widgets/network-performance.component';
import useAccount from '@/contexts/account/account-data.hook';
import DateService from '@/services/date-service/date.service';
import ROUTES from '@/common/routes';
import useCampaignPermission from '@/contexts/campaign-permission/campaign-permission.hook';
import useTabChangeHelper from '@/common/hooks/tab-change.hook';
import StorageService, { STORAGE_KEYS } from '@/services/storage/storage.service';
import BulkCampaignService from '@/services/bulk/bulk-campaign/bulk-campaign.service';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import LoadingDots from '@/components/loading-dots/loading-dots.component';
import { showAlert } from '@/redux/actions';
import styles from '../styles/campaign.module.scss';
import CampaignList from '../component/campaign-list.component';
import AdItemList from '../component/ad-items-list.component';
import ArchiveCampaignList from '../component/archive-campaign-list.component';
import BulkRequestListComponent from '../component/bulk-request-list.component';
import { isBackgroundJobInProgress, uploadStatusMsg } from '../helpers/bulk-campaign-import.helper';
import BulkCampaignImportContainer from './bulk-campaign-import.container';

const Campaign: NextPageWithLayout = () => {
  const { timeZone } = useAccount();
  const router = useRouter();
  const { hasFullAccess } = useCampaignPermission();
  const { currentTab, handleTabChange } = useTabChangeHelper();
  const dateService = useMemo(() => new DateService(), []);
  const last30Days = dateService.getDateRange('last_30_days', timeZone);
  const [optionAnchorEl, setOptionAnchorEl] = useState<null | HTMLElement>(null);
  const [jobData, setJobData] = useState<BackgroundJob>();
  const [exportJobData, setExportJobData] = useState<BackgroundJob>();
  const storageService = new StorageService();
  const bulkCampaignService = useMemo(() => new BulkCampaignService(), []);
  const jobId = storageService.getStorage('JOB_ID');
  const exportCampaignJobId = storageService.getStorage('EXPORT_BULK_JOB_ID');
  const { enableBulkUploadCampaign } = useFeatureFlag();

  const tabs = useMemo(() => {
    const baseTabs: CarterTabType[] = [
      {
        title: 'Campaigns',
        component: CampaignList,
      },
      {
        title: 'Ad Items',
        component: AdItemList,
      },
      {
        title: 'Archived Campaigns',
        component: ArchiveCampaignList,
        iconProps: {
          verticalAlign: 'center',
          icon: (
            <Tooltip title="Completed and inactive campaigns are automatically moved to the archived section.">
              <InfoIcon size={16} />
            </Tooltip>
          ),
        },
      },
    ];
    if (enableBulkUploadCampaign) {
      baseTabs.push({
        title: 'Bulk Request',
        component: BulkRequestListComponent,
        iconProps: {
          verticalAlign: 'center',
          icon: jobId ? (
            <Tooltip title="Bulk Campaign upload is completed.">
              <CheckCircle2Icon size={16} />
            </Tooltip>
          ) : null,
        },
      });
    }
    return baseTabs;
  }, [enableBulkUploadCampaign, jobId]);

  useSWR(
    { key: 'background-job', jobId },
    payload => {
      return payload.jobId
        ? bulkCampaignService.backgroundJobById({ jobId: payload.jobId?.toString() ?? '' }, { silent: true })
        : undefined;
    },
    {
      onSuccess: response => {
        if (response) {
          const job = response?.backgroundJobById as BackgroundJob;
          setJobData(job);
          const status = job?.status;

          const isTerminalStatus = [
            BackgroundJobStatusType.Completed,
            BackgroundJobStatusType.Failed,
            BackgroundJobStatusType.Error,
            BackgroundJobStatusType.Cancelled,
          ].includes(status);

          if (isTerminalStatus && jobId) {
            const notificationKey = STORAGE_KEYS.JOB_ID_NOTIFIED + jobId;
            const hasNotified = storageService.getStorage(notificationKey);

            if (!hasNotified) {
              uploadStatusMsg(status);
              storageService.setStorage(notificationKey, 'true');
            }
          }
        }
      },
      refreshInterval: latestData => {
        const status = latestData?.backgroundJobById?.status;
        return status === BackgroundJobStatusType.Completed ? 0 : 5000;
      },
    },
  );

  useSWR(
    exportCampaignJobId && exportJobData?.status !== BackgroundJobStatusType.Completed
      ? { key: 'export-bulk-background-job', exportCampaignJobId, setExportJobData }
      : null,
    payload =>
      bulkCampaignService.backgroundJobById({ jobId: payload.exportCampaignJobId?.toString() ?? '' }, { silent: true }),
    {
      onSuccess: response => {
        if (response) {
          setExportJobData(response?.backgroundJobById as BackgroundJob);
          const status = response.backgroundJobById?.status;
          if (status === BackgroundJobStatusType.Completed) {
            return showAlert({ title: 'Bulk Campaign Exported Successfully !', variant: 'success' });
          } else if (status === BackgroundJobStatusType.Failed || status === BackgroundJobStatusType.Error) {
            return showAlert({ title: 'Bulk Campaign Export Failed.', variant: 'danger' });
          } else if (status === BackgroundJobStatusType.Cancelled) {
            return showAlert({ title: 'Bulk Campaign Export Cancelled.', variant: 'danger' });
          }
        }
      },
      refreshInterval: latestData => {
        const status = latestData?.backgroundJobById?.status;
        return status === BackgroundJobStatusType.Completed ? 0 : 2000;
      },
    },
  );

  const clearExportJobData = () => {
    storageService.removeStorage('EXPORT_BULK_JOB_ID');
    setExportJobData(undefined);
  };

  return (
    <>
      <div className={styles.container}>
        <div className={styles.header_container}>
          <Typography variant="body-large-semibold" color={carterColors['text-900']}>
            Campaigns Overview
          </Typography>
          {hasFullAccess && (
            <div className={styles.action_buttons}>
              {enableBulkUploadCampaign && (
                <Button
                  label="Bulk Campaign"
                  size="small"
                  icon={
                    isBackgroundJobInProgress(jobData?.status) ? (
                      <LoadingDots text="" className={styles.animate_fade} />
                    ) : (
                      (jobId || exportCampaignJobId) && <CheckCircle2Icon size={16} />
                    )
                  }
                  iconPosition="right"
                  variant="secondary"
                  onClick={e => setOptionAnchorEl(e.currentTarget)}
                  data-testid="bulk-campaign-button"
                />
              )}
              <Button
                onClick={() => router.push(ROUTES.CAMPAIGN.ADD)}
                size="small"
                icon={<PlusIcon />}
                iconPosition="left"
                label="Create Campaign"
                data-testid="campaign-create-button"
              />
            </div>
          )}
        </div>
        <div className={styles.body_container}>
          <NetworkPerformance title="Campaign Performance (Last 30 Days)" isCampaignPerformance dates={last30Days} />
          <CarterTabs tabs={tabs} noPadding variant="pill" onChange={handleTabChange} activeTab={currentTab} />
        </div>
        <Popover
          anchorEl={optionAnchorEl}
          anchorOrigin={{
            vertical: 'bottom',
            horizontal: 'right',
          }}
          transformOrigin={{
            vertical: 'top',
            horizontal: 'right',
          }}
          open={Boolean(optionAnchorEl)}
          onClose={() => setOptionAnchorEl(null)}
        >
          <BulkCampaignImportContainer
            jobId={jobId}
            jobData={jobData as BackgroundJob}
            exportJobData={exportJobData as BackgroundJob}
            clearExportJobData={clearExportJobData}
          />
        </Popover>
      </div>
    </>
  );
};

Campaign.getLayout = page => {
  return (
    <InternalLayout head={{ title: 'Campaign' }}>
      <CampaignWarningProvider>{page}</CampaignWarningProvider>
    </InternalLayout>
  );
};

export default Campaign;
