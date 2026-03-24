import React from 'react';
import { CarterRadioGroup } from 'shyftlabs-dsl';
import { Grid } from '@/lib/material-ui';
import { BookUser } from '@/lib/icons/index';
import Field from '@/components/field/field.component';
import FormHeaderSnippet from '@/modules/campaign-forms/ad-item/component/sections/common/form-header-snippet.component';
import { PlatformScope } from '@/common/constants';
import styles from '../../../styles/cohort-form.module.scss';

interface CampaignDestinationSectionProps {
  value: PlatformScope;
  onChange: (value: PlatformScope) => void;
  disabled?: boolean;
  section?: string;
  label?: string;
}

export const CampaignDestinationSection: React.FC<CampaignDestinationSectionProps> = ({
  value,
  onChange,
  section = 'Audience',
  label = 'Campaign',
}) => {
  return (
    <section className={styles.section}>
      <FormHeaderSnippet
        icon={<BookUser size={20} />}
        title="Destination"
        subTitle={`Where do you want to show this ${section}`}
        borderBottom
        noPadding={false}
      />
      <Grid container className={styles.type}>
        <Grid item xs>
          <Field label={`${label} Destination *`}>
            <CarterRadioGroup
              data-testid="campaign-destination-radio"
              options={[
                {
                  label: 'On Site Campaigns',
                  value: PlatformScope.OnSite,
                  mainClass: value === PlatformScope.OnSite ? styles.main_class_active : styles.main_class_inactive,
                },

                {
                  label: 'Off Site Campaigns',
                  value: PlatformScope.OffSite,
                  mainClass: value === PlatformScope.OffSite ? styles.main_class_active : styles.main_class_inactive,
                },
              ]}
              radioFirst
              value={value}
              onValueChange={val => onChange(val)}
              className={styles.radio_container}
            />
          </Field>
        </Grid>
      </Grid>
    </section>
  );
};
