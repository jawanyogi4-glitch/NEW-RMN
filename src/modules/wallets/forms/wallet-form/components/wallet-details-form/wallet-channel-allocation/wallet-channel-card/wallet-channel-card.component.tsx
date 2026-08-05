import { TextField, Toggle, Typography } from 'carter-dsl';
import styles from './wallet-channel-card.module.scss';

type WalletChannelCardProps = {
  channelName: string;
  logoUrl?: string | null;
  enabled: boolean;
  budget: string;
  currency: string;
  walletTotal: number;
  onToggle: (enabled: boolean) => void;
  onBudgetChange: (budget: string) => void;
};

const getAllocationPercentage = (budget: number, walletTotal: number) => {
  if (!walletTotal || !budget) {
    return 0;
  }
  return Math.round((budget / walletTotal) * 100);
};

const WalletChannelCard = ({
  channelName,
  logoUrl,
  enabled,
  budget,
  currency,
  walletTotal,
  onToggle,
  onBudgetChange,
}: WalletChannelCardProps) => {
  const renderAllocationHint = () => {
    if (!enabled) {
      return (
        <Typography variant="body-default" className={styles.hint_disabled}>
          Enable Channel to allocate funds
        </Typography>
      );
    }

    const budgetAmount = Number(budget) || 0;
    if (budgetAmount <= 0) {
      return (
        <Typography variant="body-medium" className={styles.hint_unlimited}>
          No upper limit set for this channel
        </Typography>
      );
    }

    const percentage = getAllocationPercentage(budgetAmount, walletTotal);
    const isOverAllocated = percentage > 100;

    return (
      <Typography variant="body-default" className={styles.hint_allocated}>
        <Typography variant="body-strong" as="span" className={isOverAllocated ? styles.hint_over_allocated : undefined}>
          {percentage}%
        </Typography>{' '}
        allocated
      </Typography>
    );
  };

  const currencyAdornment = <span className={styles.currency_adornment}>{currency}</span>;
  const dollarAdornment = <span className={styles.currency_adornment}>$</span>;

  return (
    <div className={styles.card} data-enabled={enabled}>
      <div className={styles.header}>
        <div className={styles.channel_label}>
          {logoUrl ? <img src={logoUrl} alt={channelName} className={styles.channel_logo} /> : null}
          <Typography variant="body-medium" className={styles.channel_name}>
            {channelName}
          </Typography>
        </div>
        <Toggle size="small" checked={enabled} onCheckedChange={onToggle} aria-label={`Enable ${channelName}`} />
      </div>

      <div className={styles.divider} aria-hidden />

      <div className={styles.body}>
        <TextField
          className={styles.budget_field}
          placeholder="0"
          value={budget}
          disabled={!enabled}
          onChange={e => onBudgetChange(e.target.value)}
          leadingIcon={dollarAdornment}
          trailingIcon={currencyAdornment}
        />
        <div className={styles.allocation_hint}>{renderAllocationHint()}</div>
      </div>
    </div>
  );
};

export default WalletChannelCard;
