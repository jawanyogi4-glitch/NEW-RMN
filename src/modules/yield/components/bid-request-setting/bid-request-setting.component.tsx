import { CarterInput, CarterMultiSelect, CarterRadioGroup, CarterSelect, Typography } from 'shyftlabs-dsl';
import { Formik, FormikProps } from 'formik';
import { Ref, useMemo, useRef, useState } from 'react';
import { AuctionType, Currency, SspBiddingType } from 'types';
import useSWR from 'swr';
import { useRouter } from 'next/router';
import Field from '@/components/field/field.component';
import {
  CURRENCY_OPTIONS,
  SSP_AUCTION_OPTIONS,
  SSP_BIDDING_OPTIONS,
  SSP_LANGUAGE_OPTIONS,
} from '@/common/picker-options';
import YieldService from '@/services/yield/yield.service';
import { showAlert } from '@/redux/actions';
import ROUTES from '@/common/routes';
import { BID_REQUEST_SETTING_SCHEMA } from '@/common/schemas/ssp-schema.yup';
import useUser from '@/contexts/user-data/user-data.hook';
import logger from '@/common/logger';
import { BidRequestSettingFormInput } from '../../ssp-helpers/bid-request-setting.interface';
import { generateBidRequestPayload, getInitialSSPBidRequestValues } from '../../ssp-helpers/bid-request-setting.helper';
import styles from './bid-request-setting.module.scss';

interface IBidRequestSetting {
  formRef: Ref<FormikProps<BidRequestSettingFormInput>>;
}

const BidRequestSetting: React.FC<IBidRequestSetting> = props => {
  const { formRef } = props;
  const router = useRouter();
  const { permission } = useUser();
  const isViewOnly = permission?.YIELD.viewAccess;
  const yieldService = useMemo(() => new YieldService(), []);

  const isFirstTime = useRef<boolean>(true);
  const [initialValues, setInitialValues] = useState<BidRequestSettingFormInput>({
    allowedLanguage: '',
    auctionType: AuctionType.FirstPrice,
    allowAdvertisers: true,
    advertisers: [],
    biddingType: SspBiddingType.HeaderBidding,
    currency: Currency.Usd,
    timeoutSec: '',
  });

  useSWR({ key: 'bid-settings', setInitialValues }, () => yieldService.getSSPBidSettings(), {
    onSuccess: response => {
      const iValues = getInitialSSPBidRequestValues(response);
      if (iValues) {
        isFirstTime.current = false;
        setInitialValues(iValues);
      }
    },
  });

  const onSubmit = async (values: BidRequestSettingFormInput) => {
    try {
      const input = generateBidRequestPayload(values);
      if (isFirstTime.current) {
        await yieldService.createSSPBidSettings({ input });
        showAlert({ title: 'Bid Settings Created Successfully', variant: 'success' });
      } else {
        await yieldService.updateSSPBidSettings({ input });
        showAlert({ title: 'Bid Settings Updated Successfully', variant: 'success' });
      }
      router.replace(ROUTES.YIELD.SSP);
    } catch (_error) {
      logger.error(_error);
    }
  };

  return (
    <Formik
      innerRef={formRef}
      enableReinitialize
      validationSchema={BID_REQUEST_SETTING_SCHEMA}
      initialValues={initialValues}
      onSubmit={onSubmit}
    >
      {({ values, touched, errors, setFieldValue, handleChange }) => (
        <div className={styles.container}>
          <Typography variant="body-large-semibold">Bid Request Settings</Typography>
          <div className={styles.section}>
            <div className={styles.row}>
              <Field label="Auction type" required fullWidth errorMessage={touched.auctionType && errors.auctionType}>
                <CarterRadioGroup
                  options={SSP_AUCTION_OPTIONS}
                  radioFirst
                  disabled={isViewOnly}
                  value={values.auctionType}
                  onValueChange={newValue => setFieldValue('auctionType', newValue)}
                />
              </Field>
              <Field label="Timeout time" fullWidth errorMessage={touched.timeoutSec && errors.timeoutSec}>
                <CarterInput
                  name="timeoutSec"
                  value={values.timeoutSec}
                  onChange={handleChange}
                  inputMode="numeric"
                  min={0}
                  disabled={isViewOnly}
                  placeholder="0.0"
                  iconProps={{ end: [{ icon: <Typography>Seconds</Typography> }] }}
                />
              </Field>
            </div>
          </div>
          <div className={styles.section}>
            <Field label="Bidding type" errorMessage={touched.biddingType && errors.biddingType}>
              <CarterRadioGroup
                options={SSP_BIDDING_OPTIONS}
                radioFirst
                disabled={isViewOnly}
                value={values.biddingType}
                onValueChange={newValue => setFieldValue('biddingType', newValue)}
              />
            </Field>
          </div>
          <div className={styles.divider} />
          <div className={styles.section}>
            <Field label="Brand Access">
              <CarterRadioGroup
                options={[
                  { label: 'Allowed Advertisers', value: true },
                  { label: 'Blocked Advertisers', value: false },
                ]}
                value={values.allowAdvertisers}
                disabled={isViewOnly}
                onValueChange={value => setFieldValue('allowAdvertisers', value)}
                radioFirst
              />
            </Field>
            <Field label="Advertisers" fullWidth>
              <CarterMultiSelect
                options={[]}
                value={values.advertisers ?? []}
                freeSolo
                disabled={isViewOnly}
                placeholder="Input Advertiser"
                isOptionEqualToValue={(opt, value) => opt === value}
                onChange={(e, value) => {
                  setFieldValue(`advertisers`, value);
                }}
                renderItem={item => <Typography>{item}</Typography>}
              />
            </Field>
          </div>
          <div className={styles.divider} />
          <div className={styles.section}>
            <div className={styles.row}>
              <Field label="Currency" fullWidth required errorMessage={errors.currency}>
                <CarterSelect
                  name="currency"
                  width="100%"
                  options={CURRENCY_OPTIONS}
                  value={values.currency}
                  disabled={isViewOnly}
                  onChange={({ target }) => setFieldValue('currency', target.value)}
                />
              </Field>
              <Field label="Language" fullWidth required errorMessage={errors.allowedLanguage}>
                <CarterSelect
                  width="100%"
                  options={SSP_LANGUAGE_OPTIONS}
                  value={values.allowedLanguage}
                  disabled={isViewOnly}
                  onChange={({ target }) => setFieldValue('allowedLanguage', target.value)}
                />
              </Field>
            </div>
          </div>
          <div className={styles.divider} />
          <div className={styles.section}>
            <div className={styles.row}>
              <Field label="Blocked Categories" fullWidth>
                <CarterMultiSelect
                  options={[]}
                  value={values.blockedCategories ?? []}
                  freeSolo
                  placeholder="Category Name"
                  disabled={isViewOnly}
                  isOptionEqualToValue={(opt, value) => opt === value}
                  onChange={(e, value) => {
                    setFieldValue(`blockedCategories`, value);
                  }}
                  renderItem={item => <Typography>{item}</Typography>}
                />
              </Field>
              <Field label="Blocked Apps" fullWidth>
                <CarterMultiSelect
                  options={[]}
                  value={values.blockedApps ?? []}
                  freeSolo
                  placeholder="App Name"
                  disabled={isViewOnly}
                  isOptionEqualToValue={(opt, value) => opt === value}
                  onChange={(e, value) => {
                    setFieldValue(`blockedApps`, value);
                  }}
                  renderItem={item => <Typography>{item}</Typography>}
                />
              </Field>
            </div>
          </div>
        </div>
      )}
    </Formik>
  );
};

export default BidRequestSetting;
