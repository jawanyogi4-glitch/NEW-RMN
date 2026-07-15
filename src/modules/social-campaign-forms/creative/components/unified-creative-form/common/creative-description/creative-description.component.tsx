import { CarterInput, CarterRadioGroup, Typography } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import { NotepadText } from '@/lib/icons';
import FormHeaderSnippet from '@/modules/campaign-forms/ad-item/component/sections/common/form-header-snippet.component';
import Field from '@/components/field/field.component';
import { useCreativeFormContext } from '@/modules/social-campaign-forms/creative/context/creative-form.provider';
import { UnifiedCreativeFormInput } from '@/modules/social-campaign-forms/helpers/creative-form-type';
import { CALL_TO_ACTIONS_OPTIONS } from '@/common/picker-options';
import styles from './creative-description.module.scss';

const BODY_MAX = 125;

const CreativeDescription = () => {
  const { isViewMode } = useCreativeFormContext();
  const { touched, errors, values, setFieldValue, setFieldTouched, handleChange, handleBlur } =
    useFormikContext<UnifiedCreativeFormInput>();

  const bodyLen = (values.body ?? '').length;

  return (
    <div className={styles.container}>
      <FormHeaderSnippet
        title="Ad Description"
        icon={<NotepadText />}
        subTitle="Include a compelling description to enhance your creative ads."
      />
      <div className={styles.body_container}>
        <div className={styles.row_wrapper}>
          <Field label="Heading" required fullWidth errorMessage={touched.headline && errors.headline}>
            <CarterInput
              id="headline"
              name="headline"
              value={values.headline ?? ''}
              onChange={handleChange}
              placeholder="Enter heading"
              disabled={isViewMode}
              width="100%"
            />
          </Field>
          <Field label="Description" fullWidth errorMessage={touched.description && errors.description}>
            <CarterInput
              id="description"
              name="description"
              value={values.description ?? ''}
              onChange={handleChange}
              placeholder="Enter supporting text"
              disabled={isViewMode}
              width="100%"
            />
          </Field>
        </div>

        <div className={styles.row_wrapper}>
          <Field label="CTA Button Name" required fullWidth errorMessage={touched.callToAction && errors.callToAction}>
            <CarterRadioGroup
              disabled={isViewMode}
              options={CALL_TO_ACTIONS_OPTIONS}
              value={values.callToAction}
              radioFirst
              onValueChange={value => setFieldValue('callToAction', value)}
            />
          </Field>
          <Field
            label="Landing Page URL"
            required
            fullWidth
            errorMessage={touched.destinationUrl && errors.destinationUrl}
          >
            <CarterInput
              id="destinationUrl"
              name="destinationUrl"
              value={values.destinationUrl ?? ''}
              onChange={handleChange}
              onFocus={() => setFieldTouched('destinationUrl', true, false)}
              onBlur={handleBlur}
              placeholder="https://"
              disabled={isViewMode}
              width="100%"
            />
          </Field>
        </div>

        <div className={styles.full_width_row}>
          <Field label="Body Text" required fullWidth errorMessage={touched.body && errors.body}>
            <CarterInput
              id="body"
              name="body"
              value={values.body ?? ''}
              onChange={e => {
                const v = e.target.value;
                if (v.length <= BODY_MAX) setFieldValue('body', v);
              }}
              placeholder="Enter body text"
              disabled={isViewMode}
              width="100%"
              maxLength={BODY_MAX}
            />
            <span className={styles.char_limit}>
              <Typography variant="caption-medium" color="#666">
                {bodyLen}/{BODY_MAX} character limit
              </Typography>
            </span>
          </Field>
        </div>
      </div>
    </div>
  );
};

export default CreativeDescription;
