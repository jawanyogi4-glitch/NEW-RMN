import { AdItem, BidType, BudgetType, GoalType, Maybe } from 'types';
import { useMemo } from 'react';
import FieldItem from '@/components/field-item/field-item.component';
import { GOAL_OPTIONS } from '@/common/picker-options';
import { numericHelper, toTitleCase } from '@/common/helpers';
import useChangeRequestDetailsHelper from '@/modules/change-requests/provider/change-request-details.hook';
// import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import styles from './approval-ad-item-budget.module.scss';

interface IApprovalAdItemBudget {
  adItem: AdItem;
}

const ApprovalAdItemBudget: React.FC<IApprovalAdItemBudget> = props => {
  const { adItem } = props;
  // const { enableSharedWallet } = useFeatureFlag();

  const { getItemUpdatedFields } = useChangeRequestDetailsHelper();
  const updatedFields = getItemUpdatedFields(Number(adItem.id), 'ad-item');

  const fieldsArr = useMemo(() => {
    let fields: Array<{ label: string; value: React.ReactNode; updatedValue?: Maybe<string> }> = [];

    // For dynamic approval, we want to show the updated value as primary and old value with strikethrough
    // For regular change requests, we show old value as primary and new value as updatedValue

    const getBidTypeDisplayValue = (bidType: string, maxBidAmount?: number | null) => {
      const bidTypeText = toTitleCase(bidType);
      if (bidType === BidType.Dynamic && maxBidAmount) {
        return `${bidTypeText} (Max Bid: ${numericHelper(maxBidAmount, { append: '$', shorten: true })})`;
      }
      return bidTypeText;
    };

    fields.push(
      {
        label: 'Wallet',
        value: adItem?.walletName,
        updatedValue: updatedFields?.walletName,
      },
      {
        label: 'Budget Type',
        value: toTitleCase(adItem.budgetType as string),
        updatedValue: updatedFields?.budgetType ? toTitleCase(updatedFields.budgetType) : undefined,
      },
    );

    // Add shared wallet field conditionally
    // if (enableSharedWallet && (adItem?.sharedWalletName || updatedFields?.sharedWalletName)) {
    //   fields.splice(1, 0, {
    //     label: 'Shared Wallet',
    //     value: adItem?.sharedWalletName ?? '',
    //     updatedValue: updatedFields?.sharedWalletName,
    //   });
    // }

    if (adItem.budgetType === BudgetType.Daily || updatedFields?.budgetType === BudgetType.Daily) {
      const oldPerDayBudget = `${numericHelper(adItem?.perDayBudget as number, { append: '$' })}`;
      const newPerDayBudget = updatedFields?.perDayBudget
        ? `${numericHelper(updatedFields?.perDayBudget as number, { append: '$' })}`
        : undefined;

      const wasPreviouslyLifeTime = !adItem.perDayBudget && adItem.budgetType === BudgetType.Lifetime;
      const wasPreviouslyDaily = adItem.perDayBudget && adItem.budgetType === BudgetType.Daily;
      fields.push({
        label: 'Per Day Budget',
        value: wasPreviouslyLifeTime ? newPerDayBudget : oldPerDayBudget,
        updatedValue: wasPreviouslyDaily && !newPerDayBudget ? 'N/A' : newPerDayBudget,
      });
    }

    fields.push(
      {
        label: 'Total Budget',
        value: `${numericHelper(adItem?.totalBudget as number, {
          append: '$',
          includeZero: true,
          trimTo: 5,
        })}`,
        updatedValue: updatedFields?.totalBudget
          ? `${numericHelper(updatedFields?.totalBudget, {
              append: '$',
              includeZero: true,
              trimTo: 5,
            })}`
          : undefined,
      },
      {
        label: 'Bidding Strategy',
        value: GOAL_OPTIONS[adItem?.goalType as GoalType]?.label ?? '',
        updatedValue: GOAL_OPTIONS[updatedFields?.goalType as GoalType]?.label ?? '',
      },
      {
        label: 'Bid Type',
        value: getBidTypeDisplayValue(adItem?.bidType as string, adItem?.maxBidAmount),
        updatedValue: updatedFields?.bidType
          ? getBidTypeDisplayValue(updatedFields.bidType as string, updatedFields?.maxBidAmount)
          : undefined,
      },
      {
        label: 'Goal Target',
        value: numericHelper(adItem?.goalTarget as number, {
          append: '$',
          trimTo: 5,
          includeZero: true,
          shorten: true,
        }),
        updatedValue: updatedFields?.goalTarget
          ? numericHelper(updatedFields?.goalTarget as number, {
              append: '$',
              trimTo: 5,
              includeZero: true,
              shorten: true,
            })
          : undefined,
      },
    );

    const hasLimitUpdate = updatedFields && 'dailyUpperLimitAmount' in updatedFields;
    if (adItem?.dailyUpperLimitFlag || hasLimitUpdate) {
      const isLimitRemoved = updatedFields?.dailyUpperLimitAmount === null;
      let updatedValue = undefined;

      if (hasLimitUpdate) {
        updatedValue = isLimitRemoved
          ? 'N/A'
          : numericHelper(updatedFields?.dailyUpperLimitAmount as number, {
              append: '$',
              shorten: true,
              includeZero: true,
            });
      }

      const value = adItem?.dailyUpperLimitFlag
        ? numericHelper(adItem?.dailyUpperLimitAmount as number, {
            append: '$',
            shorten: true,
            includeZero: true,
          })
        : 'N/A';

      fields.push({
        label: 'Daily Spend Target',
        value,
        updatedValue,
      });
    }

    if (!updatedFields) {
      fields = fields.map(({ updatedValue: _updatedValue, ...rest }) => rest);
    }

    return fields;
  }, [adItem, updatedFields]);

  return (
    <div className={styles.container}>
      {fieldsArr.map(item => (
        <FieldItem {...item} key={item.label} />
      ))}
    </div>
  );
};

export default ApprovalAdItemBudget;
