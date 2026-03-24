import { useFormikContext } from 'formik';
import { Button } from 'shyftlabs-dsl';
import { Link2Icon } from 'lucide-react';
// import { useRouter } from 'next/router';
import { DspAccountFormInput } from '../helper/ad-account-form.types';
import styles from '../styles/integrate-ad-account.module.scss';

interface AdAccountFooterProps {
  onClose?: () => void;
  isEditMode?: boolean;
}

const AdAccountFooter: React.FC<AdAccountFooterProps> = ({ onClose, isEditMode }) => {
  const { dirty, submitForm, isValid } = useFormikContext<DspAccountFormInput>();

  return (
    <div className={styles.footer_container}>
      <div className={styles.action}>
        <Button variant="tertiary" label="Close" size="small" type="button" onClick={onClose} />
        <Button
          variant="primary"
          label={isEditMode ? 'Update' : 'Create Integration'}
          size="small"
          icon={<Link2Icon size={16} />}
          iconPosition="left"
          type="button"
          disabled={!isValid || !dirty}
          onClick={submitForm}
        />
      </div>
    </div>
  );
};

export default AdAccountFooter;
