import { carterColors, Typography } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
import { UnifiedAdItemFormInput } from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form-types';
import { CopyPlus, CircleAlert, CircleCheck } from '@/lib/icons';
import styles from './unified-ad-item-channel-specific-form.module.scss';

const UnifiedAdItemChannelSpecificForm: React.FC = () => {
  const { values } = useFormikContext<UnifiedAdItemFormInput>();
  const isPlacementSelected = values.inventory?.placements?.length > 0;
  return (
    <FormCardLayout
      headerProps={{
        icon: <CopyPlus color={carterColors['red-500']} />,
        iconVariant: 'danger',
        title: 'Channel-Specific Details',
        subTitle: 'Some channels require additional configuration for selected placements',
      }}
      collapseProps={{
        defaultExpanded: true,
      }}
    >
      <div className={styles.container}>
        {isPlacementSelected ? (
          <CircleCheck color={carterColors['green-500']} />
        ) : (
          <CircleAlert color={carterColors['text-400']} />
        )}
        <Typography
          variant="body-regular"
          color={isPlacementSelected ? carterColors['green-500'] : carterColors['text-400']}
        >
          {isPlacementSelected
            ? 'No Channel specific details required'
            : 'Select placements above to configure channel-specific details'}
        </Typography>
      </div>
    </FormCardLayout>
  );
};

export default UnifiedAdItemChannelSpecificForm;
