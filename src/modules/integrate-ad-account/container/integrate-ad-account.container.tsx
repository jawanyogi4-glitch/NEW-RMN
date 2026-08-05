import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { useRouter } from 'next/router';
import { Typography, DataTable, CarterDrawer } from 'shyftlabs-dsl';
import Image from 'next/image';
import { DspAccount, EnumChannelStatus, StatusType } from 'types';
import { NextPageWithLayout } from '@/types/common';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import PageHeader from '@/components/page-header/page-header.component';
import ROUTES from '@/common/routes';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import useUser from '@/contexts/user-data/user-data.hook';
import useAlert from '@/contexts/alert/alert.hook';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import useDialog from '@/contexts/dialog/dialog.hook';
import logger from '@/common/logger';
import { AlertCircleIcon } from '@/lib/icons';
import { colors } from '@/lib/material-ui/theme';
import styles from '../styles/integrate-ad-account.module.scss';
import SocialIntegrationsActions from '../component/social-integration-action.component';
import { getSeatsColumn } from '../helper/seats-column.helper';
import SeatManagementDrawer from './seat-management-drawer.container';

const IntegrateAdAccount: NextPageWithLayout = () => {
  const dspService = useMemo(() => new DSPChannelsService(), []);
  const { permission } = useUser();
  const { showAlert } = useAlert();
  const { showDialog } = useDialog();

  const router = useRouter();
  const { channelCode } = router.query;

  // TODO: Replace with actual permission check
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
      dspService.getDSPChannels({
        page: 1,
        pageSize: 1,
        filters: { channels: [payload.channelCode] },
        sort: '+name',
      }),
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
      dspService.getAllCarterSeats({
        filters: {
          channelCode: payload.channelCode,
        },
      }),
  );

  const handleEdit = (row: DspAccount) => {
    setEditSeatData(row);
    setIsDrawerOpen(true);
  };

  const handleDisable = (row: DspAccount) => {
    const isActive = row.status === StatusType.Active;
    showDialog({
      testId: 'enable-disable-seat-dialog',
      title: isActive ? 'Disable Seat?' : 'Enable Seat?',
      titleProps: {
        icon: <AlertCircleIcon color={isActive ? colors.red400 : colors.blue700} />,
      },
      message: isActive
        ? 'This action will disable the seat and it cannot be used for campaigns.'
        : 'This action will enable the seat and make it available for campaigns.',
      confirmBtnProps: {
        text: isActive ? 'Yes, Disable' : 'Yes, Enable',
        color: isActive ? 'error' : 'info',
      },
      rejectBtnProps: {
        text: 'Cancel',
        color: 'inherit',
      },
      confirmHandler: async () => {
        try {
          const newStatus = row?.status === StatusType.Active ? StatusType.Inactive : StatusType.Active;
          const response = await dspService.updateAccountStatus({
            id: Number(row.id),
            status: newStatus,
          });
          if (response?.data?.updateAdAccountStatus?.length && response?.data?.updateAdAccountStatus?.length > 0) {
            showAlert(isActive ? 'Seat disabled successfully' : 'Seat enabled successfully', AlertVariant.SUCCESS);
            mutate();
          }
        } catch (error) {
          logger.error('Error updating seat status:', error);
          showAlert('Failed to update seat status', AlertVariant.ERROR);
        }
      },
      rejectHandler: () => {},
    });
  };

  const handleOpenAddDrawer = () => {
    let baseData = null;
    if (seatsData && seatsData.length > 0) {
      baseData = { ...seatsData[0], seatId: '', seatDescription: '', isCarterAdAccount: false };
    } else if (data) {
      baseData = {
        ...data,
        seatId: '',
        seatDescription: '',
        id: undefined,
        isCarterAdAccount: false,
      } as any;
    }
    setEditSeatData(baseData);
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

  const columns = getSeatsColumn({
    hasEditAccess: canManageSeats,
    handleEdit,
    handleDisable,
  });

  return (
    <>
      <PageHeader
        showBackButton
        isLoading={isLoadingDetails}
        title={
          <div className={styles.page_title}>
            <Image src={channelDetails?.logoUrl ?? ''} alt="channel_logo" height={25} width={25} unoptimized />
            <Typography variant="body-large-semibold" trimLength={30}>
              {channelDetails?.name}
            </Typography>
          </div>
        }
        breadcrumbs={[
          { label: 'Integration Overview', url: ROUTES.OFFSITE_INTEGRATIONS },
          { label: channelDetails?.name ?? '' },
        ]}
        ActionComponent={() =>
          canManageSeats ? (
            <SocialIntegrationsActions channelCode={channelDetails?.code ?? ''} onAddSeat={handleOpenAddDrawer} />
          ) : null
        }
      />
      <div className={styles.section_content}>
        <div className={styles.upper_heading}>
          <Typography variant="body-large-semibold">Linked Accounts and Seats</Typography>
        </div>
        <DataTable columns={columns} loading={isLoadingSeats} data={seatsData ?? []} />
      </div>
      {canManageSeats && (
        <CarterDrawer
          anchor="right"
          onClose={handleCloseDrawer}
          open={isDrawerOpen}
          headerProps={{ title: `${editSeatData?.seatId ? 'Edit' : 'Add'} ${channelDetails?.name} Seat` }}
        >
          <SeatManagementDrawer
            channelCode={channelDetails?.code ?? ''}
            channelName={channelDetails?.name ?? ''}
            onClose={handleCloseDrawer}
            onSuccess={handleDrawerSuccess}
            editData={editSeatData}
          />
        </CarterDrawer>
      )}
    </>
  );
};

IntegrateAdAccount.getLayout = page => {
  return <InternalLayout head={{ title: 'Integrate Ad Account' }}>{page}</InternalLayout>;
};

export default IntegrateAdAccount;
