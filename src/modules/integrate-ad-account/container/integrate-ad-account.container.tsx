import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { useRouter } from 'next/router';
import { Typography, DataTable } from 'shyftlabs-dsl';
import Image from 'next/image';
import { DspAccount, StatusType } from 'types';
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
import { Drawer } from '@/lib/material-ui';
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
  const adAccountId = channelCode as string;

  // TODO: Replace with actual permission check
  const hasEditAccess = permission?.OFFSITE_CAMPAIGNS?.fullAccess ?? false;

  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [editSeatData, setEditSeatData] = useState<DspAccount | null>(null);

  const { data, isLoading: isLoadingAdAccountDetails } = useSWR(
    {
      key: 'ad-account-details',
      id: adAccountId,
    },
    payload => (payload.id ? dspService.getAdAccountById({ id: payload.id }) : undefined),
  );

  const {
    data: seatsData,
    isLoading: isLoadingSeats,
    mutate,
  } = useSWR(
    {
      key: 'ad-account-seats',
      adAccountId: adAccountId,
      channelCode: data?.channelCode,
    },
    payload =>
      payload.adAccountId && payload.channelCode
        ? dspService.getAllCarterSeats({
            filters: {
              channelCode: payload.channelCode,
            },
          })
        : undefined,
  );

  const handleEdit = (row: DspAccount) => {
    setEditSeatData(row);
    setIsDrawerOpen(true);
  };

  const handleDuplicate = (row: DspAccount) => {
    logger.info('Duplicate seat:', row);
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
          await dspService.updateAccountStatus({
            id: Number(row.id),
            status: newStatus,
          });
          showAlert(isActive ? 'Seat disabled successfully' : 'Seat enabled successfully', AlertVariant.SUCCESS);
          mutate();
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

  const columns = getSeatsColumn({
    hasEditAccess,
    handleEdit,
    handleDuplicate,
    handleDisable,
  });

  return (
    <>
      <PageHeader
        showBackButton
        isLoading={isLoadingAdAccountDetails}
        title={
          <div className={styles.page_title}>
            <Image src={data?.logoUrl ?? ''} alt="channel_logo" height={25} width={25} unoptimized />
            <Typography variant="body-large-semibold" trimLength={30}>
              {data?.channelName}
            </Typography>
          </div>
        }
        breadcrumbs={[
          { label: 'Integration Overview', url: ROUTES.OFFSITE_INTEGRATIONS },
          { label: data?.channelName ?? '' },
        ]}
        ActionComponent={() => {
          return <SocialIntegrationsActions channelCode={data?.channelCode ?? ''} onAddSeat={handleOpenAddDrawer} />;
        }}
      />
      <div className={styles.section_content}>
        <div className={styles.upper_heading}>
          <Typography variant="body-large-semibold">Linked Accounts and Seats</Typography>
        </div>
        {seatsData && (
          <DataTable columns={columns} loading={isLoadingSeats} data={seatsData ?? []} enableRowSelection={false} />
        )}
      </div>
      <Drawer
        anchor="right"
        onClose={handleCloseDrawer}
        open={isDrawerOpen}
        sx={{
          '& .MuiDrawer-paper': {
            borderRadius: 2,
            width: '928px',
            mx: 2,
            mt: 2,
            mb: 2,
            maxHeight: 'calc(100vh - 30px)',
            boxSizing: 'border-box',
          },
        }}
      >
        {isDrawerOpen && (
          <SeatManagementDrawer
            channelCode={data?.channelCode ?? ''}
            channelName={data?.channelName ?? ''}
            onClose={handleCloseDrawer}
            onSuccess={handleDrawerSuccess}
            editData={editSeatData}
          />
        )}
      </Drawer>
    </>
  );
};

IntegrateAdAccount.getLayout = page => {
  return <InternalLayout head={{ title: 'Integrate Ad Account' }}>{page}</InternalLayout>;
};

export default IntegrateAdAccount;
