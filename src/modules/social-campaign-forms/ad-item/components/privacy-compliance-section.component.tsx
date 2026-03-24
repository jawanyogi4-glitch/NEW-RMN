import { ShieldCheck } from 'lucide-react';
import FormHeaderSnippet from '@/modules/campaign-forms/ad-item/component/sections/common/form-header-snippet.component';
import styles from '../styles/privacy-compliance-section.module.scss';

interface PrivacyComplianceSectionProps {
  isViewMode?: boolean;
}

const PrivacyComplianceSection: React.FC<PrivacyComplianceSectionProps> = ({}) => {
  return (
    <div className={styles.container}>
      <div className={styles.sub_container}>
        <FormHeaderSnippet
          icon={<ShieldCheck />}
          title="Privacy & Compliance"
          subTitle="Regulatory compliance checks to ensure the platform respects user privacy signals passed in the bid request"
        />
        <div className={styles.placement_wrapper}>
          <div className={styles.privacy_info}>
            <p>
              Carter respects all privacy preferences and consent signals, including location privacy requirements, GDPR
              and CCPA opt-outs.
            </p>
          </div>
        </div>
        {/* <div className={styles.fields_wrapper}> */}
        {/* <PrivacyComplianceCheckboxField
              label="Requires Precise Geolocation"
              checked={!!values.requiresPreciseGeo}
              disabled={isViewMode}
              helpText="Enable if ad requires GPS-level location (TCF Purpose 10). Most ads use IP-based coarse location."
              onChange={checked => handleCheckboxChange('requiresPreciseGeo', checked)}
            />

            <PrivacyComplianceCheckboxField
              label="Respects US Privacy Optout"
              checked={!!values.respectsUsPrivacyOptout}
              disabled={isViewMode}
              helpText="Enable if ad respects US Privacy (CCPA) opt-out signals. Recommended for all ads."
              warningMessage={
                values.respectsUsPrivacyOptout
                  ? undefined
                  : 'This ad will be filtered out for users who opt out of data sale (CCPA). Only disable if ad does not involve data sale/sharing.'
              }
              onChange={checked => handleCheckboxChange('respectsUsPrivacyOptout', checked)}
            /> */}

        {/* </div> */}
      </div>
    </div>
  );
};

export default PrivacyComplianceSection;
