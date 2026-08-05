import { useMemo, useState } from 'react';
import Image from 'next/image';
import { mutate } from 'swr';
import { Button, carterColors, CarterDrawer, DataTable, StatusChip, Typography } from 'shyftlabs-dsl';
import { DspAccount, DspChannel, EnumChannelStatus, StatusType } from 'types';
import { AlertCircleIcon, Signal, SignalMedium } from 'lucide-react';
import logger from '@/common/logger';
import { PlusIcon, ArrowRight } from '@/lib/icons';
import { getCardSeatsColumn } from '@/modules/integrate-ad-account/helper/seats-column.helper';
import useUser from '@/contexts/user-data/user-data.hook';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import useAlert from '@/contexts/alert/alert.hook';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import SeatManagementDrawer from '@/modules/integrate-ad-account/container/seat-management-drawer.container';
import ComingSoonImg from '@/assets/images/coming-soon.svg';
import NoAccountLinkedImg from '@/assets/images/no-account-linked.svg';
import useDialog from '@/contexts/dialog/dialog.hook';
import styles from './integration-channel-card.module.scss';

interface IIntegrationChannelCard {
  channel: DspChannel;
  onCardClick: (channel: DspChannel) => void;
  seats: DspAccount[];
  isSeatsLoading?: boolean;
}

const IntegrationChannelCard: React.FC<IIntegrationChannelCard> = props => {
  const { channel, onCardClick, seats, isSeatsLoading } = props;
  const dspService = useMemo(() => new DSPChannelsService(), []);
  const isActive = channel.status === EnumChannelStatus.Active;
  const isInactive = channel.status === EnumChannelStatus.Inactive;
  const isPlanned = channel.status === EnumChannelStatus.Planned;
  const activeSeats = channel.totalActiveSeats || 0;
  const totalSeats = channel.totalSeats || 0;
  const { permission } = useUser();
  const { showAlert } = useAlert();
  const { showDialog } = useDialog();
  const hasEditAccess = permission?.OFFSITE_CAMPAIGNS?.fullAccess ?? false;
  const canManageSeats = isActive && hasEditAccess;
  const isReadyToConnect = isActive && seats.length === 0;
  const showSeatCounts = isActive && seats.length > 0;

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editSeatData, setEditSeatData] = useState<DspAccount | null>(null);

  const handleOpenDrawer = (seat: DspAccount | null = null) => {
    setEditSeatData(seat);
    setIsDrawerOpen(true);
  };

  const handleCloseDrawer = () => {
    setIsDrawerOpen(false);
    setEditSeatData(null);
  };

  const handleDrawerSuccess = () => {
    mutate({ key: 'seats' });
    handleCloseDrawer();
  };

  // will need this to enable or disable channel, may. be needed it later

  // const handleToggleStatus = () => {
  //   showDialog({
  //     title: isOverallChannelActive ? 'Pause Channel ?' : 'Resume Channel ?',
  //     variant: isOverallChannelActive ? 'warning' : 'active',
  //     ...(isOverallChannelActive && { icon: AlertTriangleIcon }),
  //     description: isOverallChannelActive
  //       ? `This action will pause ${channel.name} channel.
  //          Please make sure all campaigns are completed before pausing the channel.`
  //       : `This action will resume ${channel.name} channel. You can pause the channel anytime.`,
  //     confirmButtonProps: {
  //       label: `Yes, ${isOverallChannelActive ? 'Pause' : 'Resume'}`,
  //       onClick: () => onToggleStatus(channel.code, isOverallChannelActive ? StatusType.Inactive : StatusType.Active),
  //     },
  //     rejectButtonProps: {
  //       label: 'No',
  //     },
  //   });
  // };

  const handleEnableDisable = (row: DspAccount) => {
    const isActive = row.status === StatusType.Active;
    showDialog({
      testId: 'enable-disable-seat',
      title: isActive ? 'Disable Seat?' : 'Enable Seat?',
      titleProps: {
        icon: <AlertCircleIcon color={isActive ? carterColors['red-200'] : carterColors['blue-700']} />,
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
          const newStatus = isActive ? StatusType.Inactive : StatusType.Active;
          const response = await dspService.updateAccountStatus({
            id: Number(row.id),
            status: newStatus,
          });
          if (response?.data?.updateAdAccountStatus?.length && response?.data?.updateAdAccountStatus?.length > 0) {
            showAlert(isActive ? 'Seat disabled successfully' : 'Seat enabled successfully', AlertVariant.SUCCESS);
            mutate({ key: 'seats' });
          }
        } catch (error) {
          logger.error('Error updating seat status:', error);
          showAlert('Failed to update seat status', AlertVariant.ERROR);
        }
      },
      rejectHandler: () => {},
    });
  };

  const rowHeaderStyle = () => ({
    borderBottom: `1px solid ${carterColors['grey-300']}`,
    background: carterColors['grey-200'],
    fontWeight: 600,
  });

  const columns = getCardSeatsColumn({ hasEditAccess: canManageSeats, handleEnableDisable });

  const isHealthy = seats.some(seat => seat.status === StatusType.Active);

  return (
    <div className={styles.dsp_card_container}>
      <div className={styles.card_header_container}>
        <div className={styles.card_header_content}>
          <img src={channel.logoUrl || ''} width={48} height={48} alt={`${channel.name} logo`} />
          <div className={styles.header_content_wrapper}>
            <Typography variant="body-large-semibold" color={carterColors['text-900']}>
              {channel.name}
            </Typography>
            {showSeatCounts ? (
              <div className={styles.seats_container}>
                <div className={styles.seat_value_group}>
                  <Typography variant="caption-bold" color={carterColors['brand-500']}>
                    {activeSeats}
                  </Typography>
                  <Typography variant="caption-regular" color={carterColors['text-600']}>
                    Active seats
                  </Typography>
                </div>
                <span className={styles.separator} />
                <div className={styles.seat_value_group}>
                  <Typography variant="caption-bold" color={carterColors['text-800']}>
                    {totalSeats}
                  </Typography>
                  <Typography variant="caption-regular" color={carterColors['text-600']}>
                    Total seats
                  </Typography>
                </div>
              </div>
            ) : (
              <Typography variant="caption-regular" color={carterColors['text-600']}>
                {isPlanned ? 'Coming soon' : 'No Account Linked'}
              </Typography>
            )}
          </div>
        </div>
        {isReadyToConnect ? (
          hasEditAccess && (
            <Button
              label="Connect"
              size="small"
              variant="tertiary"
              icon={<ArrowRight />}
              iconPosition="right"
              className={styles.connect_button}
              onClick={() => handleOpenDrawer()}
            />
          )
        ) : isActive ? (
          <StatusChip label="Active" variant="active" className={styles.status_chip} />
        ) : isInactive ? (
          <StatusChip label="Inactive" variant="inactive" className={styles.status_chip} />
        ) : (
          <StatusChip label={channel.information ?? 'Coming soon'} variant="unknown" className={styles.status_chip} />
        )}
      </div>
      <div className={styles.card_sub_header_container}>
        {!isPlanned && seats.length > 0 ? (
          <>
            <Typography variant="caption-regular" color={carterColors['text-600']}>
              Linked AD Accounts
            </Typography>
            <div className={styles.sub_header_line} />
            {canManageSeats && (
              <Button
                label="Link Seat/Account"
                size="small"
                variant="text-only"
                icon={<PlusIcon />}
                iconPosition="left"
                onClick={() =>
                  handleOpenDrawer({ ...seats[0], seatId: '', seatDescription: '', isCarterAdAccount: false })
                }
              />
            )}
          </>
        ) : (
          <div className={styles.sub_header_line} />
        )}
      </div>
      <div className={styles.card_body_container}>
        {!isPlanned && seats.length > 0 ? (
          <div className={styles.card_body_table}>
            <DataTable
              tableLayout="fixed"
              stickyHeader
              maxHeight={200}
              loading={isSeatsLoading}
              columns={columns}
              data={seats}
              fixedColumns={{ left: 0, right: 0 }}
              hidePagination={true}
              hideFoundInfo={true}
              rowHeaderStyle={rowHeaderStyle}
              border={false}
              enableColumnHiding={false}
            />
          </div>
        ) : isPlanned ? (
          <div className={styles.card_body_illustration}>
            <Image src={ComingSoonImg} alt="Coming Soon" className={styles.illustration_image} />
          </div>
        ) : isReadyToConnect ? (
          <div className={styles.card_body_empty_state}>
            <div className={styles.card_body_illustration}>
              <Image src={NoAccountLinkedImg} alt="No Account Linked" className={styles.illustration_image} />
            </div>
            <Typography variant="caption-regular" color={carterColors['text-600']}>
              {`Connect an Account to bring ${channel.name} campaigns into Carter.`}
            </Typography>
          </div>
        ) : (
          <div className={styles.no_data_container}>
            <Typography variant="body-regular" color={carterColors['text-500']}>
              No linked accounts
            </Typography>
          </div>
        )}
      </div>
      {isActive && seats.length > 0 && (
        <div className={styles.card_footer_container}>
          <div className={styles.footer_status_container}>
            <Typography variant="body-regular" color={carterColors['text-600']}>
              Status
            </Typography>
            <div className={styles.footer_status_info}>
              <Typography variant="body-bold" color={isHealthy ? carterColors['green-500'] : carterColors['red-500']}>
                {isHealthy ? 'Healthy' : 'Down'}
              </Typography>
              {isHealthy ? (
                <Signal size={15} color={carterColors['green-500']} />
              ) : (
                <SignalMedium size={15} color={carterColors['red-500']} />
              )}
            </div>
          </div>
          <Button
            label="Manage All"
            size="small"
            variant="text-only"
            icon={<ArrowRight />}
            onClick={() => onCardClick(channel)}
          />
        </div>
      )}
      {canManageSeats && (
        <CarterDrawer
          anchor="right"
          onClose={handleCloseDrawer}
          open={isDrawerOpen}
          headerProps={{ title: `${editSeatData?.seatId ? 'Edit' : 'Add'} ${channel.name} Seat` }}
        >
          <SeatManagementDrawer
            channelCode={channel.code}
            channelName={channel.name}
            onClose={handleCloseDrawer}
            onSuccess={handleDrawerSuccess}
            editData={editSeatData}
          />
        </CarterDrawer>
      )}
    </div>
  );
};

export default IntegrationChannelCard;
