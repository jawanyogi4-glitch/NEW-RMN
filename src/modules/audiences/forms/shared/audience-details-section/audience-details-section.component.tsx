import React from 'react';
import { SectionCard, TextField } from 'carter-dsl';
import { UsersIcon } from '@/lib/icons';
import styles from './audience-details-section.module.scss';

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
    <SectionCard icon={<UsersIcon />} label="Audience Details">
      <div className={styles.row_fields}>
        <TextField
          name={nameFieldName}
          label={{ label: 'Name', required: true }}
          placeholder="Name this Audience. eg. Women with Dogs"
          value={name}
          onChange={onNameChange}
          helperText={nameError}
          validationState={nameError ? 'error' : 'none'}
          data-testid="cohortName"
        />
        <TextField
          name={descriptionFieldName}
          label={{ label: 'Description' }}
          placeholder="About this Audience"
          value={description}
          onChange={onDescriptionChange}
          maxLength={1000}
          data-testid="description"
        />
      </div>
    </SectionCard>
  );
};
