import { Button, PageHeader, RadioGroup, SectionCard, TextField } from 'carter-dsl';
import { AudienceTargetKeyValuesType } from 'types';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { NextPageWithLayout } from '@/types/common';
import { KeyIcon, LayoutListIcon, TypeIcon } from '@/lib/icons';
import ROUTES from '@/common/routes';
import { getTouchedFieldError } from '@/common/form-helper';
import { useKeyValuesFormHelper } from './helper/key-values-form.helper';
import styles from './key-values-form.module.scss';

const VALUE_TYPE_OPTIONS = [
  {
    label: 'Text',
    value: AudienceTargetKeyValuesType.Text,
  },
  {
    label: 'Numeric',
    value: AudienceTargetKeyValuesType.Numeric,
  },
];

const KeyValuesForm: NextPageWithLayout = () => {
  const { formInput, isEditMode, navigateBack } = useKeyValuesFormHelper();

  const breadcrumbs = [
    { href: ROUTES.AUDIENCE.KEY_VALUES, label: 'Key/Value' },
    { label: isEditMode ? 'Edit Key/Value' : 'Create New Key/Value' },
  ];

  const getError = (field: string) => getTouchedFieldError(formInput.touched, formInput.errors, field);

  return (
    <form className={styles.container} onSubmit={formInput.handleSubmit}>
      <PageHeader
        breadcrumbs={breadcrumbs}
        title={isEditMode ? 'Edit Key' : 'Create New Key'}
        description="Specify a unique lookup key and targeting values for campaign payload routing"
        onBack={navigateBack}
        actions={
          <>
            <Button type="button" variant="secondary" onClick={navigateBack}>
              Cancel
            </Button>
            <Button disabled={!formInput.isValid || !formInput.dirty} type="submit">
              {isEditMode ? 'Save Changes' : 'Create Key'}
            </Button>
          </>
        }
      />
      <SectionCard icon={<KeyIcon />} label="Key Details">
        <div className={styles.row_fields}>
          <TextField
            name="name"
            label={{
              label: 'Name',
              required: true,
            }}
            placeholder="Input the name for this Key"
            value={formInput.values.name}
            onChange={({ target }) => formInput.setFieldValue('name', target.value)}
            helperText={getError('name') || 'Unique identifier name for organizational reference'}
            validationState={getError('name') ? 'error' : 'none'}
          />
          <TextField
            name="targetingKey"
            label={{
              label: 'Targeting Key',
              required: true,
            }}
            placeholder="Short form of the Key that will be shown in ad request"
            value={formInput.values.targetingKey}
            onChange={({ target }) => formInput.setFieldValue('targetingKey', target.value)}
            helperText={getError('targetingKey') || 'The system key token parsed from real-time bidding events'}
            validationState={getError('targetingKey') ? 'error' : 'none'}
          />
        </div>
      </SectionCard>

      <SectionCard icon={<TypeIcon />} label="Value Type">
        <div className={styles.half_width}>
          <RadioGroup
            options={VALUE_TYPE_OPTIONS}
            name="type"
            label={{
              label: 'Select Type',
              required: true,
              tooltip: 'Determine whether the value corresponding to this key is text or numerical.',
            }}
            fullWidth
            variant="container"
            orientation="horizontal"
            value={formInput.values.type}
            onValueChange={value => formInput.setFieldValue('type', value)}
            helperText={getError('type')}
            validationState={getError('type') ? 'error' : 'none'}
          />
        </div>
      </SectionCard>

      <SectionCard icon={<LayoutListIcon />} label="Value Detail">
        <TextField
          name="values"
          label={{
            label: 'Add Values',
            required: true,
            tooltip: 'Input all selectable values associated with this key.',
          }}
          placeholder="Type in values and use commas to separate..."
          value={formInput.values.values}
          onChange={({ target }) => formInput.setFieldValue('values', target.value)}
          helperText={getError('values')}
          validationState={getError('values') ? 'error' : 'none'}
        />
      </SectionCard>
    </form>
  );
};

KeyValuesForm.getLayout = page => <InternalLayout>{page}</InternalLayout>;

export default KeyValuesForm;
