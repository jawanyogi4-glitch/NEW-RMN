import { useState } from 'react';
import { useFormikContext } from 'formik';
import { Badge, Button, ButtonGroup, Callout, Checkbox, TextField, Typography, colors } from 'carter-dsl';
import { OffsiteFeesInput } from 'types';
import { getTouchedFieldError } from '@/common/form-helper';
import { PlusCircleIcon, Trash2Icon } from '@/lib/icons';
import {
  addPlatformFeeTier,
  formatPlatformFeeTierIndex,
  isLastTierMaxOpen,
  OffsiteSeatType,
  removePlatformFeeTier,
  setLastTierMaxOpen,
} from '../../helper/offsite-fees.helper';
import styles from './offsite-platform-fees-tier.module.scss';

interface OffsitePlatformFeesTierProps {
  disabled?: boolean;
  currentTierBySeat?: {
    byos?: string | null;
    carter?: string | null;
  };
}

const OffsitePlatformFeesTier: React.FC<OffsitePlatformFeesTierProps> = ({ disabled = false, currentTierBySeat }) => {
  const { values, errors, touched, getFieldProps, setFieldValue } = useFormikContext<OffsiteFeesInput>();
  const [selectedSeatType, setSelectedSeatType] = useState<OffsiteSeatType>(OffsiteSeatType.BYOS);

  const isByos = selectedSeatType === OffsiteSeatType.BYOS;
  const feeFieldKey = isByos ? 'ownFeePct' : 'carterFeePct';
  const feeColumnLabel = isByos ? 'BYOS fee' : 'Carter seat fee';
  const currentTierIndex = isByos ? currentTierBySeat?.byos : currentTierBySeat?.carter;
  const tiers = values.platformFeeTiers ?? [];
  const keepLastTierMaxOpen = isLastTierMaxOpen(tiers);

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <div className={styles.title_container}>
          <Typography variant="heading-medium" className={styles.title}>
            Platform Fee Tiers
          </Typography>
          <Typography variant="label-default" className={styles.description}>
            Each seat type has its own tiers — separate spend ranges and rates. Tier resolves from prior-month spend,
            then locks for the month.
          </Typography>
        </div>
        <ButtonGroup
          size="small"
          value={selectedSeatType}
          onChange={value => setSelectedSeatType(value as OffsiteSeatType)}
          buttons={[
            { label: 'BYOS', value: OffsiteSeatType.BYOS },
            { label: 'Carter Seat', value: OffsiteSeatType.CarterSeat },
          ]}
        />
      </div>

      <div className={styles.tiers_section}>
        <div className={`${styles.tiers_table} ${disabled ? styles.readonly : ''}`}>
          <div className={styles.table_header}>
            <Typography variant="body-medium" className={styles.header_cell}>
              Tier
            </Typography>
            <Typography variant="body-medium" className={styles.header_cell}>
              Prior-month spend
            </Typography>
            <Typography variant="body-medium" className={styles.header_cell}>
              {feeColumnLabel}
            </Typography>
            {!disabled && <div className={styles.header_cell} />}
          </div>

          {tiers.map((tier, index) => {
            const isLastTier = index === tiers.length - 1;
            const isMaxOpenEnded = isLastTier && keepLastTierMaxOpen;
            const isCurrent =
              currentTierIndex != null &&
              formatPlatformFeeTierIndex(tier.tierIndex) === formatPlatformFeeTierIndex(currentTierIndex);
            const minPath = `platformFeeTiers.${index}.minMonthSpendDollar`;
            const maxPath = `platformFeeTiers.${index}.maxMonthSpendDollar`;
            const feePath = `platformFeeTiers.${index}.${feeFieldKey}`;
            const minError = getTouchedFieldError(touched, errors, minPath);
            const maxError = getTouchedFieldError(touched, errors, maxPath);
            const feeError = getTouchedFieldError(touched, errors, feePath);

            return (
              <div
                key={`${tier.tierIndex}-${index}`}
                className={`${styles.table_row} ${isCurrent ? styles.current_row : ''}`}
              >
                <div className={styles.tier_cell}>
                  <Typography variant="body-strong" className={styles.tier_label}>
                    {tier.tierIndex}
                  </Typography>
                  {isCurrent && (
                    <Badge status="brand" emphasis="bold" size="small">
                      Current
                    </Badge>
                  )}
                </div>

                <div className={styles.spend_cell}>
                  <TextField
                    type="number"
                    min={0}
                    disabled
                    leadingIcon="$"
                    {...getFieldProps(minPath)}
                    validationState={minError ? 'error' : 'none'}
                    helperText={minError}
                  />
                  <Typography variant="body-strong" className={styles.spend_separator}>
                    –
                  </Typography>
                  <TextField
                    type={isMaxOpenEnded ? 'text' : 'number'}
                    min={0}
                    disabled={disabled || isMaxOpenEnded}
                    leadingIcon="$"
                    value={isMaxOpenEnded ? '∞' : (tier.maxMonthSpendDollar ?? '')}
                    name={maxPath}
                    onChange={event => {
                      if (isMaxOpenEnded) return;
                      const nextValue = event.target.value === '' ? '' : event.target.value;
                      setFieldValue(maxPath, nextValue);
                      if (index + 1 < tiers.length) {
                        setFieldValue(
                          `platformFeeTiers.${index + 1}.minMonthSpendDollar`,
                          nextValue === '' ? tiers[index + 1]?.minMonthSpendDollar ?? '' : nextValue,
                        );
                      }
                    }}
                    onBlur={getFieldProps(maxPath).onBlur}
                    validationState={maxError ? 'error' : 'none'}
                    helperText={maxError}
                  />
                </div>

                <div className={styles.fee_cell}>
                  <TextField
                    type="number"
                    min={0}
                    disabled={disabled}
                    trailingIcon="%"
                    {...getFieldProps(feePath)}
                    validationState={feeError ? 'error' : 'none'}
                    helperText={feeError}
                  />
                </div>

                {!disabled && (
                  <div className={styles.action_cell}>
                    <button
                      type="button"
                      className={styles.delete_button}
                      aria-label={`Delete tier ${tier.tierIndex}`}
                      disabled={tiers.length <= 1}
                      onClick={() => setFieldValue('platformFeeTiers', removePlatformFeeTier(tiers, index))}
                    >
                      <Trash2Icon size={20} color={colors.primitives.red['500']} />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {!disabled && (
          <div className={styles.tier_actions}>
            <Checkbox
              label="Keep maximum of last tier as infinity"
              checked={keepLastTierMaxOpen}
              onCheckedChange={checked => {
                setFieldValue('platformFeeTiers', setLastTierMaxOpen(tiers, Boolean(checked)));
              }}
            />
            <Button
              type="button"
              variant="secondary"
              size="small"
              startIcon={<PlusCircleIcon size={16} />}
              onClick={() => setFieldValue('platformFeeTiers', addPlatformFeeTier(tiers))}
            >
              Add Tier
            </Button>
          </div>
        )}
      </div>

      <div className={styles.callout_container}>
        <Callout title="BYOS —" description="platform fee on gross budget (incl. channel's platform fees)." />
        <Callout title="Carter seat —" description="platform fee on net budget (excl. channel's platform fees)." />
      </div>
    </div>
  );
};

export default OffsitePlatformFeesTier;
