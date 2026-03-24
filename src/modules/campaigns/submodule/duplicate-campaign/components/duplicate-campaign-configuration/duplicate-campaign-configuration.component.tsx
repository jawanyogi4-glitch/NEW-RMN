import { useState } from 'react';
import { Button, carterColors, CarterInput, CarterSelect, Typography } from 'shyftlabs-dsl';
import Field from '@/components/field/field.component';
import { useAdvertiserForDropdown } from '@/contexts/advertiser/advertiser.hook';
import useUser from '@/contexts/user-data/user-data.hook';
import DuplicateDialogHeader from '../../../common/duplicate-dialog-header/duplicate-dialog-header.component';
import styles from './duplicate-campaign-configuration.module.scss';

type TDuplicateCampaignConfiguration = {
  values: {
    name: string;
    advertiserId: string;
    advertiserName?: string;
  };
  handleClose: () => void;
  handleNext: (values: any) => void;
};

const DuplicateCampaignConfiguration: React.FC<TDuplicateCampaignConfiguration> = props => {
  const { values, handleClose, handleNext } = props;
  const { user, isAdvertiser } = useUser();
  const { isLoading, advertiserList, handleScroll, handleSearch, totalCount } = useAdvertiserForDropdown(
    {},
    !isAdvertiser,
  );

  const [configValues, setConfigValues] = useState<typeof values>(values);

  return (
    <div className={styles.container}>
      <DuplicateDialogHeader
        ActionComponent={
          <>
            <Button size="small" variant="tertiary" label="Cancel" onClick={handleClose} />
            <Button
              size="small"
              label="Next"
              disabled={!configValues.name || !configValues.advertiserId}
              onClick={() => handleNext(configValues)}
            />
          </>
        }
      />
      <div className={styles.body_container}>
        <div className={styles.warning_bar}>
          <Typography variant="body-medium" color={carterColors['text-900']}>
            If no changes are made, the previously saved data will be retained.
          </Typography>
        </div>
        <div className={styles.row}>
          <Field label="Campaign Name" required fullWidth>
            <CarterInput
              defaultValue={configValues.name}
              placeholder="Enter Campaign Name"
              maxLength={300}
              onChange={({ target }) => {
                setConfigValues(prev => ({ ...prev, name: target.value }));
              }}
            />
          </Field>
          <Field label="Owner" fullWidth>
            <CarterInput disabled value={`${user?.name ?? ''} (You)`} />
          </Field>
        </div>
        <Field label="Advertiser Name">
          <CarterSelect
            value={configValues.advertiserId}
            isLoading={isLoading}
            options={advertiserList}
            width="100%"
            onLoadMore={handleScroll}
            disabled={isAdvertiser}
            onSearch={(text: string) => {
              handleSearch(text);
              setConfigValues(prev => ({ ...prev, advertiserId: '' }));
            }}
            onChange={({ target }) => {
              setConfigValues(prev => ({ ...prev, advertiserId: target.value }));
            }}
            hasMore={totalCount > advertiserList.length}
            placeholder="Select an Advertiser from the list"
            {...(configValues.advertiserId && { fallbackLabel: configValues.advertiserName })}
            trimLabelLength={90}
            maxLength="256"
          />
        </Field>
      </div>
    </div>
  );
};

export default DuplicateCampaignConfiguration;
