import { CarterInput, CarterMultiSelect, CarterSelect, Typography } from 'shyftlabs-dsl';
import { StatusType } from 'types';
import { useFormikContext } from 'formik';
import { useRouter } from 'next/router';
import { BookUser } from '@/lib/icons';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
import Field from '@/components/field/field.component';
import { useUserListForDropdown } from '@/contexts/user-data/user-list.hook';
import { toTitleCase } from '@/common/helpers';
import { UserDropDownItem } from '@/types/users';
import { useUnifiedAdvertiserForDropdown } from '../../../../helper/use-unified-advertiser.hook';
import { UnifiedCampaignFormInput } from '../../../../helper/campaign-form.type';
import { useSocialCampaignFormStatus } from '../../../../context/campaign-status.provider';
import styles from './unified-basic-details.module.scss';

const UnifiedBasicDetailsForm = () => {
  const { query } = useRouter();
  const isEditCampaign = !!query?.campaignId;

  const { isViewMode } = useSocialCampaignFormStatus();

  const { isLoading, unifiedAdvertiserList, handleScroll, handleSearch, totalCount } = useUnifiedAdvertiserForDropdown({
    filters: {
      status: StatusType.Active,
    },
  });

  const { touched, errors, values, setValues, setFieldValue, handleChange } =
    useFormikContext<UnifiedCampaignFormInput>();

  const {
    isLoading: isUserLoading,
    userList,
    handleScroll: handleUserScroll,
    handleSearch: handleUserSearch,
    handleFilterChange: handleUserFilterChange,
  } = useUserListForDropdown();

  return (
    <FormCardLayout
      headerProps={{
        title: 'Basic Details',
        subTitle: 'Name the campaign and assign ownership for tracking',
        icon: <BookUser />,
      }}
    >
      <div className={styles.container}>
        <div className={styles.row_wrapper}>
          <Field label="Campaign Name" fullWidth required errorMessage={touched.name && errors.name}>
            <CarterInput
              id="name"
              value={values.name}
              onChange={handleChange}
              placeholder="Enter a name for your Campaign"
            />
          </Field>
          <Field
            label="Select Advertiser"
            fullWidth
            required
            errorMessage={errors.brandId}
            footerNote="The brand or company this campaign runs for"
          >
            <CarterSelect
              value={values.brandId}
              isLoading={isLoading}
              options={unifiedAdvertiserList}
              width="100%"
              onLoadMore={handleScroll}
              disabled={isEditCampaign}
              onSearch={text => {
                setFieldValue('brandId', '');
                handleSearch(text);
              }}
              onChange={({ target }) => {
                setValues(prev => ({ ...prev, brandId: target.value, wallet: undefined }));
                if (target.value) {
                  handleUserFilterChange({ advertiserId: target.value });
                }
              }}
              hasMore={totalCount > unifiedAdvertiserList?.length}
              placeholder="Select Advertiser from the list"
              fallbackLabel={values.brandName}
              trimLabelLength={90}
            />
          </Field>
        </div>

        <div className={styles.row_wrapper}>
          <Field label="Owners Name" required fullWidth>
            <CarterInput value={values.ownerName} disabled />
          </Field>
          <Field label="User Type" required fullWidth>
            <CarterInput value={toTitleCase(values.userType as string)} disabled />
          </Field>
        </div>

        <div className={styles.row_wrapper}>
          <Field
            label="Media Plan ID"
            fullWidth
            footerNote="Ties this campaign to an existing media plan for reporting"
          >
            <CarterInput
              value={values.mediaPlanId}
              placeholder="Enter custom ID"
              id="mediaPlanId"
              onChange={handleChange}
            />
          </Field>
          <Field
            label="Campaign Managers"
            fullWidth
            moreInfo="Add teammates who can edit, approve, and manage the campaign."
            footerNote="Other users who can edit and manage this campaign"
          >
            <CarterMultiSelect
              options={userList}
              value={values.managers}
              disabled={!values.brandId}
              loading={isUserLoading}
              hideInput={isViewMode}
              handleSearch={handleUserSearch}
              handleScroll={handleUserScroll}
              filterOptions={option => option}
              placeholder="Select Manager"
              isOptionEqualToValue={(opt, val) => opt.value === val.value}
              renderItem={(item: UserDropDownItem) => <Typography trimLength={30}>{item.label}</Typography>}
              onChange={(_e, selected) => setFieldValue('managers', selected)}
            />
          </Field>
        </div>
      </div>
    </FormCardLayout>
  );
};

export default UnifiedBasicDetailsForm;
