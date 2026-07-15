import { CarterChipInput, carterColors, CarterInput, CarterSelect, Typography } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import { useMemo } from 'react';
import { EnumDealType } from 'types';
import { UnifiedAdItemFormInput } from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form-types';
import Field from '@/components/field/field.component';
import { useAdItemFormStatus } from '@/modules/social-campaign-forms/ad-item/context/ad-item-status.provider';
import { OffsiteDealTypeOptions } from '@/common/constants';
import styles from './unified-ad-item-deal-type-form.module.scss';

const UnifiedAdItemDealTypeForm = () => {
  const { isViewMode } = useAdItemFormStatus();

  const { touched, errors, values, setValues, handleBlur } = useFormikContext<UnifiedAdItemFormInput>();

  const isPMPDeal = useMemo(() => values.dealType === EnumDealType.Pmp, [values.dealType]);
  const isPreferredDeal = useMemo(() => values?.dealType === EnumDealType.Pd, [values.dealType]);
  const isDealTypeSelected = useMemo(() => isPMPDeal || isPreferredDeal, [isPMPDeal, isPreferredDeal]);

  if (!isDealTypeSelected) {
    return null;
  }

  const dealTypeName = OffsiteDealTypeOptions.find(item => item.value === values.dealType)?.label;

  return (
    <div className={styles.container}>
      {errors?.dealDetail && typeof errors?.dealDetail === 'string' && (
        <Typography variant="body-regular" color={carterColors['red-700']}>
          {errors?.dealDetail}
        </Typography>
      )}

      <Typography variant="body-medium" color={carterColors['text-900']}>
        {dealTypeName}
      </Typography>

      <div className={styles.row_wrapper}>
        <Field
          label="Deal IDs"
          fullWidth
          required
          errorMessage={(touched as any)?.dealDetail?.dealIds && (errors as any)?.dealDetail?.dealIds}
          moreInfo={isPreferredDeal ? 'Enter the single Preferred Deal ID' : 'Enter one or multiple PMP Deal IDs'}
        >
          {isPreferredDeal ? (
            <CarterInput
              id="dealIds"
              name="dealDetail.dealIds"
              placeholder="Enter single Deal ID"
              value={values?.dealDetail?.dealIds?.[0] || ''}
              disabled={isViewMode}
              onBlur={handleBlur}
              onChange={e => {
                setValues(prev => ({
                  ...prev,
                  dealDetail: {
                    price: prev?.dealDetail?.price,
                    exchange: prev?.dealDetail?.exchange,
                    dealIds: e.target.value ? [e.target.value] : [],
                  },
                }));
              }}
            />
          ) : (
            <CarterChipInput
              id="dealIds-chips"
              name="dealDetail.dealIds"
              placeholder="Enter Deal IDs"
              chips={values?.dealDetail?.dealIds || []}
              disabled={isViewMode}
              onChipsChange={(newChips: string[]) => {
                setValues(prev => ({
                  ...prev,
                  dealDetail: {
                    price: prev?.dealDetail?.price,
                    exchange: prev?.dealDetail?.exchange,
                    dealIds: newChips,
                  },
                }));
              }}
              addButtonText="Add"
              allowDuplicateChips={false}
            />
          )}
        </Field>

        <Field
          label={isPreferredDeal ? 'Fixed Price' : 'Floor Price'}
          fullWidth
          required
          errorMessage={(touched as any)?.dealDetail?.price && (errors as any)?.dealDetail?.price}
          moreInfo={
            isPreferredDeal
              ? 'Agreed Preferred Deal price (buyer bids at this price) in dollars'
              : 'Buyer-set minimum bid floor for PMP deals in dollars'
          }
        >
          <CarterInput
            id="deal-price"
            name="dealDetail.price"
            type="number"
            hideSpinButtons
            value={values?.dealDetail?.price || ''}
            disabled={isViewMode}
            onBlur={handleBlur}
            onChange={e => {
              const value = e.target.value ? parseFloat(e.target.value) : undefined;
              setValues(prev => ({
                ...prev,
                dealDetail: {
                  dealIds: prev?.dealDetail?.dealIds,
                  exchange: prev?.dealDetail?.exchange,
                  price: value,
                },
              }));
            }}
            placeholder={isPreferredDeal ? 'Enter fixed price' : 'Enter floor price'}
            onKeyDown={evt => (evt.key === 'e' || evt.key === 'E') && evt.preventDefault()}
            iconProps={{
              start: [{ icon: <Typography>$</Typography> }],
              end: [{ icon: <Typography variant="body-regular">USD</Typography> }],
            }}
          />
        </Field>
      </div>

      <Field
        label="Exchange"
        className={styles.field_item}
        required
        errorMessage={(touched as any)?.dealDetail?.exchange && (errors as any)?.dealDetail?.exchange}
        moreInfo="Select the ad exchange for this deal"
      >
        <CarterSelect
          id="deal-exchange"
          name="dealDetail.exchange"
          placeholder="Select exchange"
          value={values?.dealDetail?.exchange?.[0] || ''}
          disabled={isViewMode}
          options={[
            { label: 'Select exchange', value: '' },
            { label: 'TripleLift', value: 'TRIPLELIFT' },
          ]}
          onChange={e => {
            setValues(prev => ({
              ...prev,
              dealDetail: {
                dealIds: prev?.dealDetail?.dealIds,
                price: prev?.dealDetail?.price,
                exchange: e.target.value ? [e.target.value] : [],
              },
            }));
          }}
        />
      </Field>
    </div>
  );
};

export default UnifiedAdItemDealTypeForm;
