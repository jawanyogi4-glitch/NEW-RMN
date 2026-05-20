import { Shield } from 'lucide-react';
import { carterColors, Typography } from 'shyftlabs-dsl';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
import styles from '../styles/privacy-compliance-section.module.scss';

const PrivacyComplianceSection = () => {
  return (
    <FormCardLayout
      headerProps={{
        title: 'Privacy & Compliance',
        icon: <Shield color={carterColors['green-500']} />,
        iconVariant: 'success',
        subTitle: 'Regulatory compliance is enforced automatically',
      }}
    >
      <div className={styles.banner}>
        <Typography variant="body-regular" color={carterColors['text-900']}>
          Carter respects all privacy preferences and consent signals, including location privacy requirements, GDPR and
          CCPA opt-outs. No additional configuration required.
        </Typography>
      </div>
    </FormCardLayout>
  );
};

export default PrivacyComplianceSection;
