import React from 'react';
import { CarterRadioGroup, TabularAutocomplete, createColumnHelper } from 'shyftlabs-dsl';
import { BookUser } from '@/lib/icons/index';
import Field from '@/components/field/field.component';
import FormHeaderSnippet from '@/modules/campaign-forms/ad-item/component/sections/common/form-header-snippet.component';
import styles from '../../../styles/cohort-form.module.scss';

interface AccessPermissionsSectionProps {
  isOpenToAll: boolean;
  advertiserList: any[];
  selectedAdvertisers: any[];
  isLoading: boolean;
  hasNextPage: boolean;
  advertiserError?: string;
  touched?: boolean;
  onAccessChange: (value: boolean) => void;
  onAdvertiserSelect: (advertisers: any[]) => void;
  onScroll: () => void;
  onSearch: (searchString: string) => void;
  setLoadAdvertisersData: (load: boolean) => void;
}

const userAccessTypes = [
  {
    label: 'Allow access to all Advertisers',
    value: true,
  },
  {
    label: 'Limit access to specific Advertisers',
    value: false,
  },
];

const columnHelper = createColumnHelper<any>();
const columns = [
  columnHelper.accessor('name', {
    header: 'Advertiser Name',
    cell: info => info.getValue(),
  }),
];

export const AccessPermissionsSection: React.FC<AccessPermissionsSectionProps> = ({
  isOpenToAll,
  advertiserList,
  selectedAdvertisers,
  isLoading,
  hasNextPage,
  advertiserError,
  touched,
  onAccessChange,
  onAdvertiserSelect,
  onScroll,
  onSearch,
  setLoadAdvertisersData,
}) => {
  return (
    <section className={styles.section}>
      <FormHeaderSnippet
        icon={<BookUser size={20} />}
        title="Access and Permissions"
        subTitle="Control which advertisers can access this audience"
        borderBottom
        noPadding={false}
      />
      <Field
        label="Limiting Access *"
        moreInfo="Will this audience be accessed and used for targeting by all advertisers or only specific ones?"
        className={styles.source_container}
      >
        <CarterRadioGroup
          data-testid="advertiser-radio"
          options={userAccessTypes}
          value={isOpenToAll}
          radioFirst
          onValueChange={newValue => {
            onAccessChange(newValue);
            if (newValue === false) {
              setLoadAdvertisersData(true);
            }
          }}
          className={styles.radio_container}
        />
        <div className={styles.bottom_section}>
          {!isOpenToAll && (
            <TabularAutocomplete
              testId="advertiser-list"
              options={advertiserList}
              showHeader={false}
              columns={columns}
              loading={isLoading}
              hasNextPage={hasNextPage}
              onScroll={onScroll}
              handleSearch={onSearch}
              selectedOptions={selectedAdvertisers}
              onSelectionChange={onAdvertiserSelect}
              mode="multiple"
              enableRowSelection
              inputProps={{
                placeholder: 'Search advertisers',
              }}
            />
          )}
          {touched && advertiserError && <p className={styles.error_message}>{advertiserError}</p>}
        </div>
      </Field>
    </section>
  );
};
