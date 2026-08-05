import { useFormik } from 'formik';
import { useMemo, useState } from 'react';
import { AccountInput } from 'types';
import {
  PageHeader,
  Button,
  Card,
  FileUploadDropzone,
  Typography,
  carterColors,
  type FileUploadItem,
} from 'carter-dsl';
import { RotateCcw, TrashIcon } from '@/lib/icons';
import MediaService from '@/services/media/media.service';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import AccountService from '@/services/account/account.service';
import useAccount from '@/contexts/account/account-data.hook';
import { showAlert, showCarterDialog } from '@/redux/actions';
import { brandingSettingValidationSchema } from '@/common/schemas/account-settings.yup';
import { parseFileName } from '@/common/helpers';
import logger from '@/common/logger';
import useUser from '@/contexts/user-data/user-data.hook';
import { NextPageWithLayout } from '@/types/common';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import styles from './branding-form.module.scss';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB in bytes
const ALLOWED_FILE_TYPES = ['.jpeg', '.jpg', '.png'];

type BrandingFormInput = Pick<AccountInput, 'logoUrl'>;

type LogoFileMeta = {
  name?: string;
  size?: number;
};

const RemoveLogoContent = () => (
  <Typography variant="body-default" color={carterColors['text-primary']}>
    This will remove the current brand logo. You can upload a new one afterward.
  </Typography>
);

const BrandingForm: NextPageWithLayout = () => {
  const { account } = useAccount();
  const { refetchUser, permission } = useUser();
  const canEditLogo = !!permission?.ACCOUNT_SETUP?.fullAccess;
  const mediaService = useMemo(() => new MediaService(), []);
  const accountService = useMemo(() => new AccountService(), []);
  const [logoFileMeta, setLogoFileMeta] = useState<LogoFileMeta>({});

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

  const handleFileUpload = async (files: File[]) => {
    const file = files[0];
    if (!file) {
      return;
    }

    try {
      const fileExtension = /\.([^.]+)$/.exec(file.name.toLowerCase())?.[1];
      const isValidType = ALLOWED_FILE_TYPES.some(type => type.toLowerCase().includes(fileExtension ?? ''));

      if (!isValidType) {
        throw new Error('Please select a valid image file (JPEG or PNG)');
      }

      if (file.size > MAX_FILE_SIZE) {
        throw new Error('File size should be less than 5 MB');
      }

      const response = await mediaService.uploadMedia(file);
      const sanitizedUrl = response?.signedUrl?.split(' ').join('');
      setLogoFileMeta({ name: file.name, size: file.size });
      setFieldValue('logoUrl', sanitizedUrl);
    } catch (error) {
      showAlert({ title: (error as Error).message, variant: 'danger' });
    }
  };

  const handleRemoveLogo = () => {
    showCarterDialog({
      icon: <TrashIcon />,
      title: 'Remove Brand Logo?',
      Content: RemoveLogoContent,
      variant: 'error',
      actions: [
        { id: 'cancel', children: 'Cancel', variant: 'secondary' },
        {
          id: 'confirm-remove',
          children: 'Yes, Remove',
          variant: 'primary',
          color: 'negative',
          onClick: () => {
            setLogoFileMeta({});
            setFieldValue('logoUrl', '');
          },
        },
      ],
    });
  };

  const handleReset = () => {
    setLogoFileMeta({});
    resetForm();
  };

  const logoFiles: FileUploadItem[] = values.logoUrl
    ? [
        {
          id: values.logoUrl,
          url: values.logoUrl,
          name: logoFileMeta.name || parseFileName(values.logoUrl) || 'Brand Logo',
          size: logoFileMeta.size,
          type: logoFileMeta.name || parseFileName(values.logoUrl),
        },
      ]
    : [];

  return (
    <form className={styles.container} onSubmit={handleSubmit}>
      <PageHeader
        title="Branding"
        description="Customize how your brand appears across the platform."
        sticky
        actions={
          canEditLogo && (
            <>
              <Button startIcon={<RotateCcw />} variant="secondary" disabled={!dirty} onClick={handleReset}>
                Reset
              </Button>
              <Button variant="primary" type="submit" disabled={!dirty || !isValid || !values.logoUrl}>
                Save changes
              </Button>
            </>
          )
        }
      />

      <Card className={styles.section_card}>
        <div className={styles.section_header}>
          <Typography variant="body-large" color={carterColors['text-primary']} className={styles.section_title}>
            Brand Logo
          </Typography>
          <Typography variant="label-default" color={carterColors['text-tertiary']}>
            Customize the logo shown across the platform.
          </Typography>
        </div>

        <div className={styles.upload_section}>
          <FileUploadDropzone
            accept={ALLOWED_FILE_TYPES.join(',')}
            files={logoFiles}
            disabled={!canEditLogo}
            displayPreview
            helperText="Recommended dimensions: 24 × 24 px"
            label={{
              label: 'Upload logo',
              description: 'Upload a JPEG or PNG file up to 5 MB in size',
            }}
            onFileSelect={handleFileUpload}
            onRemoveFile={handleRemoveLogo}
          />
        </div>
      </Card>
    </form>
  );
};

BrandingForm.getLayout = page => <InternalLayout head={{ title: 'Branding' }}>{page}</InternalLayout>;

export default BrandingForm;
