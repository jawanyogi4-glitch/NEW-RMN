import { Button, carterColors, PriorityFilters, SearchInput, Typography } from 'shyftlabs-dsl';
import { useEffect, useState } from 'react';
import { AdItem, CopyCreativeAdvanceInput, Creative, Maybe } from 'types';
import { unionBy } from 'lodash';
import { STATUS_OPTIONS_WITH_LIVE } from '@/common/picker-options';
import { getStatusWithLiveFilter } from '@/modules/campaign/helpers/campaign-navigation.helper';
import {
  getDuplicateNameWithSuffix,
  useCreativeListForDuplicateCampaign,
} from '@/modules/campaigns/submodule/duplicate-campaign/helper/duplicate-campaign.helper';
import NoDataPlaceholder from '@/components/no-data-placeholder/no-data-placeholder.component';
import SelectAllRow from '@/modules/campaigns/submodule/common/select-all-row/select-all-row.component';
import DuplicateDialogHeader from '@/modules/campaigns/submodule/common/duplicate-dialog-header/duplicate-dialog-header.component';
import EntityRowSelector from '@/modules/campaigns/submodule/common/entity-row-selector/entity-row-selector.component';
import InfiniteList from '@/components/infinite-list/infinite-list.component';
import styles from './duplicate-ad-item-selection.module.scss';

type TDuplicateAdItemSelection = {
  adItem?: Maybe<AdItem>;
  adItemId?: string;
  adItemName?: string;
  initialSelection?: Array<CopyCreativeAdvanceInput>;
  handleClose: () => void;
  handleNext: (values: Array<CopyCreativeAdvanceInput>) => void;
};

const DuplicateAdItemSelection: React.FC<TDuplicateAdItemSelection> = props => {
  const { adItem, adItemId, adItemName = '', initialSelection = [], handleClose, handleNext } = props;
  const STATUS_OPTIONS = STATUS_OPTIONS_WITH_LIVE.filter(item => item.value !== 'all');

  const [selectedCreatives, setSelectedCreatives] = useState<Array<CopyCreativeAdvanceInput>>(initialSelection);

  const {
    list: creativeList,
    isLoading: isLoadingCreative,
    handleScroll: handleCreativeScroll,
    handleSearch: handleCreativeSearch,
    handleFilterChange: handleCreativeFilterUpdate,
    totalCount: totalCreatives,
    fetchAllCreatives,
  } = useCreativeListForDuplicateCampaign();

  const getCreativeStatePayload = (creative?: Maybe<Creative>) => ({
    id: creative?.id as string,
    name: getDuplicateNameWithSuffix(creative?.name),
  });

  const onCreativeCheckChange = (creative: Maybe<Creative>) => {
    if (selectedCreatives.some(item => item.id === creative?.id)) {
      setSelectedCreatives(prev => prev.filter(prevItem => prevItem.id !== creative?.id));
    } else {
      setSelectedCreatives(prev => prev.concat(getCreativeStatePayload(creative)));
    }
  };

  const handleCreativeCheckAll = async (checked: boolean) => {
    if (checked) {
      const response = await fetchAllCreatives();
      const formattedCreatives: Array<CopyCreativeAdvanceInput> =
        response.map(item => getCreativeStatePayload(item)) ?? [];
      setSelectedCreatives(prev => unionBy(prev, formattedCreatives, 'id'));
    } else {
      setSelectedCreatives([]);
    }
  };

  useEffect(() => {
    if (adItemId) {
      handleCreativeFilterUpdate({ adItemIds: adItemId ? [adItemId] : undefined });
    }
  }, [adItemId]);

  return (
    <div className={styles.container}>
      <DuplicateDialogHeader
        title="Review & Updated your Ad Item"
        subtitle="Choose Creatives that you'd like to duplicate with this Ad Item."
        ActionComponent={
          <>
            <Button size="small" variant="tertiary" label="Cancel" onClick={handleClose} />
            <Button size="small" label="Next" onClick={() => handleNext(selectedCreatives ?? [])} />
          </>
        }
      />
      <div className={styles.sections_wrapper}>
        <div className={styles.ad_item_section}>
          <div className={styles.top_container}>
            <div className={styles.header_container}>
              <Typography variant="body-large-semibold" color={carterColors['text-700']}>
                Ad Items
              </Typography>
            </div>
          </div>
          <div>
            <EntityRowSelector
              isActive
              hideCheckbox
              status={{ status: adItem?.status, isLive: adItem?.isLive }}
              entity={adItemName}
              onExpandClick={() => {}}
            />
          </div>
        </div>
        <div className={styles.creative_section}>
          <div className={styles.top_container}>
            <div className={styles.header_container}>
              <Typography variant="body-large-semibold" color={carterColors['text-700']}>
                Creatives
              </Typography>
              <PriorityFilters
                options={STATUS_OPTIONS}
                mode="single"
                placeholder="Status"
                onChange={item => {
                  handleCreativeFilterUpdate({
                    ...(item?.value
                      ? getStatusWithLiveFilter(item?.value as any)
                      : {
                          statuses: undefined,
                          isLive: undefined,
                        }),
                  });
                }}
              />
            </div>
            <SearchInput placeholder="Search Creative" onSearch={handleCreativeSearch} />
          </div>
          <SelectAllRow
            disabled={!totalCreatives}
            found={Number(totalCreatives)}
            selected={selectedCreatives.length}
            checked={selectedCreatives.length > 0 && selectedCreatives.length === totalCreatives}
            indeterminate={selectedCreatives.length > 0 && selectedCreatives.length !== totalCreatives}
            onCheckChange={handleCreativeCheckAll}
          />
          <InfiniteList
            list={creativeList}
            isLoading={isLoadingCreative}
            className={styles.list_container}
            hasNextPage={Number(totalCreatives) > creativeList.length}
            handleScroll={handleCreativeScroll}
            FallbackComponent={() => (
              <NoDataPlaceholder
                className={styles.empty_container}
                title="No Creative(s)"
                description={'No Creative Found for this Ad Item'}
              />
            )}
            renderItem={item => (
              <EntityRowSelector
                entity={item?.name as string}
                status={{ status: item?.status, isLive: item?.isLive }}
                checked={selectedCreatives.some(creative => creative.id === item?.id)}
                onCheckChange={() => onCreativeCheckChange(item)}
              />
            )}
          />
        </div>
      </div>
    </div>
  );
};

export default DuplicateAdItemSelection;
