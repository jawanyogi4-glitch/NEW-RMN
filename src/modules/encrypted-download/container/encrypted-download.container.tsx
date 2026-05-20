import { useRouter } from 'next/router';
import { useMemo } from 'react';
import { Button, carterColors, Typography } from 'shyftlabs-dsl';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { NextPageWithLayout } from '@/types/common';
import { CheckCircle2Icon as CheckCircle2 } from '@/lib/icons';
import PageHeader from '@/components/page-header/page-header.component';
import { LabelToolTip } from '@/components/tooltip';
import ROUTES from '@/common/routes';
import EmailService from '@/services/email/email.service';
import { triggerDownloadByURL } from '@/common/helpers';
import styles from '../styles/encrypted-download.module.scss';

const EncryptedDownloadContainer: NextPageWithLayout = () => {
  const router = useRouter();
  const emailService = useMemo(() => new EmailService(), []);

  const handleDownloadClick = async () => {
    const { resourceId, resourceType, sign } = router.query;
    const response = await emailService.generatePreSignedUrlFromLink({
      resourceType: resourceType as string,
      emailSign: encodeURIComponent(sign as string),
      id: resourceId as string,
    });
    if (response?.generatePreSignedUrlFromEmailLink) {
      await triggerDownloadByURL(response.generatePreSignedUrlFromEmailLink);
    }
  };

  return (
    <div className={styles.container}>
      <PageHeader
        title="Download Center"
        ActionComponent={() => <LabelToolTip label="Go To Dashboard" url={ROUTES.DASHBOARD} />}
      />
      <div className={styles.report_container}>
        <CheckCircle2 color={carterColors['green-500']} size={128} />
        <div className={styles.info_container}>
          <Typography variant="body-large-semibold" color={carterColors['text-900']}>
            Your Report is Ready to download.
          </Typography>
          <Typography variant="body-regular" color={carterColors['text-700']}>
            Click the button below to download your report.
          </Typography>
          <Button label="Download Report" onClick={handleDownloadClick} />
        </div>
      </div>
    </div>
  );
};

EncryptedDownloadContainer.getLayout = page => (
  <InternalLayout head={{ title: 'RMN Download Center' }}>{page}</InternalLayout>
);

export default EncryptedDownloadContainer;
