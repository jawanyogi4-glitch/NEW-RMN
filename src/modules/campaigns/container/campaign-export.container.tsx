import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { Typography, carterColors, Button } from 'shyftlabs-dsl';
import { AdItem, Campaign, Creative, ReportType } from 'types';
import { ChevronLeftIcon, FileTextIcon } from '@/lib/icons';
import useAlert from '@/contexts/alert/alert.hook';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import CampaignSelectionTableComponent from '@/modules/campaigns/component/campaign-selection-table.component';
import AdItemsCreativesSelectionComponent from '@/modules/campaigns/component/ad-items-creatives-selection.component';
import ROUTES from '@/common/routes';
import CampaignService from '@/services/campaign/campaign.service';
import StorageService, { STORAGE_KEYS } from '@/services/storage/storage.service';
import { showDialog } from '@/redux/actions';
import DateTimeParser from '@/lib/date-time-parser';
import { DATE_FORMAT } from '@/common/constants';
import styles from '../styles/campaign-export.module.scss';
import CampaignExportOptionsComponent from '../component/campaign-export-options.component';

export enum ExportOption {
  COMPLETE_CAMPAIGNS = 'complete_campaigns',
  AD_ITEMS_AND_CREATIVES = 'ad_items_and_creatives',
}

export interface ExportState {
  exportAdItems: boolean;
  exportCreatives: boolean;
  selectedCampaigns: Campaign[];
  selectedAdItems: AdItem[];
  selectedCreatives: Creative[];
  filterCreativesByAdItems: boolean;
}

const CampaignExportContainer: React.FC = () => {
  const initialState = {
    exportAdItems: true,
    exportCreatives: false,
    selectedCampaigns: [],
    selectedAdItems: [],
    selectedCreatives: [],
    filterCreativesByAdItems: false,
  };
  const router = useRouter();
  const { showAlert } = useAlert();
  const campaignService = useMemo(() => new CampaignService(), []);
  const storageService = useMemo(() => new StorageService(), []);
  const [exportOption, setExportOption] = useState<ExportOption>(ExportOption.COMPLETE_CAMPAIGNS);
  const [exportState, setExportState] = useState<ExportState>(initialState);

  const handleExport = async () => {
    try {
      const params = {
        name: 'myExportReport',
        reportPeriodStart: DateTimeParser().subtract(1, 'day').format(DATE_FORMAT.DEFAULT_DATE_TIME),
        reportPeriodEnd: DateTimeParser().format(DATE_FORMAT.DEFAULT_DATE_TIME),
        type: ReportType.ExportCampaigns,
        ...(exportState?.selectedCampaigns.length > 0 && {
          coverageCampaignIds: exportState?.selectedCampaigns.map(data => data.id ?? ''),
        }),
        ...(exportState?.selectedAdItems.length > 0 && {
          coverageAdItemIds: exportState?.selectedAdItems.map(data => data.id ?? ''),
        }),
        ...(exportState?.selectedCreatives.length > 0 && {
          coverageCreativeIds: exportState?.selectedCreatives.map(data => data.id ?? ''),
        }),
      };
      let response = await campaignService.createExportCampaignsReport({ report: params });
      if (response) {
        const jobId = response?.createExportCampaignsReport?.backgroundJob?.id;
        if (jobId) {
          storageService.setStorage('EXPORT_BULK_JOB_ID' as keyof typeof STORAGE_KEYS, jobId);
        }
      }

      router.push(ROUTES.CAMPAIGN.BASE);
    } catch (error) {
      console.error('Export failed:', error);
      showAlert('Export failed. Please try again.', AlertVariant.ERROR);
    }
  };

  const handleExportButton = () => {
    showDialog({
      title: 'Do you wish to export selected records?',
      variant: 'active',
      icon: () => <FileTextIcon />,
      description: `Records will be exported in .xlsx format.`,
      confirmButtonProps: {
        label: 'Export Campaigns',
        onClick: handleExport,
      },
      rejectButtonProps: {
        label: 'Cancel',
        color: 'inherit',
      },
    });
  };

  const handleDiscard = () => {
    setExportState(initialState);
    router.push(ROUTES.CAMPAIGN.BASE);
  };

  const handleExportStateChange = (newState: Partial<ExportState>) => {
    setExportState(prevState => ({ ...prevState, ...newState }));
  };

  const getExportButtonText = () => {
    if (exportOption === 'complete_campaigns') {
      return `Export ${exportState?.selectedCampaigns.length} records .xlsx`;
    } else {
      const totalSelected = exportState.selectedAdItems.length + exportState.selectedCreatives.length;
      return `Export ${totalSelected} records .xlsx`;
    }
  };

  const isExportDisabled = () => {
    if (exportOption === 'complete_campaigns') {
      return exportState?.selectedCampaigns.length === 0;
    } else {
      const hasAdItems = exportState.exportAdItems && exportState.selectedAdItems.length > 0;
      const hasCreatives = exportState.exportCreatives && exportState.selectedCreatives.length > 0;
      return !hasAdItems && !hasCreatives;
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <Button
          variant="text-only"
          onClick={router.back}
          icon={<ChevronLeftIcon />}
          label="Back to Campaigns"
          iconPosition="left"
        />
        <div className={styles.header_center}>
          <Typography variant="body-large-semibold" color={carterColors['text-900']}>
            Export Campaigns
          </Typography>
        </div>
        <div className={styles.header_right}>
          <Button label="Discard" variant="text-only" size="small" onClick={handleDiscard} />
          <Button
            size="small"
            label={getExportButtonText()}
            variant="secondary"
            disabled={isExportDisabled()}
            onClick={handleExportButton}
          />
        </div>
      </div>

      <div className={styles.content}>
        <CampaignExportOptionsComponent
          selectedOption={exportOption}
          onOptionChange={e => {
            setExportOption(e);
            setExportState(initialState);
          }}
        />

        {exportOption === ExportOption.COMPLETE_CAMPAIGNS ? (
          <CampaignSelectionTableComponent exportState={exportState} onExportStateChange={handleExportStateChange} />
        ) : (
          <AdItemsCreativesSelectionComponent exportState={exportState} onExportStateChange={handleExportStateChange} />
        )}
      </div>
    </div>
  );
};

export default CampaignExportContainer;
