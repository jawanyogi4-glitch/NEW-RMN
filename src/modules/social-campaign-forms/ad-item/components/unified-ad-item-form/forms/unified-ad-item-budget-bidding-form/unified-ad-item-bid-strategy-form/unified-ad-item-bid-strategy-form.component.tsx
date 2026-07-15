import { EnumDealType, UniversalFieldConfig } from 'types';
import { useFormikContext } from 'formik';
import { KeyboardEvent, useEffect, useMemo } from 'react';
import { CarterInput, Typography } from 'shyftlabs-dsl';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
import { BookCheck } from '@/lib/icons';
import RadioWithNote from '@/components/radio-with-note/radio-with-note.component';
import { UnifiedAdItemFormInput } from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form-types';
import { useAdItemFormStatus } from '@/modules/social-campaign-forms/ad-item/context/ad-item-status.provider';
import Field from '@/components/field/field.component';
import { getBaseNumberInputProps } from '@/layouts/social-form-layout/helper';
import { getGoalStrategyInputType } from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form.helper';
import { stripParentheticalDetails } from '@/common/helpers';
import styles from './unified-ad-item-bid-strategy-form.module.scss';

interface IUnifiedAdItemBidStrategyForm {
  configData?: Array<UniversalFieldConfig>;
}

const UnifiedAdItemBidStrategyForm: React.FC<IUnifiedAdItemBidStrategyForm> = props => {
  const { configData } = props;

  const { touched, errors, values, handleChange, setValues, handleBlur } = useFormikContext<UnifiedAdItemFormInput>();
  const { isViewMode } = useAdItemFormStatus();

  const isPreferredDeal = values.dealType === EnumDealType.Pd;

  useEffect(() => {
    if (isPreferredDeal && values.dealDetail?.price && values.goalBid !== values.dealDetail.price) {
      setValues(prev => ({
        ...prev,
        goalBid: values.dealDetail?.price,
      }));
    }
  }, [isPreferredDeal, values.dealDetail?.price, values.goalBid, setValues]);

  const bidStrategyOptions =
    configData
      ?.find(item => item.field === 'bid_strategy')
      ?.values?.map(item => ({
        label: stripParentheticalDetails(item.name),
        value: item.value,
        note: item.metadata?.info ?? '',
      })) ?? [];

  const baseInputProps = {
    onKeyDown: (evt: KeyboardEvent<HTMLInputElement>) => {
      if (evt.key === 'e' || evt.key === 'E') {
        evt.preventDefault();
      }
    },
    onInput: (e: any) => {
      const value = e.target.value;
      const decimalPart = value.split('.')[1];
      if (decimalPart && decimalPart.length > 2) {
        e.target.value = parseFloat(value).toFixed(2);
      }
    },
  };

  const budgetBaseInput = {
    ...baseInputProps,
    iconProps: {
      start: [{ icon: <Typography>$</Typography> }],
      end: [{ icon: <Typography variant="body-regular">USD</Typography> }],
    },
  };

  const percentageBaseInput = {
    ...baseInputProps,
    iconProps: {
      end: [{ icon: <Typography>%</Typography> }],
    },
  };

  const multiplierBaseInput = {
    ...baseInputProps,
    iconProps: {
      start: [{ icon: <Typography>x</Typography> }],
    },
  };

  const helperNoteForBidGoalValue = useMemo(() => {
    switch (values.bidStrategy) {
      case 'CPA':
        return 'Total cost per action (e.g purchase or sign-up)';
      case 'CPM':
        return 'Total cost per 1,000 impressions';
      case 'CPC':
        return 'Target cost per click';
      case 'ROAS':
        return 'Target return on ad spend (e.g. 3 - 3x revenue per $1 spent)';
      case 'CTR':
        return 'Target click-through rate (%)';
      default:
        return '';
    }
  }, [values.bidStrategy]);

  const gsInputType = getGoalStrategyInputType(values.bidStrategy);

  return (
    <FormCardLayout
      headerProps={{
        icon: <BookCheck />,
        title: 'Bid Strategy',
        subTitle: "Overrides the campaign objective's default bidding for this ad item",
      }}
    >
      <div className={styles.container}>
        <Field
          label=""
          errorMessage={touched.bidStrategy && errors.bidStrategy}
          footerNote="The system uses your bid as a reference and fine-tunes per channel for optimal delivery"
        >
          <div className={styles.strategy_container}>
            {bidStrategyOptions.map(item => {
              return (
                <RadioWithNote
                  key={item.value}
                  item={item}
                  checked={values.bidStrategy === item.value}
                  onChange={value =>
                    setValues(prev => ({
                      ...prev,
                      bidStrategy: value,
                      bidStrategyGoalValue: '',
                    }))
                  }
                />
              );
            })}
          </div>
        </Field>

        <div className={styles.row_wrapper}>
          <Field
            label="Goal CPM Bid"
            required
            fullWidth
            errorMessage={touched.goalBid && errors.goalBid}
            footerNote="Target bid — the system optimizes around this value"
            moreInfo={
              isPreferredDeal
                ? 'For Preferred Deals, Goal Bid is automatically set to the Fixed Price specified in Deal Details.'
                : 'Your target bid per impression, click, or acquisition (depending on strategy). ' +
                  'The system uses this as a guide to optimize actual bids dynamically.'
            }
          >
            <CarterInput
              id="goalBid"
              name="goalBid"
              {...getBaseNumberInputProps()}
              value={values.goalBid}
              onChange={handleChange}
              hideSpinButtons
              onBlur={handleBlur}
              placeholder="Enter Goal Bid"
              disabled={isViewMode || isPreferredDeal}
              {...budgetBaseInput}
            />
          </Field>

          <Field
            label="Bid Strategy Goal"
            fullWidth
            required
            errorMessage={touched.bidStrategyGoalValue && errors.bidStrategyGoalValue}
            footerNote={helperNoteForBidGoalValue}
          >
            <CarterInput
              id="bidStrategyGoalValue"
              name="bidStrategyGoalValue"
              disabled={isViewMode}
              value={values.bidStrategyGoalValue || ''}
              onChange={handleChange}
              onBlur={handleBlur}
              {...getBaseNumberInputProps()}
              placeholder="Enter Bid Strategy Goal"
              {...(gsInputType === 'budget' && { ...budgetBaseInput })}
              {...(gsInputType === 'multiplier' && { ...multiplierBaseInput })}
              {...(gsInputType === 'percentage' && { ...percentageBaseInput })}
            />
          </Field>
        </div>
      </div>
    </FormCardLayout>
  );
};

export default UnifiedAdItemBidStrategyForm;
