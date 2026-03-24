import React from 'react';
import { CarterInput } from 'shyftlabs-dsl';
import { BookUser } from '@/lib/icons/index';
import FormHeaderSnippet from '@/modules/campaign-forms/ad-item/component/sections/common/form-header-snippet.component';
import styles from '../../../styles/cohort-form.module.scss';

interface AudienceDetailsSectionProps {
  name: string;
  description: string;
  nameError?: string;
  onNameChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onDescriptionChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  nameFieldName?: string;
  descriptionFieldName?: string;
}

export const AudienceDetailsSection: React.FC<AudienceDetailsSectionProps> = ({
  name,
  description,
  nameError,
  onNameChange,
  onDescriptionChange,
  nameFieldName = 'name',
  descriptionFieldName = 'description',
}) => {
  return (
    <section className={styles.section}>
      <FormHeaderSnippet
        icon={<BookUser size={20} />}
        title="Audience Details"
        subTitle="Create an audience by using specific criteria to target the right audience for your Campaign"
        borderBottom
        noPadding={false}
      />
      <div className={styles.audience_details}>
        <CarterInput
          placeholder="Name this Audience. eg. Women with Dogs"
          required
          labelProps={{ label: 'Name *' }}
          errorMessage={nameError}
          data-testid="cohortName"
          name={nameFieldName}
          onChange={onNameChange}
          value={name}
          width="100%"
        />

        <div className={styles.detail_input_container}>
          <CarterInput
            placeholder="About this Audience"
            labelProps={{
              label: 'Description',
            }}
            data-testid="description"
            maxLength={1000}
            name={descriptionFieldName}
            onChange={onDescriptionChange}
            value={description}
            width="100%"
          />
        </div>
      </div>
    </section>
  );
};
