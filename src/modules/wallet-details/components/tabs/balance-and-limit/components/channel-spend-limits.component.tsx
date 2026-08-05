import { Callout, ProgressBar, Typography, carterColors } from 'carter-dsl';
import { WalletChannelSpendLimit } from 'types';
import { formatMoney, getSpendPercentage } from '../helpers/balance-and-limit.helper';
import styles from '../balance-and-limit.module.scss';

type ChannelSpendLimitsProps = {
  channels: Array<WalletChannelSpendLimit>;
  infoText?: string;
};

const ChannelSpendLimits = ({ channels, infoText }: ChannelSpendLimitsProps) => (
  <div className={`${styles.card} ${styles.channels_card}`}>
    <Typography variant="heading-medium" color={carterColors['brand-800']}>
      Per-Channel Spend Limits
    </Typography>
    <div className={styles.channels_list}>
      {channels.map(channel => (
        <div key={channel.channelCode ?? channel.channelName} className={styles.channel_row}>
          <div className={styles.channel_header}>
            <div className={styles.channel_header_content}>
              <Typography variant="body-strong" color={carterColors['neutral-700']}>
                {channel.channelName}
              </Typography>
              <img src={channel.logoUrl ?? ''} alt={channel.channelName ?? ''} className={styles.channel_logo} />
            </div>
            <Typography variant="body-strong" color={carterColors['neutral-700']}>
              {formatMoney(channel.spend)}/ {formatMoney(channel.totalAllowed)}
            </Typography>
          </div>
          <ProgressBar
            progress={getSpendPercentage(channel.spend, channel.totalAllowed)}
            color={carterColors['neutral-500']}
          />
        </div>
      ))}
    </div>
    {infoText && <Callout title="Spend limits & channel caps" description={infoText} />}
  </div>
);

export default ChannelSpendLimits;
