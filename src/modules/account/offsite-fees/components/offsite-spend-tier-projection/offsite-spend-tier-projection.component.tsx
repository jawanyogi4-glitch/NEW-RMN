import { useMemo } from 'react';
import { OffsiteSpendTierProjectionDto } from 'types';
import { Chip, ProgressBar, Typography } from 'carter-dsl';
import { Skeleton } from '@/lib/material-ui';
import { numericHelper } from '@/common/helpers';
import { formatPlatformFeeTierIndex, OffsiteSeatType } from '../../helper/offsite-fees.helper';
import styles from './offsite-spend-tier-projection.module.scss';

interface OffsiteSpendTierProjectionProps {
  projectedData?: OffsiteSpendTierProjectionDto;
  loading?: boolean;
}

const OffsiteSpendTierProjection: React.FC<OffsiteSpendTierProjectionProps> = ({ projectedData, loading = true }) => {
  const projectedTierContent = useMemo(() => {
    const content: Array<ProjectionCardProps> = [];
    if (!projectedData) {
      return content;
    }
    content.push(
      {
        title: 'Current Tier · Locked this month',
        content: [
          {
            label: `${formatPlatformFeeTierIndex(projectedData.currentTier.ownSeat?.tierIndex)} · ${
              projectedData.currentTier.ownSeat?.feePct
            }%`,
            value: OffsiteSeatType.BYOS,
          },
          {
            label: `${formatPlatformFeeTierIndex(projectedData.currentTier.carterSeat?.tierIndex)} · ${
              projectedData.currentTier.carterSeat?.feePct
            }%`,
            value: OffsiteSeatType.CarterSeat,
          },
        ],
      },
      {
        title: 'Spend this month',
        content: [
          {
            label: `${numericHelper(projectedData.monthSpend.ownSeat, { trimTo: 2, shorten: true, append: '$' })}`,
            value: OffsiteSeatType.BYOS,
          },
          {
            label: `${numericHelper(projectedData.monthSpend.carterSeat, { trimTo: 2, shorten: true, append: '$' })}`,
            value: OffsiteSeatType.CarterSeat,
          },
        ],
      },
      {
        title: 'Projected Tier · Next month',
        content: [
          {
            label: `${formatPlatformFeeTierIndex(projectedData.projectedTier.ownSeat?.tierIndex)} · ${
              projectedData.projectedTier.ownSeat?.feePct
            }%`,
            value: OffsiteSeatType.BYOS,
          },
          {
            label: `${formatPlatformFeeTierIndex(projectedData.projectedTier.carterSeat?.tierIndex)} · ${
              projectedData.projectedTier.carterSeat?.feePct
            }%`,
            value: OffsiteSeatType.CarterSeat,
          },
        ],
      },
    );

    return content;
  }, [projectedData]);

  const channelWiseSpendContent = useMemo(() => {
    const content: Array<ChannelWiseSpendProjectionProps> = [];
    if (!projectedData) {
      return content;
    }
    projectedData.channelWiseSpend.forEach(item => {
      content.push(
        {
          channel: { name: item.channelName, type: OffsiteSeatType.BYOS, icon: item.dspLogoUrl as string },
          spend: item.ownSeat?.spend || 0,
          total: item.ownSeat?.totalBudget || 0,
        },
        {
          channel: { name: item.channelName, type: OffsiteSeatType.CarterSeat, icon: item.dspLogoUrl as string },
          spend: item.carterSeat?.spend || 0,
          total: item.carterSeat?.totalBudget || 0,
        },
      );
    });
    return content.filter(item => item.total > 0);
  }, [projectedData]);

  if (loading) {
    return (
      <div className={styles.container}>
        <Skeleton variant="rounded" width={220} height={24} animation="wave" />
        <div className={styles.projection_cards_container}>
          {['current-tier', 'spend', 'projected-tier'].map(key => (
            <div key={key} className={styles.projection_card}>
              <Skeleton variant="rounded" width="70%" height={16} animation="wave" />
              <Skeleton variant="rounded" width="50%" height={18} animation="wave" />
              <Skeleton variant="rounded" width="55%" height={18} animation="wave" />
            </div>
          ))}
        </div>
        <Skeleton variant="rounded" width={240} height={24} animation="wave" />
        <div className={styles.channel_wise_spend_projections_container}>
          {['channel-1', 'channel-2', 'channel-3'].map(key => (
            <div key={key} className={styles.channel_wise_spend_projection}>
              <div className={styles.channel_wise_spend_projection_header}>
                <Skeleton variant="rounded" width={160} height={18} animation="wave" />
                <Skeleton variant="rounded" width={100} height={18} animation="wave" />
              </div>
              <Skeleton variant="rounded" width="100%" height={6} animation="wave" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <Typography variant="heading-medium" className={styles.title}>
        Spend & Tier Projection
      </Typography>
      <div className={styles.projection_cards_container}>
        {projectedTierContent.map(content => (
          <ProjectionCard key={content.title} title={content.title} content={content.content} />
        ))}
      </div>
      {channelWiseSpendContent.length > 0 && (
        <>
          <Typography variant="heading-medium" className={styles.title}>
            Channels running this month
          </Typography>
          <div className={styles.channel_wise_spend_projections_container}>
            {channelWiseSpendContent.map(content => (
              <ChannelWiseSpendProjection
                key={`${content.channel.name}-${content.channel.type}`}
                channel={content.channel}
                spend={content.spend}
                total={content.total}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
};

interface ProjectionCardProps {
  title: string;
  content?: Array<{ label: string; value: OffsiteSeatType }>;
}

const ProjectionCard: React.FC<ProjectionCardProps> = ({ title, content = [] }) => {
  return (
    <div className={styles.projection_card}>
      <Typography variant="label-default" className={styles.projection_card_title}>
        {title}
      </Typography>
      <div className={styles.projection_card_content_list}>
        {content.map(item => (
          <div key={item.label} className={styles.projection_card_content}>
            <Typography variant="body-strong" className={styles.projection_card_content_label}>
              {item.label}
            </Typography>
            <Typography variant="label-default" className={styles.projection_card_content_value}>
              {item.value}
            </Typography>
          </div>
        ))}
      </div>
    </div>
  );
};

interface ChannelWiseSpendProjectionProps {
  channel: {
    name: string;
    icon?: string;
    type: OffsiteSeatType;
  };
  spend: number;
  total: number;
}

const ChannelWiseSpendProjection: React.FC<ChannelWiseSpendProjectionProps> = ({ channel, spend, total }) => {
  return (
    <div className={styles.channel_wise_spend_projection}>
      <div className={styles.channel_wise_spend_projection_header}>
        <div className={styles.channel_wise_spend_projection_header_left}>
          <Typography variant="body-strong" className={styles.channel_wise_spend_projection_header_left_name}>
            {channel.name}
          </Typography>
          {channel.icon && (
            <img
              src={channel.icon}
              alt={channel.name}
              className={styles.channel_wise_spend_projection_header_left_icon}
            />
          )}
          <Chip label={channel.type} />
        </div>
        <div className={styles.channel_wise_spend_projection_header_right}>
          <Typography variant="body-strong" className={styles.channel_wise_spend_projection_header_right_value}>
            {numericHelper(spend, { trimTo: 5, shorten: true, append: '$', defaultValue: '$0' })}/{' '}
            {numericHelper(total, { trimTo: 5, shorten: true, append: '$', defaultValue: '$0' })}
          </Typography>
        </div>
      </div>

      <ProgressBar progress={total ? Math.min((spend / total) * 100, 100) : 0} />
    </div>
  );
};

export default OffsiteSpendTierProjection;
