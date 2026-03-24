import { useFormikContext } from 'formik';
import React from 'react';
import { CarterAccordion, CarterInput, CarterSelect, Typography, carterColors } from 'shyftlabs-dsl';
import { YieldFormInput } from '@/modules/yield/yield-helpers/yield.interface';
import Field from '@/components/field/field.component';
import { CURRENCY_OPTIONS, YIELD_BID_OPTIONS } from '@/common/picker-options';
import { useYieldFormStatus } from '../context/yield-form.provider';
import styles from './yield-budget.module.scss';

const YieldBudget = () => {
  const { isViewMode } = useYieldFormStatus();
  const { values, touched, errors, handleChange, setFieldValue } = useFormikContext<YieldFormInput>();
  return (
    <CarterAccordion
      title={
        <Typography horizontalPadding="16px" variant="body-large-semibold" color={carterColors['text-900']}>
          Budget
        </Typography>
      }
      variant="secondary"
      headerHeight="56px"
      backgroundColor={carterColors.white}
    >
      <div className={styles.container}>
        <div className={styles.details_container}>
          <div className={styles.header_section_wrapper}>
            <div>
              <Typography variant="body-large-semibold" color={carterColors['text-900']}>
                Allot Budget and Bid Strategy to this Ad Item
              </Typography>
              <Typography>Funding the ad item.</Typography>
            </div>

            <Field label="Bid type" required errorMessage={touched.bidType && errors.bidType} fullWidth>
              <CarterSelect
                options={YIELD_BID_OPTIONS}
                name="bidType"
                placeholder="Bid Type"
                width="50%"
                disabled={isViewMode}
                value={values.bidType}
                onChange={({ target }) => setFieldValue('bidType', target.value)}
              />
            </Field>
          </div>

          <div className={styles.additional_fields}>
            <Field label="Floor Price" required fullWidth errorMessage={touched.floorPrice && errors.floorPrice}>
              <CarterInput
                placeholder="Floor Price"
                id="floorPrice"
                disabled={isViewMode}
                value={values.floorPrice}
                onChange={handleChange}
              />
            </Field>

            <Field
              label="Floor Price Currency"
              fullWidth
              required
              errorMessage={touched.floorPriceCurrency && errors.floorPriceCurrency}
            >
              <CarterSelect
                options={CURRENCY_OPTIONS}
                name="floorPriceCurrency"
                placeholder="Currency"
                width="100%"
                readOnly
                disabled={isViewMode}
                value={values.floorPriceCurrency}
                onChange={({ target }) => setFieldValue('floorPriceCurrency', target.value)}
              />
            </Field>
          </div>
        </div>
      </div>
    </CarterAccordion>
  );
};

export default YieldBudget;
