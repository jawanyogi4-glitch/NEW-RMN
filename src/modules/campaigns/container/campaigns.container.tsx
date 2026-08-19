import React, { useMemo, useState } from "react";
import { Button, PageHeader, defineTabs, Tabs } from "carter-dsl";
import { useRouter } from "next/router";
import { Popover } from "@mui/material";
import useSWR from "swr";
import { BackgroundJob, BackgroundJobStatusType } from "types";
import InternalLayout from "@/layouts/internal-layout/internal-layout";
import { PlusIcon, CheckCircle2Icon } from "@/lib/icons";
import { NextPageWithLayout } from "@/types/common";
import CampaignWarningProvider from "@/contexts/campaign-warning/campaign-warning.provider";
import NetworkPerformance from "@/modules/dashboard/components/widgets/network-performance.component";
import useAccount from "@/contexts/account/account-data.hook";
import DateService from "@/services/date-service/date.service";
import ROUTES from "@/common/routes";
import useCampaignPermission from "@/contexts/campaign-permission/campaign-permission.hook";
import useTabChangeHelper from "@/common/hooks/tab-change.hook";
import StorageService, {
  STORAGE_KEYS,
} from "@/services/storage/storage.service";
import BulkCampaignService from "@/services/bulk/bulk-campaign/bulk-campaign.service";
import useFeatureFlag from "@/common/hooks/feature-flag.hook";
import LoadingDots from "@/components/loading-dots/loading-dots.component";
import { showAlert } from "@/redux/actions";
import styles from "../styles/campaign.module.scss";
import CampaignList from "../component/campaign-list.component";
import AdItemList from "../component/ad-items-list.component";
import ArchiveCampaignList from "../component/archive-campaign-list.component";
import BulkRequestListComponent from "../component/bulk-request-list.component";
import {
  isBackgroundJobInProgress,
  isTerminalBackgroundJobStatus,
  uploadStatusMsg,
} from "../helpers/bulk-campaign-import.helper";
import BulkCampaignImportContainer from "./bulk-campaign-import.container";

const Campaign: NextPageWithLayout = () => {
  const { timeZone } = useAccount();
  const router = useRouter();
  const { hasFullAccess } = useCampaignPermission();
  const { currentTab, handleTabChange } = useTabChangeHelper({
    defaultTab: "Campaigns",
  });
  const dateService = useMemo(() => new DateService(), []);
  const last30Days = useMemo(
    () => dateService.getDateRange("last_30_days", timeZone),
    [timeZone],
  );
  const [optionAnchorEl, setOptionAnchorEl] = useState<null | HTMLElement>(
    null,
  );
  const [jobData, setJobData] = useState<BackgroundJob>();
  const [exportJobData, setExportJobData] = useState<BackgroundJob>();
  const storageService = new StorageService();
  const bulkCampaignService = useMemo(() => new BulkCampaignService(), []);
  const jobId = storageService.getStorage("JOB_ID");
  const exportCampaignJobId = storageService.getStorage("EXPORT_BULK_JOB_ID");
  const { enableBulkUploadCampaign } = useFeatureFlag();

  const tabs = useMemo(() => {
    return defineTabs([
      {
        label: "Campaigns",
        value: "Campaigns",
        content: CampaignList,
      },
      {
        label: "Ad Items",
        value: "Ad Items",
        content: AdItemList,
      },
      {
        label: "Archived Campaigns",
        value: "Archived Campaigns",
        content: ArchiveCampaignList,
      },
      {
        label: "Bulk Request",
        value: "Bulk Request",
        content: BulkRequestListComponent,
        visible: enableBulkUploadCampaign,
      },
    ]);
  }, [enableBulkUploadCampaign]);

  useSWR(
    { key: "background-job", jobId },
    (payload) => {
      return payload.jobId
        ? bulkCampaignService.backgroundJobById(
            { jobId: payload.jobId?.toString() ?? "" },
            { silent: true },
          )
        : undefined;
    },
    {
      onSuccess: (response) => {
        if (response) {
          const job = response?.backgroundJobById as BackgroundJob;
          setJobData(job);
          const status = job?.status;

          if (isTerminalBackgroundJobStatus(status) && jobId) {
            const notificationKey = STORAGE_KEYS.JOB_ID_NOTIFIED + jobId;
            const hasNotified = storageService.getStorage(notificationKey);

            if (!hasNotified) {
              uploadStatusMsg(status);
              storageService.setStorage(notificationKey, "true");
            }
          }
        }
      },
      refreshInterval: (latestData) => {
        return isTerminalBackgroundJobStatus(
          latestData?.backgroundJobById?.status,
        )
          ? 0
          : 5000;
      },
    },
  );

  useSWR(
    exportCampaignJobId && !isTerminalBackgroundJobStatus(exportJobData?.status)
      ? {
          key: "export-bulk-background-job",
          exportCampaignJobId,
          setExportJobData,
        }
      : null,
    (payload) =>
      bulkCampaignService.backgroundJobById(
        { jobId: payload.exportCampaignJobId?.toString() ?? "" },
        { silent: true },
      ),
    {
      onSuccess: (response) => {
        if (response) {
          const job = response?.backgroundJobById as BackgroundJob;
          setExportJobData(job);
          const status = job?.status;

          if (isTerminalBackgroundJobStatus(status) && exportCampaignJobId) {
            const notificationKey =
              STORAGE_KEYS.EXPORT_BULK_JOB_ID_NOTIFIED + exportCampaignJobId;
            const hasNotified = storageService.getStorage(notificationKey);

            if (!hasNotified) {
              if (status === BackgroundJobStatusType.Completed) {
                showAlert({
                  title: "Bulk Campaign Exported Successfully !",
                  variant: "success",
                });
              } else if (
                status === BackgroundJobStatusType.Failed ||
                status === BackgroundJobStatusType.Error
              ) {
                showAlert({
                  title: "Bulk Campaign Export Failed.",
                  variant: "danger",
                });
              } else if (status === BackgroundJobStatusType.Cancelled) {
                showAlert({
                  title: "Bulk Campaign Export Cancelled.",
                  variant: "danger",
                });
              }
              storageService.setStorage(notificationKey, "true");
            }
          }
        }
      },
      refreshInterval: (latestData) => {
        return isTerminalBackgroundJobStatus(
          latestData?.backgroundJobById?.status,
        )
          ? 0
          : 2000;
      },
    },
  );

  const clearExportJobData = () => {
    if (exportCampaignJobId) {
      storageService.removeStorage(
        STORAGE_KEYS.EXPORT_BULK_JOB_ID_NOTIFIED + exportCampaignJobId,
      );
    }
    storageService.removeStorage("EXPORT_BULK_JOB_ID");
    setExportJobData(undefined);
  };

  return (
    <div className={styles.container}>
      <PageHeader
        title="Campaigns Overview"
        description="Create and manage the cohorts you target across campaigns."
        sticky
        actions={
          hasFullAccess ? (
            <div className={styles.action_buttons}>
              {enableBulkUploadCampaign && (
                <Button
                  variant="secondary"
                  size="small"
                  startIcon={<PlusIcon />}
                  endIcon={
                    isBackgroundJobInProgress(jobData?.status) ? (
                      <LoadingDots text="" className={styles.animate_fade} />
                    ) : (
                      (jobId || exportCampaignJobId) && (
                        <CheckCircle2Icon size={16} />
                      )
                    )
                  }
                  onClick={(e) => setOptionAnchorEl(e.currentTarget)}
                  data-testid="bulk-campaign-button"
                >
                  Bulk Campaign
                </Button>
              )}
              <Button
                variant="primary"
                size="small"
                startIcon={<PlusIcon />}
                onClick={() => router.push(ROUTES.CAMPAIGN.ADD)}
                data-testid="campaign-create-button"
              >
                Create Campaign
              </Button>
            </div>
          ) : null
        }
      />
      <div className={styles.body_container}>
        <NetworkPerformance
          title="Campaign Performance (Last 30 Days)"
          isCampaignPerformance
          dates={last30Days}
        />
        <Tabs
          tabs={tabs}
          defaultTab="Campaigns"
          activeTab={currentTab}
          onTabChange={handleTabChange}
        />
      </div>
      <Popover
        anchorEl={optionAnchorEl}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "right",
        }}
        transformOrigin={{
          vertical: "top",
          horizontal: "right",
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
  );
};

Campaign.getLayout = (page) => {
  return (
    <InternalLayout head={{ title: "Campaign" }}>
      <CampaignWarningProvider>{page}</CampaignWarningProvider>
    </InternalLayout>
  );
};

export default Campaign;
