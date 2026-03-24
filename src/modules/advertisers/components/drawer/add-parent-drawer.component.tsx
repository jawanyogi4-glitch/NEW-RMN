import { useFormik } from 'formik';
import { useEffect, useMemo, useRef } from 'react';
import { CarterInput, Button as CarterButton, CarterSwitch, Typography } from 'shyftlabs-dsl';
import { ParentCompanyInput } from 'types';
import { CloseIcon } from '@/lib/icons';
import { addParentCompanySchema } from '@/common/schemas/advertiser-schema.yup';
import ParentCompanyService from '@/services/parent-company/parent-company.service';
import { showAlert } from '@/redux/actions';
import styles from './add-parent-drawer.module.scss';

interface IAddNewParentDrawer {
  title: string;
  onClose: () => void;
  onCreate: () => void;
}

type ParentCompanyFormInput = ParentCompanyInput & { customize?: boolean };

const AddNewParentDrawer = (props: IAddNewParentDrawer) => {
  const { title, onClose, onCreate } = props;
  const parentCompanyService = useMemo(() => new ParentCompanyService(), []);
  const randomId = useRef<string>();

  useEffect(() => {
    randomId.current = (
      Math.random().toString(36).substring(2, 6) + Math.floor(1000 + Math.random() * 9000)
    ).toUpperCase();
  }, []);

  const ParentCompanyForm = useFormik<ParentCompanyFormInput>({
    initialValues: {
      name: '',
      customId: randomId.current,
      customize: false,
    },
    validateOnChange: true,
    validationSchema: addParentCompanySchema,
    onSubmit: async formValues => {
      const { customize, ...rest } = formValues;
      const parentCompany = { ...rest, ...(!customize && { customId: randomId.current }) };
      const res = await parentCompanyService.createParentCompany({ parentCompany });
      if (res.data?.createParentCompany?.id) {
        showAlert({ title: 'Parent company successfully created!', variant: 'success' });
        onCreate();
      } else {
        showAlert({ title: `Error: ${res.errors}`, variant: 'danger' });
      }
    },
  });

  const { errors, touched, values, dirty, handleChange, setFieldValue, handleSubmit } = ParentCompanyForm;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <Typography variant="subtitle-semibold">{title}</Typography>
        <CloseIcon onClick={onClose} />
      </div>
      <form onSubmit={handleSubmit} className={styles.form}>
        <div className={styles.card}>
          <div className={styles.input_field}>
            <CarterInput
              data-testid="name"
              id="name"
              type="text"
              error={Boolean(touched.name && !!errors.name)}
              labelProps={{
                label: 'Name',
              }}
              placeholder=""
              name="name"
              errorMessage={touched.name && !!errors.name ? errors.name : ''}
              value={values.name}
              onChange={handleChange}
            />
          </div>
          <div className={styles.input_field}>
            <CarterInput
              data-testid="customId"
              id="customId"
              name="customId"
              type="text"
              labelProps={{
                label: 'Custom Id (optional)',
              }}
              placeholder=""
              disabled={!values.customize}
              value={values.customize ? (values.customId as string) : randomId.current}
              onChange={handleChange}
            />
          </div>
          <div className={styles.input_field}>
            <CarterSwitch
              id="customize-radio"
              label="Custom ID"
              variant="DEFAULT"
              checked={values.customize}
              onChange={({ target }) => {
                setFieldValue('customize', target.checked);
              }}
              filled={false}
            />
          </div>
        </div>
        <div className={styles.button_container}>
          <CarterButton label="Cancel" type="button" variant="text-only" onClick={onClose} />
          <CarterButton disabled={!errors && !dirty} label="Add Parent Company" variant="primary" type="submit" />
        </div>
      </form>
    </div>
  );
};

export default AddNewParentDrawer;
