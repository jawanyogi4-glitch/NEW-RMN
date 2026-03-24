import { useFormikContext } from 'formik';
import { carterColors, CarterInput, CarterSelect, Typography } from 'shyftlabs-dsl';
import { useRouter } from 'next/router';
import Field from '@/components/field/field.component';
import { useAdvertiserForDropdown } from '@/contexts/advertiser/advertiser.hook';
import styles from '../styles/campaign-form.module.scss';
import { CampaignFormInput } from '../../helpers/campaign-form.type';

const CampaignForm: React.FC = () => {
  const { isLoading, advertiserList, handleScroll, handleSearch, totalCount } = useAdvertiserForDropdown();
  const { query } = useRouter();
  const isEditCampaign = !!query?.campaignId;

  const { touched, errors, values, setFieldValue, handleChange } = useFormikContext<CampaignFormInput>();

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <div className={styles.title_container}>
          <Typography variant="body-large-semibold" color={carterColors['text-900']}>
            Campaign Name
          </Typography>
          <Typography>Assign a unique name to this new campaign for your eyes only</Typography>
        </div>
        <div className={styles.fields_container}>
          <Field label="Campaign Name" required errorMessage={touched.name && errors.name} fullWidth>
            <CarterInput
              id="name"
              value={values.name}
              onChange={handleChange}
              placeholder="Enter a name for your Campaign"
              data-testid="campaign-name-input"
            />
          </Field>
        </div>
      </div>
      <div className={styles.card}>
        <div className={styles.title_container}>
          <Typography variant="body-large-semibold" color={carterColors['text-900']}>
            Campaign Details
          </Typography>
          <Typography>Assign an Advertiser and review the Owner of this campaign</Typography>
        </div>
        <div className={styles.fields_container}>
          <Field label="Select Advertiser" required errorMessage={errors.advertiserId} fullWidth>
            <CarterSelect
              value={values.advertiserId}
              isLoading={isLoading}
              options={advertiserList}
              width="100%"
              onLoadMore={handleScroll}
              disabled={isEditCampaign}
              onSearch={(text: string) => {
                handleSearch(text);
                setFieldValue('advertiserId', '');
              }}
              onChange={({ target }) => setFieldValue('advertiserId', target.value)}
              hasMore={totalCount > advertiserList.length}
              placeholder="Select an Advertiser from the list"
              fallbackLabel={values.advertiserName}
              trimLabelLength={90}
              maxLength='256'
            />
          </Field>
          <Field label="Owner" fullWidth>
            <CarterInput value={values.ownerName} disabled />
          </Field>
        </div>
      </div>
    </div>
  );
};

export default CampaignForm;
