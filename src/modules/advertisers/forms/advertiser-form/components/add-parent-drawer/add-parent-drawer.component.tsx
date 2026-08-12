import { useFormik } from 'formik';
import { useEffect, useMemo, useRef } from 'react';
import { Drawer, TextField, Toggle, Typography, showSnackbar } from 'carter-dsl';
import { ParentCompanyInput } from 'types';
import { addParentCompanySchema } from '@/common/schemas/advertiser-schema.yup';
import ParentCompanyService from '@/services/parent-company/parent-company.service';
import { getTouchedFieldError } from '@/common/form-helper';
import styles from './add-parent-drawer.module.scss';

interface IAddNewParentDrawer {
  open: boolean;
  onClose: () => void;
  onCreate: () => void;
}

type ParentCompanyFormInput = ParentCompanyInput & { customize?: boolean };

const FORM_ID = 'add-parent-company-form';

const AddNewParentDrawer = ({ open, onClose, onCreate }: IAddNewParentDrawer) => {
  const parentCompanyService = useMemo(() => new ParentCompanyService(), []);
  const randomId = useRef<string>();

  useEffect(() => {
    randomId.current = (
      Math.random().toString(36).substring(2, 6) + Math.floor(1000 + Math.random() * 9000)
    ).toUpperCase();
  }, []);

  const formik = useFormik<ParentCompanyFormInput>({
    initialValues: {
      name: '',
      customId: '',
      customize: false,
    },
    validateOnChange: true,
    validationSchema: addParentCompanySchema,
    onSubmit: async formValues => {
      const { customize, ...rest } = formValues;
      const parentCompany = { ...rest, ...(!customize && { customId: randomId.current }) };
      const res = await parentCompanyService.createParentCompany({ parentCompany });
      if (res.data?.createParentCompany?.id) {
        showSnackbar({ message: 'Parent company successfully created!', type: 'success' });
        onCreate();
      } else {
        showSnackbar({ message: `Error: ${res.errors}`, type: 'error' });
      }
    },
  });

  const { errors, touched, values, dirty, handleChange, setFieldValue, handleSubmit } = formik;
  const nameError = getTouchedFieldError(touched, errors, 'name');
  const customIdError = getTouchedFieldError(touched, errors, 'customId');

  return (
    <Drawer
      open={open}
      drawerWidth="md"
      onOpenChange={nextOpen => {
        if (!nextOpen) onClose();
      }}
      header={{
        title: 'Add New Parent Company',
        description: 'Create a parent company to group related advertisers.',
        onClose,
      }}
      actions={[
        {
          children: 'Cancel',
          variant: 'secondary',
          onClick: onClose,
        },
        {
          children: 'Add Parent Company',
          variant: 'primary',
          type: 'submit',
          form: FORM_ID,
          disabled: !dirty || !!errors.name,
        },
      ]}
    >
      <form id={FORM_ID} onSubmit={handleSubmit} className={styles.form}>
        <TextField
          data-testid="name"
          id="name"
          name="name"
          value={values.name}
          onChange={handleChange}
          placeholder="Enter name"
          label={{ label: 'Name', required: true }}
          validationState={nameError ? 'error' : 'none'}
          helperText={nameError}
        />
        <TextField
          data-testid="customId"
          id="customId"
          name="customId"
          disabled={!values.customize}
          value={values.customize ? (values.customId as string) : randomId.current || ''}
          onChange={handleChange}
          placeholder="Enter custom ID"
          label={{ label: 'Custom Id', required: values.customize }}
          validationState={customIdError ? 'error' : 'none'}
          helperText={customIdError}
        />
        <div className={styles.toggle_row}>
          <Toggle
            id="customize-radio"
            size="small"
            checked={!!values.customize}
            onCheckedChange={checked => setFieldValue('customize', checked)}
            aria-label="Custom ID"
          />
          <Typography variant="body-medium">Custom ID</Typography>
        </div>
      </form>
    </Drawer>
  );
};

export default AddNewParentDrawer;
