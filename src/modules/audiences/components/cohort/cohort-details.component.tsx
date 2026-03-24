import React, { useMemo } from 'react';
import { useRouter } from 'next/router';
import Button from '@/components/button/button.component';
import { InputLabel, Chip } from '@/lib/material-ui';
import { isValidAssetURL, parseFileName } from '@/common/helpers';
import { CloseIcon, FileIcon, DownloadIcon, InfoIcon, PenLineIcon } from '@/lib/icons';
import styles from '@/modules/audiences/styles/cohort-details.module.scss';
import useUser from '@/contexts/user-data/user-data.hook';
import AudienceService from '@/services/audience/audience.service';
import ROUTES from '@/common/routes';

type CohortType = {
  id: number;
  name: string;
  cohortId: string;
  status: string;
  advertiserList: any[];
  detailLabel: string;
  description: string;
  uploadedFileUrl: string;
  dateAdded: string;
};

type CohortDetailsProps = {
  selectedCohortData: CohortType | null;
  onClose: () => void;
};

const CohortDetails: React.FC<CohortDetailsProps> = ({ selectedCohortData, onClose }) => {
  // Split cohortDetails into an array of lines based on the '-' character
  const { permission } = useUser();
  const hasAudienceEditAccess = permission?.AUDIENCE_KEYS_VALUES.fullAccess;
  const cohortDetailLines = selectedCohortData?.description.split('\n');

  const router = useRouter();
  const parsedFileName = parseFileName(selectedCohortData?.uploadedFileUrl || 'No File Added');
  const isValidUrl = isValidAssetURL(selectedCohortData?.uploadedFileUrl);

  const audienceService = useMemo(() => new AudienceService(), []);
  const getDownloadFile = () => {
    audienceService.triggerDownloadBySignedURL({ fileId: selectedCohortData?.uploadedFileUrl as string });
  };

  return (
    <div className={styles.drawerContent}>
      {/* Header */}
      <div className={styles.header}>
        <p>Cohort Details</p>
        <Button
          data-testid="close-button"
          type="button"
          title=""
          IconComponent={() => <CloseIcon size={18} className={styles.xIcon} />}
          onClick={onClose}
        />
      </div>
      {/* Cohort Name */}
      <div className={styles.cohortName}>
        <InputLabel className={styles.form_label} shrink>
          Cohort Name
        </InputLabel>
        <p>{selectedCohortData?.name}</p>
      </div>
      {/* Advertiser Access */}
      <div className={styles.advertiserAccess}>
        <InputLabel className={styles.form_label} shrink>
          Advertiser Access
        </InputLabel>
        <div className={styles.chipContainer}>
          {selectedCohortData?.advertiserList !== null ? (
            selectedCohortData?.advertiserList.map(advertiser => (
              <Chip
                key={advertiser.id}
                label={advertiser.advertiserName}
                className={styles.customChip} // Apply custom class for Chip
              />
            ))
          ) : (
            <p>All</p> // Apply custom class for Chip
          )}
        </div>
      </div>
      {/* File Upload */}
      <div className={styles.fileSection}>
        <div className={styles.fileUpload}>
          <InputLabel className={styles.form_label} shrink>
            Customer Detail File
          </InputLabel>
        </div>
        <div className={styles.fileDetails}>
          <FileIcon />
          <p>{parsedFileName}</p>
          {isValidUrl ? (
            <DownloadIcon className={styles.downloadIcon} onClick={getDownloadFile} />
          ) : (
            <span title="Invalid File URL">
              <InfoIcon className={styles.downloadIcon} />
            </span>
          )}
        </div>
      </div>
      {/* Description */}
      <div className={styles.cohortDetails}>
        <InputLabel className={styles.form_label} shrink>
          Description
        </InputLabel>
        {/* Map over cohortDetailLines and render each line as a separate <p> element */}
        {cohortDetailLines?.map((line, index) => <p key={index}>{line}</p>) ?? <p>No cohort details available</p>}
      </div>
      <div className={styles.divider}>
        <hr />
      </div>
      {/* Buttons */}
      {hasAudienceEditAccess && (
        <div className={styles.buttons}>
          <div className={styles.buttonContainer}>
            <Button
              className={`${styles.addEditBtn} ${styles.primaryButton}`}
              onClick={() => router.push(`${ROUTES.AUDIENCE.EDIT}/${selectedCohortData?.id}`)}
              IconComponent={PenLineIcon}
              variant="primary"
              title="Edit Cohort"
            />
          </div>
        </div>
      )}
    </div>
  );
};
export default CohortDetails;
