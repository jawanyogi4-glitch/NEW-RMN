import { useFormik, FormikTouched } from 'formik';
import { LegacyRef, useEffect, useMemo, useRef, useState } from 'react';
import { carterColors, Typography } from 'shyftlabs-dsl';
import { UploadIcon } from '@/lib/icons';
import MediaService from '@/services/media/media.service';
import { colors } from '@/lib/material-ui/theme';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import AccountService from '@/services/account/account.service';
import useAccount from '@/contexts/account/account-data.hook';
import { showAlert } from '@/redux/actions';
import { brandingSettingValidationSchema } from '@/common/schemas/account-settings.yup';
import logger from '@/common/logger';
import useUser from '@/contexts/user-data/user-data.hook';
import styles from '../styles/branding.module.scss';

import MediaUploadDialog from './media-upload-dialog.component';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB in bytes
const ALLOWED_FILE_TYPES = ['.jpeg', '.png'];
interface IBrandingProps {
  isViewOnly?: boolean;
  formRef?: LegacyRef<HTMLFormElement>;
  onFormStatusChange?: (isDirty: boolean, touchedFields: FormikTouched<any>) => void;
}

const BrandingContainer: React.FC<IBrandingProps> = props => {
  const { isViewOnly, formRef } = props;
  const { refetchUser } = useUser();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaService = useMemo(() => new MediaService(), []);
  const [open, setOpen] = useState(false);
  const [isLogoEditable, setIsLogoEditable] = useState<boolean>(false);

  const accountService = useMemo(() => new AccountService(), []);
  const { account } = useAccount();

  const brandingInitialValues = {
    logoUrl: account?.logoUrl,
    primaryColor: account?.primaryColor ?? colors.primaryDefault,
    secondaryColor: account?.secondaryColor ?? colors.secondaryDefault,
  };

  const { values, dirty, touched, setFieldValue, handleSubmit } = useFormik<any>({
    initialValues: brandingInitialValues,
    enableReinitialize: true,
    validationSchema: brandingSettingValidationSchema,
    onSubmit: async () => {
      const payload = {
        id: account?.id ?? '',
        account: {
          ...values,
          name: account?.name ?? '',
          logoUrl: values.logoUrl,
          timeZoneName: values.timeZoneName ?? account?.timeZoneName,
        },
      };
      try {
        const response = await accountService.updateAccountById(payload as any);
        if (response?.updateAccount?.id) {
          refetchUser();
          showAlert({ title: 'Brand Logo Updated Successfully', variant: AlertVariant.SUCCESS });
        }
      } catch (error) {
        logger.error(error);
        showAlert({ title: 'Failed to update brand logo', variant: 'danger' });
      }
    },
  });

  useEffect(() => {
    props.onFormStatusChange?.(dirty, touched);
  }, [dirty, touched]);

  const handleFileUpload = async (file: File) => {
    try {
      const fileExtension = file.name.toLowerCase().match(/\.([^.]+)$/)?.[1];
      const isValidType = ALLOWED_FILE_TYPES.some(type => type.toLowerCase().includes(fileExtension ?? ''));

      if (!isValidType) {
        throw new Error('Please select a valid image file (JPEG or PNG)');
      }

      if (file.size > MAX_FILE_SIZE) {
        throw new Error('File size should be less than 5 MB');
      }

      const response = await mediaService.uploadMedia(file);
      const sanitizedUrl = response?.signedUrl?.split(' ').join('');
      setFieldValue('logoUrl', sanitizedUrl);
      setOpen(false);
    } catch (error) {
      showAlert({ title: (error as Error).message, variant: 'danger' });
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
  };

  const renderBrandLogoUpload = () => {
    const uploadedFile = values.logoUrl;

    if (uploadedFile) {
      return (
        <div className={styles.fileUpload}>
          <div className={styles.name_input_container}>
            <div className={styles.uploadedFileContainer}>
              <div className={styles.fileActions}>
                <div className={styles.image_container}>
                  <img
                    src={uploadedFile}
                    alt="Brand Logo"
                    className={styles.image}
                    onClick={() => !isViewOnly && setOpen(true)}
                    onMouseEnter={() => {
                      if (!isLogoEditable && !isViewOnly) {
                        setIsLogoEditable(true);
                      }
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className={styles.fileUpload}>
        <div className={styles.name_input_container}>
          <button
            type="button"
            onClick={() => !isViewOnly && setOpen(true)}
            className={styles.uploadContainer}
            disabled={isViewOnly}
          >
            <UploadIcon className={styles.uploadIcon} />
            <span className={styles.fileInputLabel}>Update Logo</span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <form ref={formRef} className={styles.container} onSubmit={handleSubmit}>
      <div>
        <Typography variant="body-regular" color={carterColors['text-900']}>
          Brand Logo
        </Typography>
        <Typography variant="body-regular" color={carterColors['text-600']}>
          Customize brand Logo across the RMN Platform
        </Typography>
      </div>
      <div>
        {renderBrandLogoUpload()}
        <input
          type="file"
          accept={ALLOWED_FILE_TYPES.join(',')}
          disabled={isViewOnly}
          onChange={handleFileChange}
          className={styles.fileInput}
          ref={fileInputRef}
        />
        <MediaUploadDialog
          open={open}
          onClose={() => setOpen(false)}
          onUpload={handleFileUpload}
          aspectRatio="24px x 100px"
        />
        <Typography variant="body-regular" color={carterColors['text-600']}>
          Upload a JPEG or PNG file up to 5 MB in size
        </Typography>
      </div>
    </form>
  );
};

export default BrandingContainer;
