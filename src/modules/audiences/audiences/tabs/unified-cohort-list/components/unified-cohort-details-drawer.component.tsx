import { useMemo } from 'react';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import { Card, Chip, Drawer, FileUploadDropzone, Typography, carterColors } from 'carter-dsl';
import { isValidAssetURL, parseFileName } from '@/common/helpers';
import { PlatformScope } from '@/common/constants';
import ROUTES from '@/common/routes';
import ChannelList from '@/components/channel-list/channel-list.component';
import useUser from '@/contexts/user-data/user-data.hook';
import { CircularProgress } from '@/lib/material-ui';
import AudienceService from '@/services/audience/audience.service';
import styles from './unified-cohort-details-drawer.module.scss';

type UnifiedCohortDetailsDrawerProps = {
  cohortId: string | null;
  /** Editing is blocked while the cohort background job is still in progress. */
  editDisabled?: boolean;
  onClose: () => void;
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

const UnifiedCohortDetailsDrawer = ({ cohortId, editDisabled, onClose }: UnifiedCohortDetailsDrawerProps) => {
  const router = useRouter();
  const { permission } = useUser();
  const hasAudienceEditAccess = Boolean(permission?.AUDIENCE_KEYS_VALUES.fullAccess);
  const audienceService = useMemo(() => new AudienceService(), []);

  const { data, isLoading } = useSWR(cohortId ? { key: 'unified-cohort-details', cohortId } : null, payload =>
    audienceService.getOffsiteCohortById({ id: payload.cohortId }, { silent: true }),
  );

  const cohortName = data?.name ?? '--';
  const description = data?.description ? String(data.description) : '';
  const descriptionLines = description ? description.split('\n') : [];
  const uploadedFileUrl = data?.uploadedFileUrl ?? '';
  const advertisers = data?.advertiserList ?? [];
  const channels = data?.channels ?? [];
  const isOpenToAll = Boolean(data?.isOpenToAll);

  return (
    <Drawer
      open={Boolean(cohortId)}
      drawerWidth="md"
      data-testid="unified-cohort-details-drawer"
      onOpenChange={nextOpen => {
        if (!nextOpen) onClose();
      }}
      header={{
        title: isLoading ? 'Cohort Details' : cohortName,
        description: 'View this unified cohort’s details and targeting access.',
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
                onClick: () =>
                  router.push({
                    pathname: `${ROUTES.AUDIENCE.EDIT}/${cohortId}`,
                    query: { destination: PlatformScope.OffSite },
                  }),
                disabled: isLoading || !cohortId || editDisabled,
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
                Channels
              </Typography>
              <ChannelList
                size="medium"
                channels={channels.map(channel => ({
                  name: channel.name,
                  icon: channel.logoUrl as string,
                }))}
              />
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
                    key={`${advertiser?.id ?? advertiser?.advertiserName}`}
                    label={advertiser?.advertiserName ?? ''}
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

export default UnifiedCohortDetailsDrawer;
