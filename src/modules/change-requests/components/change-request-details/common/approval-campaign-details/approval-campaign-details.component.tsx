import { carterColors, StatusChip, Typography } from 'shyftlabs-dsl';
import FieldItem from '@/components/field-item/field-item.component';
import useChangeRequestDetailsHelper from '@/modules/change-requests/provider/change-request-details.hook';
import styles from './approval-campaign-details.module.scss';

const ApprovalCampaignDetails: React.FC = () => {
  const { overallStatus, originalRequest: changeRequest } = useChangeRequestDetailsHelper();
  return (
    <div className={styles.container}>
      <Typography variant="body-large-semibold" color={carterColors['text-900']}>
        Campaign
      </Typography>
      <div className={styles.details_container}>
        <FieldItem label="Campaign Id" value={changeRequest?.campaignId} />
        <FieldItem
          label="Name"
          value={
            <Typography variant="body-semibold" color={carterColors['text-900']} trimLength={30}>
              {changeRequest?.campaignName}
            </Typography>
          }
        />
        <FieldItem
          label="Advertiser"
          value={
            <Typography variant="body-semibold" color={carterColors['text-900']} trimLength={30}>
              {changeRequest?.advertiserName}
            </Typography>
          }
        />
        <FieldItem label="Approval Status" value={<StatusChip label={overallStatus as string} />} />
      </div>
    </div>
  );
};

export default ApprovalCampaignDetails;
