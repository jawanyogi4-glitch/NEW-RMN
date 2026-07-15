import React from 'react';
import { CarterInput, CarterRadioGroup } from 'shyftlabs-dsl';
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
  title?: string;
  showSubtitle?: boolean;
  values?: any;
  errors?: Record<string, string>;
  touched?: Record<string, boolean>;
  onChangeName?: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export const CampaignDestinationSection: React.FC<CampaignDestinationSectionProps> = ({
  value,
  onChange,
  section = 'Audience',
  title = 'Destination',
  showSubtitle = true,
  values,
  errors,
  onChangeName,
  touched,
}) => {
  const showNameField = Boolean(values && onChangeName);

  return (
    <section className={styles.section}>
      <FormHeaderSnippet
        icon={<BookUser size={20} />}
        title={title}
        subTitle={showSubtitle ? `Where do you want to show this ${section}` : ''}
        borderBottom
        noPadding={false}
      />
      <Grid container className={styles.type}>
        <Grid container spacing={3}>
          {showNameField && (
            <Grid item xs={12} md={6}>
              <Field label="Template Name" required errorMessage={touched?.name && errors?.name}>
                <CarterInput
                  name="name"
                  value={values.name}
                  placeholder="Enter name for this template"
                  onChange={onChangeName}
                  data-testid="creative-name-input"
                  maxLength={255}
                />
              </Field>
            </Grid>
          )}

          {/* Template Destination - Right Side */}
          <Grid item xs={12} md={6}>
            <Field label="Template Destination *">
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
      </Grid>
    </section>
  );
};
