import React, { ChangeEvent } from 'react';
import { CarterInput, Typography } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import { Clock } from '@/lib/icons';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
import Field from '@/components/field/field.component';
import { UnifiedCreativeFormInput } from '@/modules/social-campaign-forms/helpers/creative-form-type';
import styles from './creative-tracking-section.module.scss';

const CreativeTrackingSectionComponent = () => {
  const { values, setFieldValue, setFieldTouched, errors } = useFormikContext<UnifiedCreativeFormInput>();

  const trackingUrlError = Array.isArray(errors.impressionTrackingUrls)
    ? (errors.impressionTrackingUrls[0] as string | undefined)
    : (errors.impressionTrackingUrls as string | undefined);

  return (
    <FormCardLayout
      headerProps={{
        icon: <Clock />,
        title: 'Tracking',
        subTitle: 'Optional tracking pixels applied across all creative source types.',
      }}
    >
      <div className={styles.container}>
        <Field
          label="Impression Tracking URL"
          fullWidth
          errorMessage={trackingUrlError}
        >
          <CarterInput
            placeholder="https://track.example.com/imp?..."
            value={values.impressionTrackingUrls?.[0] ?? ''}
            onChange={(e: ChangeEvent<HTMLInputElement>) =>
              setFieldValue('impressionTrackingUrls', e.target.value ? [e.target.value] : [])
            }
            onFocus={() => setFieldTouched('impressionTrackingUrls', true, false)}
          />
          <div className={styles.helper_caption}>
            <Typography variant="caption-medium" color="#666">
              Optional. Third-party impression pixel fired when the ad renders — applies to Image, HTML5, and 3rd party
              asset URL creatives.
            </Typography>
          </div>
        </Field>
      </div>
    </FormCardLayout>
  );
};

export default CreativeTrackingSectionComponent;
