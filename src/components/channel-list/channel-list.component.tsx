import { Badge, Tooltip } from 'carter-dsl';
import styles from './channel-list.module.scss';

export type ChannelListItem = {
  /** Optional display name shown on icon hover and in the overflow popover. */
  name?: string | null;
  /** Required channel logo URL. */
  icon: string;
};

export type ChannelListProps = {
  channels: ChannelListItem[];
  /** Max icons to show before collapsing into +N. Defaults to 3. */
  maxVisible?: number;
  size?: 'small' | 'medium' | 'large';
  emptyLabel?: string;
  className?: string;
};

const SIZE_CLASS: Record<NonNullable<ChannelListProps['size']>, string> = {
  small: styles.size_small,
  medium: styles.size_medium,
  large: styles.size_large,
};

const ChannelIcon = ({ channel, sizeClass }: { channel: ChannelListItem; sizeClass: string }) => {
  const image = (
    <img src={channel.icon} alt={channel.name ?? 'Channel'} className={`${styles.icon} ${sizeClass}`} />
  );

  if (!channel.name?.trim()) {
    return image;
  }

  return (
    <Tooltip title={channel.name}>
      <span className={styles.icon_trigger}>{image}</span>
    </Tooltip>
  );
};

const ChannelList = ({
  channels,
  maxVisible = 3,
  size = 'large',
  emptyLabel = '--',
  className,
}: ChannelListProps) => {
  const validChannels = channels.filter(channel => Boolean(channel.icon));

  if (!validChannels.length) {
    return <span className={styles.empty}>{emptyLabel}</span>;
  }

  const visible = validChannels.slice(0, maxVisible);
  const remaining = validChannels.slice(maxVisible);
  const sizeClass = SIZE_CLASS[size];

  return (
    <div className={[styles.container, className].filter(Boolean).join(' ')}>
      {visible.map((channel, index) => (
        <ChannelIcon key={`${channel.icon}-${channel.name ?? index}`} channel={channel} sizeClass={sizeClass} />
      ))}
      {remaining.length > 0 && (
        <Tooltip
          variant="neutral"
          placement="bottom"
          className={styles.overflow_popover}
          description={
            <span className={styles.overflow_list}>
              {remaining.map((channel, index) => (
                <span key={`${channel.icon}-${channel.name ?? index}`} className={styles.overflow_item}>
                  <img src={channel.icon} alt="" className={`${styles.icon} ${styles.size_small}`} />
                  {channel.name?.trim() || 'Channel'}
                </span>
              ))}
            </span>
          }
        >
          <span className={styles.overflow_trigger} aria-label={`${remaining.length} more channels`}>
            <Badge status="neutral" emphasis="subtle" size="small" showLeadingIcon={false}>
              {`+ ${remaining.length}`}
            </Badge>
          </span>
        </Tooltip>
      )}
    </div>
  );
};

export default ChannelList;
