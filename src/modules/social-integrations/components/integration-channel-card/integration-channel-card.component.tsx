import { Button, carterColors, CarterSwitch, Typography } from 'shyftlabs-dsl';
import { DspChannel, EnumChannelStatus, StatusType } from 'types';
import { showDialog } from '@/redux/actions';
import { PencilIcon, Link2 as Link2Icon, AlertTriangleIcon } from '@/lib/icons';
import styles from './integration-channel-card.module.scss';

interface IIntegrationChannelCard {
  channel: DspChannel;
  onCardClick: (channel: DspChannel) => void;
  onToggleStatus: (channelCode: string, status: StatusType) => void;
  onConnect: (channelCode: string) => void;
}

const IntegrationChannelCard: React.FC<IIntegrationChannelCard> = props => {
  const { channel, onCardClick, onToggleStatus, onConnect } = props;
  const hasLinkedAccount = channel.status === EnumChannelStatus.Active;
  const activeSeats = channel.totalActiveSeats || 0;
  const totalSeats = channel.totalSeats || 0;
  const isOverallChannelActive = channel.status === EnumChannelStatus.Active && activeSeats > 0;

  const handleToggleStatus = () => {
    showDialog({
      title: isOverallChannelActive ? 'Pause Channel ?' : 'Resume Channel ?',
      variant: isOverallChannelActive ? 'warning' : 'active',
      ...(isOverallChannelActive && { icon: AlertTriangleIcon }),
      description: isOverallChannelActive
        ? `This action will pause ${channel.name} channel. 
           Please make sure all campaigns are completed before pausing the channel.`
        : `This action will resume ${channel.name} channel. You can pause the channel anytime.`,
      confirmButtonProps: {
        label: `Yes, ${isOverallChannelActive ? 'Pause' : 'Resume'}`,
        onClick: () => onToggleStatus(channel.code, isOverallChannelActive ? StatusType.Inactive : StatusType.Active),
      },
      rejectButtonProps: {
        label: 'No',
      },
    });
  };

  return (
    <div className={styles.container}>
      <div className={styles.main_content}>
        <img src={channel.logoUrl || ''} alt={`${channel.name} logo`} className={styles.logo} />
        <div className={styles.text_container}>
          <Typography variant="body-large-semibold" color={carterColors['text-900']}>
            {channel.name}
          </Typography>
          {hasLinkedAccount ? (
            <div className={styles.seats_container}>
              <div className={styles.seat_value_group}>
                <Typography variant="body-semibold" color={carterColors['brand-500']}>
                  {activeSeats}
                </Typography>
                <Typography variant="body-regular" color={carterColors['text-600']}>
                  Active seats
                </Typography>
              </div>
              <span className={styles.separator} />
              <div className={styles.seat_value_group}>
                <Typography variant="body-semibold" color={carterColors['text-800']}>
                  {totalSeats}
                </Typography>
                <Typography variant="body-regular" color={carterColors['text-600']}>
                  Total seats
                </Typography>
              </div>
            </div>
          ) : (
            <Typography variant="body-regular" color={carterColors['text-900']}>
              {channel.information}
            </Typography>
          )}
        </div>
      </div>

      {hasLinkedAccount ? (
        <div className={styles.actions_container}>
          <CarterSwitch
            checked={isOverallChannelActive}
            id={`channel-status-${channel.id}`}
            onChange={handleToggleStatus}
          />
          <Button variant="tertiary" onClick={() => onCardClick(channel)} size="small" icon={<PencilIcon />} />
        </div>
      ) : (
        channel.status === EnumChannelStatus.Inactive && (
          <Button
            variant="tertiary"
            size="small"
            icon={<Link2Icon size={16} />}
            iconPosition="left"
            label="Connect"
            onClick={() => {
              onConnect(channel.code);
            }}
            className={styles.connect_button}
          />
        )
      )}
    </div>
  );
};

export default IntegrationChannelCard;
