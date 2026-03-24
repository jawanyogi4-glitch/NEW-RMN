import React, { useState } from 'react';
import { Typography, carterColors } from 'shyftlabs-dsl';
import { BackgroundJob } from 'types';
import { useRouter } from 'next/router';
import { ChevronDownIcon, ChevronUpIcon, DownloadIcon, HardDriveUploadIcon } from '@/lib/icons';
import ROUTES from '@/common/routes';
import StorageService from '@/services/storage/storage.service';
import styles from '../styles/bulk-campaign-import.module.scss';
import BulkCampaignImportDrawerComponent from '../component/bulk-campaign-import-drawer.component';
import useBulkCampaignImportHelper, { isJobCompleted } from '../helpers/bulk-campaign-import.helper';
import BackgroundJobProgressCardHelper from '../component/background-job-progress-card.component';

type ExpandedSection = 'import' | 'update' | null;

const BulkCampaignImportContainer = ({
  jobId,
  jobData,
  exportJobData,
  clearExportJobData,
}: {
  jobId: string;
  jobData: BackgroundJob;
  exportJobData: BackgroundJob;
  clearExportJobData: () => void;
}) => {
  const storageService = new StorageService();
  const exportCampaignJobId = storageService.getStorage('EXPORT_BULK_JOB_ID');
  const [expandedSection, setExpandedSection] = useState<ExpandedSection>(null);
  const [enableFileImportSection, setEnableFileImportSection] = useState<boolean>(true);
  const { downloadTemplate, downloadUpdateTemplate } = useBulkCampaignImportHelper();
  const router = useRouter();

  const handleExportCampaigns = () => {
    router.push(ROUTES.CAMPAIGN.EXPORT);
  };

  const toggleImport = () => {
    setExpandedSection(s => (s === 'import' ? null : 'import'));
    if (isJobCompleted(jobData?.status ?? '')) setEnableFileImportSection(true);
  };

  const toggleUpdate = () => {
    setExpandedSection(s => (s === 'update' ? null : 'update'));
    if (isJobCompleted(jobData?.status ?? '')) setEnableFileImportSection(true);
  };

  return (
    <div>
      <ul className={styles.list_container}>
        {/* Import Ads in Bulk – sibling item, expand upload under it */}
        <li className={styles.import_item}>
          <div
            className={`${styles.import_item_header} ${
              expandedSection === 'import' ? styles.import_item_header_expanded : ''
            }`}
            onClick={toggleImport}
            role="button"
            aria-expanded={expandedSection === 'import'}
          >
            <HardDriveUploadIcon className={`${styles.upload_icon} ${styles.import_icon_green}`} size={35} />
            <div className={styles.heading_text_wrapper}>
              <Typography variant="body-semibold" color={carterColors['text-900']}>
                Import Ads in Bulk
              </Typography>
              <Typography variant="caption-regular" color={carterColors['text-700']}>
                Upload an excel file to create campaigns in bulk.
              </Typography>
            </div>
            {expandedSection === 'import' ? (
              <ChevronUpIcon className={styles.chevron} size={20} />
            ) : (
              <ChevronDownIcon className={styles.chevron} size={20} />
            )}
          </div>
          {expandedSection === 'import' && (
            <div className={styles.expanded_content}>
              <BulkCampaignImportDrawerComponent
                mode="import"
                status={jobData?.status}
                enableFileImportSection={enableFileImportSection}
                setEnableFileImportSection={setEnableFileImportSection}
              />
            </div>
          )}
        </li>

        {/* Update Ads in Bulk – sibling item, expand upload under it */}
        <li className={styles.import_item}>
          <div
            className={`${styles.import_item_header} ${
              expandedSection === 'update' ? styles.import_item_header_expanded : ''
            }`}
            onClick={toggleUpdate}
            role="button"
            aria-expanded={expandedSection === 'update'}
          >
            <HardDriveUploadIcon className={`${styles.upload_icon} ${styles.import_icon_orange}`} size={35} />
            <div className={styles.heading_text_wrapper}>
              <Typography variant="body-semibold" color={carterColors['text-900']}>
                Update Ads in Bulk
              </Typography>
              <Typography variant="caption-regular" color={carterColors['text-700']}>
                Upload your Excel file to quickly apply updates across your campaigns.
              </Typography>
            </div>
            {expandedSection === 'update' ? (
              <ChevronUpIcon className={styles.chevron} size={20} />
            ) : (
              <ChevronDownIcon className={styles.chevron} size={20} />
            )}
          </div>
          {expandedSection === 'update' && (
            <div className={styles.expanded_content}>
              <BulkCampaignImportDrawerComponent
                mode="update"
                status={jobData?.status}
                enableFileImportSection={enableFileImportSection}
                setEnableFileImportSection={setEnableFileImportSection}
              />
            </div>
          )}
        </li>

        {jobId && <BackgroundJobProgressCardHelper jobData={jobData} />}
        {!exportCampaignJobId ? (
          <li className={styles.export} onClick={handleExportCampaigns}>
            <DownloadIcon className={styles.export_icon} size={35} />
            <div className={styles.heading_text_wrapper}>
              <Typography variant="body-semibold" color={carterColors['text-900']}>
                Export Active Campaigns
              </Typography>
            </div>
          </li>
        ) : (
          <BackgroundJobProgressCardHelper
            process="export"
            jobData={exportJobData}
            clearExportJobData={clearExportJobData}
          />
        )}
        <li className={styles.download} onClick={() => downloadTemplate()}>
          <DownloadIcon className={styles.download_icon} size={35} />
          <Typography variant="body-semibold" color={carterColors['text-900']}>
            Download Template
          </Typography>
        </li>
        <li className={styles.download} onClick={() => downloadUpdateTemplate()}>
          <DownloadIcon className={styles.download_icon} size={35} />
          <Typography variant="body-semibold" color={carterColors['text-900']}>
            Download Update Template
          </Typography>
        </li>
      </ul>
    </div>
  );
};

export default BulkCampaignImportContainer;
