import { useCallback, useEffect, useMemo } from 'react';
import useSWR from 'swr';
import { useFormikContext } from 'formik';
import { EnumDealType } from 'types';
import { Button, carterColors, Typography } from 'shyftlabs-dsl';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import { ChevronRightIcon as ChevronRight } from '@/lib/icons';
import { IFormSectionProps } from '../../ad-item-form.component';
import { UnifiedAdItemFormInput } from '../../../../helper/social-ad-item-form-types';
import PrivacyComplianceSection from './common/unified-privacy-compliance-section/unified-privacy-compliance-section.component';
import UnifiedAdItemChannelForm from './common/unified-ad-item-channel-form/unified-ad-item-channel-form.component';
import UnifiedAdItemDetailsForm from './common/unified-ad-item-details-form/unified-ad-item-details-form.component';
import UnifiedAdItemAdTypeForm from './common/unified-ad-item-ad-type-form/unified-ad-item-ad-type-form.component';
import styles from './unified-ad-setup-form.module.scss';

const UnifiedAdSetupForm: React.FC<IFormSectionProps> = props => {
  const { validationErrors, onValidate, onNavigateNext } = props;

  const { values, setFieldValue } = useFormikContext<UnifiedAdItemFormInput>();

  const configService = useMemo(() => new UnifiedCampaignService(), []);

  const { data: configData } = useSWR(
    {
      key: 'details-config-details',
      adAccounts: values.adAccounts,
    },
    payload => {
      const channels = Array.from(
        new Set(payload.adAccounts?.map(adAccount => adAccount?.dspCode).filter(Boolean) ?? []),
      );
      return configService.findOffsiteCampaignConfig({
        channels,
        requestedFields: ['deal_type', 'ad_type'],
        sort: '+rank',
      });
    },
  );

  const isPMPDeal = useMemo(() => values.dealType === EnumDealType.Pmp, [values.dealType]);
  const isPreferredDeal = useMemo(() => values?.dealType === EnumDealType.Pd, [values.dealType]);
  const isDealTypeSelected = useMemo(() => isPMPDeal || isPreferredDeal, [isPMPDeal, isPreferredDeal]);

  useEffect(() => {
    if (values.frequencyCapDurationDays !== 1) {
      setFieldValue('frequencyCapDurationDays', 1);
    }
  }, [values.frequencyCapDurationDays, setFieldValue]);

  const handleSaveAndProceed = useCallback(async () => {
    if (onValidate) {
      const isValid = await onValidate();
      if (isValid) {
        onNavigateNext?.();
      }
    }
  }, [onValidate, onNavigateNext]);

  return (
    <div className={styles.container}>
      <div className={styles.ad_item_setup_header}>
        <Typography variant="h2-semibold" color={carterColors['text-900']}>
          Ad Item Setup
        </Typography>
        <Typography variant="body-regular" color={carterColors['text-600']}>
          Name your ad item, select which channels it runs on, and choose the ad types. One ad item runs across all
          selected channels simultaneously.
        </Typography>
      </div>
      <UnifiedAdItemDetailsForm configData={configData} />
      <UnifiedAdItemChannelForm configData={configData} isDealTypeSelected={isDealTypeSelected} />
      <UnifiedAdItemAdTypeForm configData={configData} isDealTypeSelected={isDealTypeSelected} />
      <PrivacyComplianceSection />

      <div className={styles.navigate_to_next}>
        <Button
          icon={
            <ChevronRight
              color={
                validationErrors && validationErrors?.length > 0 ? carterColors['grey-600'] : carterColors['brand-600']
              }
            />
          }
          variant="tertiary"
          label="Save & Proceed"
          disabled={validationErrors && validationErrors?.length > 0}
          onClick={handleSaveAndProceed}
        />
      </div>
    </div>
  );
};

export default UnifiedAdSetupForm;
