import { Button, CarterTabType, CarterTabs, Typography, carterColors } from 'shyftlabs-dsl';
import useSWR from 'swr';
import { useCallback, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { BackgroundJobStatusType, BulkRequest, BulkRequestCampaignUpdate, StatusType } from 'types';
import PageHeader from '@/components/page-header/page-header.component';
import ROUTES from '@/common/routes';
import { Dialog, Skeleton } from '@/lib/material-ui';
import { AlertTriangleIcon } from '@/lib/icons';
import useTabChangeHelper from '@/common/hooks/tab-change.hook';
import BulkCampaignService from '@/services/bulk/bulk-campaign/bulk-campaign.service';
import ChangeRequestService from '@/services/change-request/change-request.service';
import { showAlert } from '@/redux/actions';
import DuplicateDialogHeader from '@/modules/campaigns/submodule/common/duplicate-dialog-header/duplicate-dialog-header.component';
import styles from '../styles/bulk-request-details.module.scss';
import { getBulkRequestModeFromOperationType, ModuleTypes } from '../helpers/bulk-request.helper';
import BulkRequestBasicDetails from './bulk-request-overview/bulk-request-basic-details/bulk-request-basic-details.component';
import BulkReupload from './bulk-request-overview/bulk-reupload-card/bulk-reupload-card.component';
import BulkRequestErrorList from './bulk-request-errors/bulk-request-errors.component';
import BulkRequestCampaignUpdateList from './bulk-request-campaign-update-list/bulk-request-campaign-update-list.component';

type SelectionState = {
  count: number;
  getSelectedRows: () => BulkRequestCampaignUpdate[];
  reset: () => void;
};

const tabToModule = (tab: string | null): ModuleTypes | null => {
  if (!tab) return null;
  if (tab === '1' || tab === 'Campaigns') return ModuleTypes.CAMPAIGN;
  if (tab === '2' || tab === 'Ad Items') return ModuleTypes.ADITEM;
  if (tab === '3' || tab === 'Creatives') return ModuleTypes.CREATIVE;
  return null;
};

const mapRowToAdItemMapping = (
  module: ModuleTypes,
  row: BulkRequestCampaignUpdate,
  status: StatusType,
): { id: number; name: string; status: StatusType; creativeMapping: unknown[] } => {
  let id: number;
  let name: string;
  if (module === ModuleTypes.CAMPAIGN) {
    id = Number(row.campaignId ?? row.id) || 0;
    name = (row.campaignName ?? String(row.id)) as string;
  } else if (module === ModuleTypes.ADITEM) {
    id = Number(row.adItemId ?? row.id) || 0;
    name = (row.adItemName ?? String(row.id)) as string;
  } else {
    id = Number(row.creativeId ?? row.id) || 0;
    name = (row.creativeName ?? String(row.id)) as string;
  }
  return { id, name, status, creativeMapping: [] };
};

const BulkRequestDetails = () => {
  const { currentTab, handleTabChange } = useTabChangeHelper();
  const router = useRouter();
  const bulkRequestId = router.query?.id as string;
  const bulkCampaignService = useMemo(() => new BulkCampaignService(), []);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [saveDraftModalOpen, setSaveDraftModalOpen] = useState(false);
  const [selectionByModule, setSelectionByModule] = useState<Partial<Record<ModuleTypes, SelectionState>>>({});

  const activeModule = useMemo(() => tabToModule(currentTab), [currentTab]);
  const activeSelection = activeModule ? selectionByModule[activeModule] : undefined;
  const selectedCount = activeSelection?.count ?? 0;
  const tabLabel =
    activeModule === ModuleTypes.CAMPAIGN
      ? 'campaigns'
      : activeModule === ModuleTypes.ADITEM
      ? 'ad items'
      : activeModule === ModuleTypes.CREATIVE
      ? 'creatives'
      : 'campaigns';

  const onSelectionChange = useCallback(
    (module: ModuleTypes, count: number, getSelectedRows: () => BulkRequestCampaignUpdate[], reset: () => void) => {
      setSelectionByModule(prev => ({ ...prev, [module]: { count, getSelectedRows, reset } }));
    },
    [],
  );

  const { data, isLoading, mutate } = useSWR(
    bulkRequestId ? { key: 'bulkRequestDetails', bulkRequestId } : null,
    payload => bulkCampaignService.bulkRequestById({ id: payload.bulkRequestId }, { silent: true }),
  );

  const isCompleted = data?.bulkRequestById?.status === BackgroundJobStatusType.Completed;

  /** Create vs update: derived from API operationType (same as Import vs Update based on click/upload in campaigns). */
  const bulkRequestMode = useMemo(
    () => getBulkRequestModeFromOperationType(data?.bulkRequestById?.operationType),
    [data?.bulkRequestById?.operationType],
  );

  const tabs: CarterTabType[] = useMemo(
    () => [
      {
        title: 'Errors',
        component: BulkRequestErrorList,
        iconProps:
          Number(data?.bulkRequestById?.errorCount) > 0
            ? {
                icon: <AlertTriangleIcon color={carterColors['red-500']} size={16} />,
                verticalAlign: 'top',
                horizontalAlign: 'left',
              }
            : undefined,
        additionalData: { bulkRequestId, data: data?.bulkRequestById, bulkRequestMode },
      },
      {
        title: 'Campaigns',
        component: BulkRequestCampaignUpdateList,
        additionalData: {
          title: 'Campaigns',
          module: ModuleTypes.CAMPAIGN,
          searchBy: 'campaignName',
          bulkRequestId,
          isCompleted,
          fileName: data?.bulkRequestById?.fileName,
          onSelectionChange,
          bulkRequestMode,
        },
      },
      {
        title: 'Ad Items',
        component: BulkRequestCampaignUpdateList,
        additionalData: {
          title: 'Ad Items',
          module: ModuleTypes.ADITEM,
          searchBy: 'adItemName',
          bulkRequestId,
          isCompleted,
          fileName: data?.bulkRequestById?.fileName,
          onSelectionChange,
          bulkRequestMode,
        },
      },
      {
        title: 'Creatives',
        component: BulkRequestCampaignUpdateList,
        additionalData: {
          title: 'Creatives',
          module: ModuleTypes.CREATIVE,
          searchBy: 'creativeName',
          bulkRequestId,
          isCompleted,
          fileName: data?.bulkRequestById?.fileName,
          onSelectionChange,
          bulkRequestMode,
        },
      },
    ],
    [bulkRequestId, isCompleted, data?.bulkRequestById?.fileName, bulkRequestMode, onSelectionChange],
  );

  const handleSubmitConfirm = async () => {
    if (!bulkRequestId || !data?.bulkRequestById?.fileName) return;
    setSubmitModalOpen(false);
    const changeRequestService = new ChangeRequestService();
    const isSelected = selectedCount > 0 && activeModule && activeSelection;
    const adItemMapping = isSelected
      ? activeSelection!.getSelectedRows().map(row => mapRowToAdItemMapping(activeModule!, row, StatusType.Pending))
      : [
          {
            id: Number(bulkRequestId) || 0,
            name: data.bulkRequestById.fileName,
            status: StatusType.Pending,
            creativeMapping: [] as unknown[],
          },
        ];
    const response = await changeRequestService.createChangeRequest({
      changeRequest: {
        campaignId: bulkRequestId,
        campaignName: data.bulkRequestById.fileName,
        campaignStatus: StatusType.Pending,
        adItemMapping,
      },
    });
    if (response?.createChangeRequest?.id) {
      if (isSelected) activeSelection?.reset();
      showAlert({ title: 'Submitted for approval', variant: 'success' });
      mutate();
    } else {
      showAlert({ title: 'Failed to submit for approval', variant: 'danger' });
    }
  };

  const handleSaveDraftConfirm = async () => {
    if (!bulkRequestId || !data?.bulkRequestById?.fileName) return;
    setSaveDraftModalOpen(false);
    const changeRequestService = new ChangeRequestService();
    const isSelected = selectedCount > 0 && activeModule && activeSelection;
    const adItemMapping = isSelected
      ? activeSelection!.getSelectedRows().map(row => mapRowToAdItemMapping(activeModule!, row, StatusType.Draft))
      : [
          {
            id: Number(bulkRequestId) || 0,
            name: data.bulkRequestById.fileName,
            status: StatusType.Draft,
            creativeMapping: [] as unknown[],
          },
        ];
    const response = await changeRequestService.createChangeRequest({
      changeRequest: {
        campaignId: bulkRequestId,
        campaignName: data.bulkRequestById.fileName,
        campaignStatus: StatusType.Draft,
        adItemMapping,
      },
    });
    if (response?.createChangeRequest?.id) {
      if (isSelected) activeSelection?.reset();
      showAlert({ title: 'Saved as draft', variant: 'success' });
      mutate();
    } else {
      showAlert({ title: 'Failed to save as draft', variant: 'danger' });
    }
  };

  return (
    <div className={styles.container}>
      <PageHeader
        showBackButton
        isLoading={isLoading}
        title={
          <div className={styles.page_title}>
            <Typography variant="body-large-semibold" trimLength={30}>
              {data?.bulkRequestById?.fileName}
            </Typography>
          </div>
        }
        breadcrumbs={[
          { label: 'Campaign Overview', url: `${ROUTES.CAMPAIGN.BASE}?tab=bulk+request` },
          { label: data?.bulkRequestById?.fileName ?? '' },
        ]}
        // ActionComponent={
        //   isCompleted
        //     ? () => (
        //         <div className={styles.header_actions_container}>
        //           <Button
        //             label={selectedCount > 0 ? `Save ${selectedCount} Selected as Draft` : 'Save As Draft'}
        //             variant="tertiary"
        //             size="small"
        //             onClick={() => setSaveDraftModalOpen(true)}
        //           />
        //           <Button
        //             label={
        //               selectedCount > 0 ? `Submit ${selectedCount} Selected for Approval` : 'Submit All for Approval'
        //             }
        //             variant="primary"
        //             size="small"
        //             onClick={() => setSubmitModalOpen(true)}
        //           />
        //         </div>
        //       )
        //     : undefined
        // }
      />
      <div className={styles.body_container}>
        {isLoading ? (
          <div className={styles.overview_container}>
            <Skeleton width="75%" height={170} variant="rectangular" />
            <Skeleton width="25%" height={170} variant="rectangular" />
          </div>
        ) : (
          <div className={styles.overview_container}>
            <BulkRequestBasicDetails detailsData={data?.bulkRequestById as BulkRequest} />
            {[BackgroundJobStatusType.Error, BackgroundJobStatusType.Failed].includes(
              data?.bulkRequestById?.status as BackgroundJobStatusType,
            ) && <BulkReupload operationType={bulkRequestMode} />}
          </div>
        )}
        {!isLoading && (
          <CarterTabs activeTab={currentTab} onChange={handleTabChange} variant="pill" noPadding tabs={tabs} />
        )}
      </div>
      <div className={styles.dialog_container}>
        <Dialog
          open={submitModalOpen}
          onClose={() => setSubmitModalOpen(false)}
          maxWidth="md"
          // fullWidth
          aria-labelledby="submit-dialog-title"
          aria-describedby="submit-dialog-description"
        >
          <div className={styles.container_wrap}>
            <DuplicateDialogHeader
              // icon={<Check color={carterColors['brand-700']} size={24} />}
              title={
                selectedCount > 0 ? `Submit selected ${tabLabel} for approval?` : 'Submit all campaigns for approval?'
              }
              subtitle={
                selectedCount > 0
                  ? `This action will send the selected ${tabLabel} for approval.`
                  : 'This action will send your uploaded CSV file in campaigns marked as Pending'
              }
              // onClose={() => setSubmitModalOpen(false)}
              ActionComponent={
                <>
                  <Button label="Cancel" size="small" variant="text-only" onClick={() => setSubmitModalOpen(false)} />
                  <Button label="Submit for Approval" size="small" onClick={handleSubmitConfirm} />
                </>
              }
            />
          </div>
        </Dialog>

        <Dialog open={saveDraftModalOpen} onClose={() => setSaveDraftModalOpen(false)} maxWidth="md">
          <div className={styles.container_wrap}>
            <DuplicateDialogHeader
              // icon={<Save color={carterColors['green-700']} size={24} />}
              iconContainerClassName={styles.icon_container_draft}
              title={
                selectedCount > 0
                  ? `Do you want to save selected ${tabLabel} as draft?`
                  : 'Do you want to save campaigns as draft?'
              }
              subtitle={
                selectedCount > 0
                  ? `This action will save the selected ${tabLabel} as draft.`
                  : 'This action will save your uploaded CSV file in campaigns marked as &quot;Draft.&quot;'
              }
              // onClose={() => setSaveDraftModalOpen(false)}
              ActionComponent={
                <>
                  <Button
                    label="Cancel"
                    size="small"
                    variant="text-only"
                    onClick={() => setSaveDraftModalOpen(false)}
                  />
                  <Button label="Save as Draft" size="small" onClick={handleSaveDraftConfirm} />
                </>
              }
            />
          </div>
        </Dialog>
      </div>
    </div>
  );
};

export default BulkRequestDetails;
