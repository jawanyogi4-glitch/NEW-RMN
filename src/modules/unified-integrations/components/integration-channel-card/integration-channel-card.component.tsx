import { useMemo, useState } from 'react';
import Image from 'next/image';
import { mutate } from 'swr';
import { Button, Chip, Drawer, Table, Typography, carterColors, showSnackbar } from 'carter-dsl';
import { DspAccount, DspChannel, EnumChannelStatus, StatusType } from 'types';
import logger from '@/common/logger';
import { Skeleton } from '@/lib/material-ui';
import { PlusIcon, ArrowRight } from '@/lib/icons';
import { getCardSeatsColumn } from '@/modules/unified-integrations/helper/card-seats-column.helper';
import { formatTimeAgo } from '@/modules/unified-integrations/helper/channel-filter.helper';
import useUser from '@/contexts/user-data/user-data.hook';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import SeatManagement from '@/modules/unified-integration-details/components/seat-management/seat-management.component';
import ComingSoonImg from '@/assets/images/coming-soon.svg';
import NoAccountLinkedImg from '@/assets/images/no-account-linked.svg';
import { showCarterDialog } from '@/redux/actions';
import styles from './integration-channel-card.module.scss';

interface IIntegrationChannelCard {
  channel: DspChannel;
  onCardClick: (channel: DspChannel) => void;
  seats: DspAccount[];
  isSeatsLoading?: boolean;
  lastSyncedAt?: Date;
}

const IntegrationChannelCard: React.FC<IIntegrationChannelCard> = props => {
  const { channel, onCardClick, seats, isSeatsLoading, lastSyncedAt } = props;
  const dspService = useMemo(() => new DSPChannelsService(), []);
  const isActive = channel.status === EnumChannelStatus.Active;
  const isInactive = channel.status === EnumChannelStatus.Inactive;
  const isPlanned = channel.status === EnumChannelStatus.Planned;
  const activeSeats = channel.totalActiveSeats || 0;
  const totalSeats = channel.totalSeats || 0;
  const pausedSeats = seats.filter(seat => seat.status !== StatusType.Active).length;
  const { permission } = useUser();
  const hasEditAccess = permission?.OFFSITE_CAMPAIGNS?.fullAccess ?? false;
  const canManageSeats = isActive && hasEditAccess;
  const isReadyToConnect = isActive && !isSeatsLoading && seats.length === 0;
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

  const handleEnableDisable = (row: DspAccount) => {
    const seatActive = row.status === StatusType.Active;
    showCarterDialog({
      testId: 'enable-disable-seat',
      title: seatActive ? 'Disable Seat?' : 'Enable Seat?',
      content: seatActive
        ? 'This action will disable the seat and it cannot be used for campaigns.'
        : 'This action will enable the seat and make it available for campaigns.',
      variant: seatActive ? 'error' : 'information',
      actions: [
        { id: 'cancel', children: 'Cancel', variant: 'secondary' },
        {
          id: seatActive ? 'confirm-disable' : 'confirm-enable',
          children: seatActive ? 'Yes, Disable' : 'Yes, Enable',
          variant: 'primary',
          color: seatActive ? 'negative' : undefined,
          onClick: async () => {
            try {
              const newStatus = seatActive ? StatusType.Inactive : StatusType.Active;
              const response = await dspService.updateAccountStatus({
                id: Number(row.id),
                status: newStatus,
              });
              if (response?.data?.updateAdAccountStatus?.length && response?.data?.updateAdAccountStatus?.length > 0) {
                showSnackbar({
                  message: seatActive ? 'Seat disabled successfully' : 'Seat enabled successfully',
                  type: 'success',
                });
                mutate({ key: 'seats' });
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

  const columns = getCardSeatsColumn({
    hasEditAccess: canManageSeats,
    handleEdit: handleOpenDrawer,
    handleEnableDisable,
  });

  const renderStatusChip = () => {
    if (isSeatsLoading && isActive) {
      return <Skeleton variant="rounded" width={72} height={24} />;
    }
    if (isReadyToConnect) {
      if (hasEditAccess) {
        return (
          <Button size="small" variant="tertiary" endIcon={<ArrowRight />} onClick={() => handleOpenDrawer()}>
            Connect
          </Button>
        );
      }
      return <Chip label="Not Connected" intent="inactive" size="small" />;
    }
    if (isActive && seats.length > 0 && pausedSeats > 0) {
      return <Chip label={`Active · ${pausedSeats} Pause`} intent="warning" size="small" />;
    }
    if (isActive) {
      return <Chip label="Active" intent="positive" size="small" />;
    }
    if (isInactive) {
      return <Chip label="Inactive" intent="inactive" size="small" />;
    }
    return <Chip label={channel.information ?? 'Coming soon'} intent="information" size="small" />;
  };

  const renderCardBody = () => {
    if (isSeatsLoading && !isPlanned) {
      return (
        <div className={styles.card_body_loading}>
          <Skeleton variant="rounded" width="100%" height={20} />
          <Skeleton variant="rounded" width="100%" height={20} />
          <Skeleton variant="rounded" width="70%" height={20} />
        </div>
      );
    }

    if (!isPlanned && seats.length > 0) {
      return (
        <div className={styles.card_body_table}>
          <Table columns={columns} data={seats} hidePagination embedded />
        </div>
      );
    }

    if (isPlanned) {
      return (
        <div className={styles.card_body_illustration}>
          <Image src={ComingSoonImg} alt="Coming Soon" className={styles.illustration_image} />
        </div>
      );
    }

    if (isReadyToConnect) {
      return (
        <div className={styles.card_body_empty_state}>
          <div className={styles.card_body_illustration}>
            <Image src={NoAccountLinkedImg} alt="No Account Linked" className={styles.illustration_image} />
          </div>
          <Typography variant="label-default" color={carterColors['text-secondary']}>
            {`Connect an Account to bring ${channel.name} campaigns into Carter.`}
          </Typography>
        </div>
      );
    }

    return (
      <div className={styles.no_data_container}>
        <Typography variant="body-default" color={carterColors['text-tertiary']}>
          No linked accounts
        </Typography>
      </div>
    );
  };

  const renderSeatSummary = () => {
    if (showSeatCounts) {
      return (
        <div className={styles.seats_container}>
          <div className={styles.seat_value_group}>
            <Typography variant="label-xlarge" color={carterColors['brand-500']}>
              {activeSeats}
            </Typography>
            <Typography variant="label-default" color={carterColors['text-secondary']}>
              Active seats
            </Typography>
          </div>
          <span className={styles.separator} />
          <div className={styles.seat_value_group}>
            <Typography variant="label-xlarge" color={carterColors['neutral-800']}>
              {totalSeats}
            </Typography>
            <Typography variant="label-default" color={carterColors['text-secondary']}>
              Total seats
            </Typography>
          </div>
        </div>
      );
    }

    if (isSeatsLoading && !isPlanned) {
      return <Skeleton variant="rounded" width={120} height={16} />;
    }

    return (
      <Typography variant="label-default" color={carterColors['text-secondary']}>
        {isPlanned ? 'Coming soon' : 'No Account Linked'}
      </Typography>
    );
  };

  return (
    <div className={styles.dsp_card_container}>
      <div className={styles.card_header_container}>
        <div className={styles.card_header_content}>
          <img src={channel.logoUrl || ''} width={48} height={48} alt={`${channel.name} logo`} />
          <div className={styles.header_content_wrapper}>
            <Typography variant="body-strong" color={carterColors['text-primary']}>
              {channel.name}
            </Typography>
            {renderSeatSummary()}
          </div>
        </div>
        {renderStatusChip()}
      </div>
      <div className={styles.card_sub_header_container}>
        {!isPlanned && seats.length > 0 ? (
          <>
            <Typography variant="label-default" color={carterColors['text-secondary']}>
              Linked AD Accounts
            </Typography>
            <div className={styles.sub_header_line} />
            {canManageSeats && (
              <Button size="small" variant="tertiary" startIcon={<PlusIcon />} onClick={() => handleOpenDrawer()}>
                Add Account
              </Button>
            )}
          </>
        ) : (
          <div className={styles.sub_header_line} />
        )}
      </div>
      <div className={styles.card_body_container}>{renderCardBody()}</div>
      {isActive && seats.length > 0 && (
        <div className={styles.card_footer_container}>
          <div className={styles.footer_meta_container}>
            <div className={styles.footer_meta_group}>
              <Typography variant="body-default" color={carterColors['text-secondary']}>
                Seats
              </Typography>
              <Typography variant="body-strong" color={carterColors['brand-400']}>
                {seats.length}
              </Typography>
            </div>
            <span className={styles.separator} />
            <div className={styles.footer_meta_group}>
              <Typography variant="body-default" color={carterColors['text-secondary']}>
                Synced
              </Typography>
              <Typography variant="body-strong" color={carterColors['neutral-700']}>
                {lastSyncedAt ? formatTimeAgo(lastSyncedAt) : '--'}
              </Typography>
            </div>
          </div>
          <Button size="small" variant="tertiary" endIcon={<ArrowRight />} onClick={() => onCardClick(channel)}>
            Manage All
          </Button>
        </div>
      )}
      {canManageSeats && (
        <Drawer
          open={isDrawerOpen}
          drawerWidth="md"
          onOpenChange={open => {
            if (!open) handleCloseDrawer();
          }}
          header={{
            title: `${editSeatData?.seatId ? 'Edit' : 'Add'} ${channel.name} Seat`,
            description: `Connect your ${channel.name} Ad Account to publish campaigns directly from our platform.`,
            onClose: handleCloseDrawer,
          }}
        >
          <SeatManagement
            channelCode={channel.code}
            channelName={channel.name}
            onClose={handleCloseDrawer}
            onSuccess={handleDrawerSuccess}
            editData={editSeatData}
          />
        </Drawer>
      )}
    </div>
  );
};

export default IntegrationChannelCard;
