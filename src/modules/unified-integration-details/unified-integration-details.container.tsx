import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { useRouter } from 'next/router';
import { Button, Drawer, PageHeader, Table, Typography, showSnackbar } from 'carter-dsl';
import { DspAccount, EnumChannelStatus, StatusType } from 'types';
import { NextPageWithLayout } from '@/types/common';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import ROUTES from '@/common/routes';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import useUser from '@/contexts/user-data/user-data.hook';
import logger from '@/common/logger';
import { PlusIcon } from '@/lib/icons';
import { handleNavigateBack } from '@/common/routing-helper';
import { showCarterDialog } from '@/redux/actions';
import styles from './unified-integration-details.module.scss';
import { getSeatsColumn } from './helper/seats-column.helper';
import SeatManagement from './components/seat-management/seat-management.component';

const UnifiedIntegrationDetails: NextPageWithLayout = () => {
  const dspService = useMemo(() => new DSPChannelsService(), []);
  const { permission } = useUser();

  const router = useRouter();
  const { channelCode } = router.query;

  const hasEditAccess = permission?.OFFSITE_CAMPAIGNS?.fullAccess ?? false;

  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [editSeatData, setEditSeatData] = useState<DspAccount | null>(null);

  const { data, isLoading: isLoadingDetails } = useSWR(
    channelCode
      ? {
          key: 'ad-account-details',
          channelCode: channelCode as string,
        }
      : null,
    payload =>
      dspService.getDSPChannels(
        {
          page: 1,
          pageSize: 1,
          filters: { channels: [payload.channelCode] },
          sort: '+name',
        },
        { silent: true },
      ),
  );

  const {
    data: seatsData,
    isLoading: isLoadingSeats,
    mutate,
  } = useSWR(
    channelCode
      ? {
          key: 'ad-account-seats',
          channelCode: channelCode as string,
        }
      : null,
    payload =>
      dspService.getAllCarterSeats(
        {
          filters: {
            channelCode: payload.channelCode,
          },
        },
        { silent: true },
      ),
  );

  const handleEdit = (row: DspAccount) => {
    setEditSeatData(row);
    setIsDrawerOpen(true);
  };

  const handleDisable = (row: DspAccount) => {
    const isActive = row.status === StatusType.Active;
    showCarterDialog({
      testId: 'enable-disable-seat-dialog',
      title: isActive ? 'Disable Seat?' : 'Enable Seat?',
      content: isActive
        ? 'This action will disable the seat and it cannot be used for campaigns.'
        : 'This action will enable the seat and make it available for campaigns.',
      variant: isActive ? 'error' : 'information',
      actions: [
        { id: 'cancel', children: 'Cancel', variant: 'secondary' },
        {
          id: isActive ? 'confirm-disable' : 'confirm-enable',
          children: isActive ? 'Yes, Disable' : 'Yes, Enable',
          variant: 'primary',
          color: isActive ? 'negative' : undefined,
          onClick: async () => {
            try {
              const newStatus = row?.status === StatusType.Active ? StatusType.Inactive : StatusType.Active;
              const response = await dspService.updateAccountStatus({
                id: Number(row.id),
                status: newStatus,
              });
              if (response?.data?.updateAdAccountStatus?.length && response?.data?.updateAdAccountStatus?.length > 0) {
                showSnackbar({
                  message: isActive ? 'Seat disabled successfully' : 'Seat enabled successfully',
                  type: 'success',
                });
                mutate();
              }
            } catch (error) {
              logger.error('Error updating seat status:', error);
              showSnackbar({ message: 'Failed to update seat status', type: 'error' });
            }
          },
        },
      ],
    });
  };

  const handleOpenAddDrawer = () => {
    setEditSeatData(null);
    setIsDrawerOpen(true);
  };

  const handleCloseDrawer = () => {
    setIsDrawerOpen(false);
    setEditSeatData(null);
  };

  const handleDrawerSuccess = () => {
    mutate();
  };

  const channelDetails = data?.content?.[0];
  const canManageSeats = hasEditAccess && channelDetails?.status === EnumChannelStatus.Active;
  const channelName = channelDetails?.name ?? '';

  const columns = getSeatsColumn({
    hasEditAccess: canManageSeats,
    handleEdit,
    handleDisable,
  });

  return (
    <div className={styles.container}>
      <PageHeader
        loading={isLoadingDetails}
        onBack={() => handleNavigateBack(router, ROUTES.OFFSITE_INTEGRATIONS)}
        title={channelName}
        description="Linked Accounts and Seats"
        breadcrumbs={[{ label: 'Integrations overview', href: ROUTES.OFFSITE_INTEGRATIONS }, { label: channelName }]}
        actions={
          canManageSeats ? (
            <Button variant="primary" size="small" startIcon={<PlusIcon />} onClick={handleOpenAddDrawer}>
              Add new seat
            </Button>
          ) : null
        }
      />
      <div className={styles.table_section}>
        <Table
          columns={columns}
          loading={isLoadingSeats}
          data={seatsData ?? []}
          fixedColumns={{ left: 1, right: 1 }}
          pagination={{
            pageSize: 10,
          }}
          tableTitle={({ totalCount }) => (
            <Typography variant="body-medium">{`Found: ${totalCount || seatsData?.length || '--'}`}</Typography>
          )}
        />
      </div>
      {canManageSeats && (
        <Drawer
          open={isDrawerOpen}
          drawerWidth="md"
          onOpenChange={open => {
            if (!open) handleCloseDrawer();
          }}
          header={{
            title: `${editSeatData?.seatId ? 'Edit' : 'Add'} ${channelName} Seat`,
            description: `Connect your ${channelName} Ad Account to publish campaigns directly from our platform.`,
            onClose: handleCloseDrawer,
          }}
        >
          <SeatManagement
            channelCode={channelDetails?.code ?? ''}
            channelName={channelName}
            onClose={handleCloseDrawer}
            onSuccess={handleDrawerSuccess}
            editData={editSeatData}
          />
        </Drawer>
      )}
    </div>
  );
};

UnifiedIntegrationDetails.getLayout = page => {
  return <InternalLayout head={{ title: 'Integration Details' }}>{page}</InternalLayout>;
};

export default UnifiedIntegrationDetails;
