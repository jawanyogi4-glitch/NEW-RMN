import { carterColors, CarterRadioGroup, Typography } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import { SettingsIcon } from '@/lib/icons';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
import Field from '@/components/field/field.component';
import { BOOLEAN_ENUM } from '@/common/constants';
import { UnifiedCampaignFormInput } from '../../../../helper/campaign-form.type';
import { useSocialCampaignFormStatus } from '../../../../context/campaign-status.provider';
import styles from './unified-campaign-optimization-form.module.scss';

const UnifiedCampaignOptimizationForm = () => {
  const { isViewMode } = useSocialCampaignFormStatus();
  const { values, setValues } = useFormikContext<UnifiedCampaignFormInput>();

  const BOOLEAN_OPTIONS = [
    {
      label: BOOLEAN_ENUM.YES,
      value: BOOLEAN_ENUM.YES,
      note: 'Auto-allocate to best performers',
    },
    {
      label: BOOLEAN_ENUM.NO,
      value: BOOLEAN_ENUM.NO,
      note: 'Keep budget fixed per ad item',
    },
  ];

  return (
    <FormCardLayout
      headerProps={{
        icon: <SettingsIcon color={carterColors['red-700']} />,
        iconVariant: 'danger',
        title: 'Optimization Settings',
        subTitle: 'Control how budget and delivery are managed across ad items',
      }}
    >
      <div className={styles.container}>
        <Field
          label="Optimize among Ad Items"
          fullWidth
          required
          footerNote="When enabled, the system automatically shifts budget toward your best-performing ad items in real time."
        >
          <CarterRadioGroup
            options={BOOLEAN_OPTIONS}
            radioFirst
            value={values.isOptimize ? BOOLEAN_ENUM.YES : BOOLEAN_ENUM.NO}
            disabled={isViewMode}
            renderOption={(item: any) => (
              <div className={styles.radio_wrapper}>
                <Typography variant="body-semibold" color={carterColors['text-900']}>
                  {item.label}
                </Typography>
                <Typography variant="body-regular" color={carterColors['text-600']}>{`- ${item.note}`}</Typography>
              </div>
            )}
            onValueChange={newValue => {
              setValues(prev => ({
                ...prev,
                isOptimize: newValue === BOOLEAN_ENUM.YES,
              }));
            }}
          />
        </Field>
      </div>
    </FormCardLayout>
  );
};

export default UnifiedCampaignOptimizationForm;
