import React, { useEffect } from 'react';
import { SectionCard, RadioGroup, Select } from 'carter-dsl';
import { ShieldCheckIcon, SearchIcon } from '@/lib/icons';
import {
  useCohortAdvertiserSelection,
  type CohortAccessVariant,
  type CohortAdvertiser,
} from './use-cohort-advertiser-selection';

interface CohortAccessPermissionsSectionProps {
  variant: CohortAccessVariant;
  isOpenToAll: boolean;
  selectedAdvertisers: CohortAdvertiser[];
  advertiserError?: string;
  touched?: boolean;
  onAccessChange: (value: boolean) => void;
  onAdvertiserSelect: (advertisers: CohortAdvertiser[]) => void;
}

const USER_ACCESS_TYPES = [
  { label: 'Allow access to all Advertisers', value: 'true' },
  { label: 'Limit access to specific Advertisers', value: 'false' },
];

const toOption = (advertiser: CohortAdvertiser) => ({ value: advertiser.id, label: advertiser.name });

export const CohortAccessPermissionsSection: React.FC<CohortAccessPermissionsSectionProps> = ({
  variant,
  isOpenToAll,
  selectedAdvertisers,
  advertiserError,
  touched,
  onAccessChange,
  onAdvertiserSelect,
}) => {
  const {
    advertiserList,
    isLoading,
    hasNextPage,
    setLoadAdvertisersData,
    handleAdvertiserPagination,
    handleAdvertiserSearch,
  } = useCohortAdvertiserSelection(variant);

  useEffect(() => {
    if (!isOpenToAll) {
      setLoadAdvertisersData(true);
    }
  }, [isOpenToAll, setLoadAdvertisersData]);

  const advertisersById = new Map(
    [...advertiserList, ...selectedAdvertisers].map(advertiser => [advertiser.id, advertiser]),
  );

  const handleAdvertiserChange = (ids: string[]) => {
    onAdvertiserSelect(ids.map(id => advertisersById.get(id)).filter(Boolean) as CohortAdvertiser[]);
  };

  return (
    <SectionCard icon={<ShieldCheckIcon />} label="Access and Permissions">
      <RadioGroup
        options={USER_ACCESS_TYPES}
        name="isOpenToAll"
        label={{
          label: 'Limiting Access',
          required: true,
          tooltip: 'Will this audience be accessed and used for targeting by all advertisers or only specific ones?',
        }}
        fullWidth
        variant="container"
        orientation="horizontal"
        value={String(isOpenToAll)}
        onValueChange={newValue => {
          onAccessChange(newValue === 'true');
        }}
        data-testid="advertiser-radio"
      />

      {!isOpenToAll && (
        <Select
          type="multi"
          data-testid="advertiser-list"
          label={{ label: 'Select Advertisers', required: true }}
          placeholder="Search advertisers"
          leadingIcon={<SearchIcon size={16} />}
          value={selectedAdvertisers.map(advertiser => advertiser.id)}
          knownOptions={selectedAdvertisers.map(toOption)}
          onValueChange={handleAdvertiserChange}
          validationState={touched && advertiserError ? 'error' : 'none'}
          helperText={touched ? advertiserError : undefined}
          // carter-dsl: SelectList conflicts with HTMLInputElement.list on TextFieldProps
          list={
            {
              options: advertiserList.map(toOption),
              totalCount: hasNextPage ? advertiserList.length + 1 : advertiserList.length,
              loading: isLoading,
              onOpen: () => setLoadAdvertisersData(true),
              onSearch: handleAdvertiserSearch,
              onLoadMore: hasNextPage ? handleAdvertiserPagination : undefined,
            } as never
          }
        />
      )}
    </SectionCard>
  );
};
