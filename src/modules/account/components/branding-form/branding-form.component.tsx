import { useFormik } from 'formik';
import { useMemo, useRef, useState } from 'react';
import { AccountInput } from 'types';
import { carterColors, Typography, Button } from 'shyftlabs-dsl';
import { RotateCw, UploadIcon } from '@/lib/icons';
import MediaService from '@/services/media/media.service';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import AccountService from '@/services/account/account.service';
import useAccount from '@/contexts/account/account-data.hook';
import { showAlert } from '@/redux/actions';
import { brandingSettingValidationSchema } from '@/common/schemas/account-settings.yup';
import logger from '@/common/logger';
import useUser from '@/contexts/user-data/user-data.hook';
import MediaUploadDialog from './media-upload-dialog/media-upload-dialog.component';
import styles from './branding-form.module.scss';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB in bytes
const ALLOWED_FILE_TYPES = ['.jpeg', '.png'];

type BrandingFormInput = Pick<AccountInput, 'logoUrl'>;

const BrandingForm: React.FC = () => {
  const { account } = useAccount();
  const { refetchUser, permission } = useUser();
  const canEditLogo = !!permission?.ACCOUNT_SETUP?.fullAccess;
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaService = useMemo(() => new MediaService(), []);
  const [open, setOpen] = useState(false);
  const [isLogoHovered, setIsLogoHovered] = useState(false);

  const accountService = useMemo(() => new AccountService(), []);

  const { values, dirty, setFieldValue, handleSubmit, resetForm, isValid } = useFormik<BrandingFormInput>({
    initialValues: {
      logoUrl: account?.logoUrl ?? '',
    },
    enableReinitialize: true,
    validationSchema: brandingSettingValidationSchema,
    onSubmit: async () => {
      if (!canEditLogo) {
        return;
      }

      const payload = {
        id: account?.id ?? '',
        account: {
          ...values,
          name: account?.name ?? '',
          logoUrl: values.logoUrl,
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
    if (values.logoUrl) {
      const isOverlayVisible = canEditLogo && isLogoHovered;

      return (
        <div
          className={styles.logo_preview}
          data-overlay={isOverlayVisible}
          onMouseEnter={() => canEditLogo && setIsLogoHovered(true)}
          onMouseLeave={() => setIsLogoHovered(false)}
        >
          <img src={values.logoUrl} alt="Brand Logo" className={styles.logo_image} />
          {isOverlayVisible && (
            <div className={styles.logo_overlay}>
              <button type="button" className={styles.change_image_button} onClick={() => setOpen(true)}>
                Change Image
              </button>
            </div>
          )}
        </div>
      );
    }

    return (
      <button type="button" onClick={() => setOpen(true)} className={styles.upload_button} disabled={!canEditLogo}>
        <UploadIcon size={18} />
        <span>Update Logo</span>
      </button>
    );
  };

  return (
    <form className={styles.container} onSubmit={handleSubmit}>
      <div className={styles.sticky_header}>
        <Typography variant="body-large-semibold" color={carterColors['text-900']}>
          Branding
        </Typography>
        {canEditLogo && (
          <div className={styles.sticky_header_actions}>
            <Button
              label="Reset"
              icon={<RotateCw />}
              iconPosition="left"
              variant="text-only"
              size="small"
              disabled={!dirty || !canEditLogo}
              onClick={() => resetForm()}
            />
            <Button
              label="Save Changes"
              variant="primary"
              size="small"
              type="submit"
              disabled={!dirty || !isValid || !canEditLogo}
            />
          </div>
        )}
      </div>
      <div className={styles.branding_container}>
        <div>
          <Typography variant="body-regular" color={carterColors['text-900']}>
            Brand Logo
          </Typography>
          <Typography variant="body-regular" color={carterColors['text-600']}>
            Customize brand Logo across the RMN Platform
          </Typography>
        </div>
        <div className={styles.logo_section}>
          {renderBrandLogoUpload()}
          <input
            type="file"
            accept={ALLOWED_FILE_TYPES.join(',')}
            disabled={!canEditLogo}
            onChange={handleFileChange}
            className={styles.file_input}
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
      </div>
    </form>
  );
};

export default BrandingForm;
