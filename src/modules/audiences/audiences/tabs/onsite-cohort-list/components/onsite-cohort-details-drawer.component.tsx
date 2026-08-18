import { useMemo } from 'react';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import { Card, Chip, Drawer, FileUploadDropzone, Typography, carterColors } from 'carter-dsl';
import { isValidAssetURL, parseFileName } from '@/common/helpers';
import ROUTES from '@/common/routes';
import useUser from '@/contexts/user-data/user-data.hook';
import { CircularProgress } from '@/lib/material-ui';
import { AudienceType } from '@/models';
import { getSegmentDetailsById } from '@/services/audience/audience-data-weaver.service';
import AudienceService from '@/services/audience/audience.service';
import styles from './onsite-cohort-details-drawer.module.scss';

type OnsiteCohortDetailsDrawerProps = {
  segmentId: string | null;
  /** Editing is blocked while the cohort execution is still in progress. */
  editDisabled?: boolean;
  onClose: () => void;
};

const TYPE_LABELS: Record<string, string> = {
  [AudienceType.CSV]: 'Static',
  [AudienceType.DYNAMIC]: 'Dynamic',
  [AudienceType.COMBINATION]: 'Combination',
};

const CohortFileField = ({ uploadedFileUrl }: { uploadedFileUrl: string }) => {
  const audienceService = useMemo(() => new AudienceService(), []);
  const canDownload = Boolean(uploadedFileUrl) && isValidAssetURL(uploadedFileUrl);

  if (!uploadedFileUrl) {
    return (
      <Typography variant="body-medium" color={carterColors['text-primary']}>
        No File Added
      </Typography>
    );
  }

  return (
    <FileUploadDropzone
      readOnly
      downloadable={canDownload}
      files={[
        {
          id: uploadedFileUrl,
          name: parseFileName(uploadedFileUrl),
          type: 'csv',
        },
      ]}
      onDownload={canDownload ? file => audienceService.triggerDownloadBySignedURL({ fileId: file.id }) : undefined}
    />
  );
};

const OnsiteCohortDetailsDrawer = ({ segmentId, editDisabled, onClose }: OnsiteCohortDetailsDrawerProps) => {
  const router = useRouter();
  const { user, permission } = useUser();
  const hasAudienceEditAccess = Boolean(permission?.AUDIENCE_KEYS_VALUES.fullAccess);

  const { data, isLoading } = useSWR(
    segmentId && user?.id ? { key: 'onsite-cohort-details', segmentId, userId: user.id } : null,
    payload => getSegmentDetailsById(payload.segmentId, payload.userId, { silent: true }),
  );

  const cohortData = data?.data?.detail;
  const cohortName = cohortData?.segment_name ?? '--';
  const typeLabel = TYPE_LABELS[cohortData?.type] ?? '--';
  const description = cohortData?.description ? String(cohortData.description) : '';
  const descriptionLines = description ? description.split('\n') : [];
  const uploadedFileUrl = cohortData?.uploaded_file_url ?? '';
  const advertisers: Array<{ id?: string | number; name?: string }> = cohortData?.advertiser_list ?? [];
  const isOpenToAll = Boolean(cohortData?.is_open_to_all);

  return (
    <Drawer
      open={Boolean(segmentId)}
      drawerWidth="md"
      data-testid="onsite-cohort-details-drawer"
      onOpenChange={nextOpen => {
        if (!nextOpen) onClose();
      }}
      header={{
        title: isLoading ? 'Cohort Details' : cohortName,
        description: 'View this on-site cohort’s details and targeting access.',
        onClose,
      }}
      actions={
        hasAudienceEditAccess
          ? [
              {
                children: 'Cancel',
                variant: 'secondary',
                onClick: onClose,
              },
              {
                children: 'Edit Cohort',
                variant: 'primary',
                onClick: () => router.push(`${ROUTES.AUDIENCE.EDIT}/${segmentId}`),
                disabled: isLoading || !segmentId || editDisabled,
              },
            ]
          : undefined
      }
    >
      {isLoading ? (
        <div className={styles.loader}>
          <CircularProgress size={32} sx={{ color: carterColors['brand-600'] }} />
        </div>
      ) : (
        <div className={styles.container}>
          <Card className={styles.info_card}>
            <div className={styles.meta_field}>
              <Typography variant="label-small" color={carterColors['text-tertiary']}>
                Cohort Name
              </Typography>
              <Typography variant="body-strong" color={carterColors['text-primary']} truncate>
                {cohortName}
              </Typography>
            </div>
            <div className={styles.meta_field}>
              <Typography variant="label-small" color={carterColors['text-tertiary']}>
                Type
              </Typography>
              <Typography variant="body-strong" color={carterColors['text-primary']}>
                {typeLabel}
              </Typography>
            </div>
          </Card>

          <div className={styles.section}>
            <Typography variant="label-small" color={carterColors['text-tertiary']}>
              Advertiser Access
            </Typography>
            {isOpenToAll || advertisers.length === 0 ? (
              <Typography variant="body-strong" color={carterColors['text-primary']}>
                All
              </Typography>
            ) : (
              <div className={styles.chip_container}>
                {advertisers.map(advertiser => (
                  <Chip
                    key={`${advertiser.id ?? advertiser.name}`}
                    label={advertiser.name ?? ''}
                    intent="neutral"
                    size="small"
                  />
                ))}
              </div>
            )}
          </div>

          <div className={styles.section}>
            <Typography variant="label-small" color={carterColors['text-tertiary']}>
              Customer Detail File
            </Typography>
            <CohortFileField uploadedFileUrl={uploadedFileUrl} />
          </div>

          <div className={styles.section}>
            <Typography variant="label-small" color={carterColors['text-tertiary']}>
              Description
            </Typography>
            {descriptionLines.length > 0 ? (
              descriptionLines.map((line, index) => (
                <Typography key={`${line}-${index}`} variant="body-medium" color={carterColors['text-primary']}>
                  {line}
                </Typography>
              ))
            ) : (
              <Typography variant="body-medium" color={carterColors['text-tertiary']}>
                No cohort details available
              </Typography>
            )}
          </div>
        </div>
      )}
    </Drawer>
  );
};

export default OnsiteCohortDetailsDrawer;
