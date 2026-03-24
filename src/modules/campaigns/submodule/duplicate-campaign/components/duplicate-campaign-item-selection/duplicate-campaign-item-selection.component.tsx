import { Button, carterColors, PriorityFilters, SearchInput, Typography } from 'shyftlabs-dsl';
import { useEffect, useState } from 'react';
import { AdItem, CopyAdItemAdvanceInput, Creative, Maybe } from 'types';
import { getStatusWithLiveFilter } from '@/modules/campaign/helpers/campaign-navigation.helper';
import { STATUS_OPTIONS_WITH_LIVE } from '@/common/picker-options';
import InfiniteList from '@/components/infinite-list/infinite-list.component';
import NoDataPlaceholder from '@/components/no-data-placeholder/no-data-placeholder.component';
import { DateUtils } from '@/components/date-picker/helper/date-utils';
import DateTimeParser from '@/lib/date-time-parser';
import useAccount from '@/contexts/account/account-data.hook';
import { ChevronLeftIcon } from '@/lib/icons';
import {
  getDuplicateNameWithSuffix,
  useAdItemListForDuplicateCampaign,
  useCreativeListForDuplicateCampaign,
  useSelectAllForDuplicateCampaign,
} from '../../helper/duplicate-campaign.helper';
import EntityRowSelector from '../../../common/entity-row-selector/entity-row-selector.component';
import DuplicateDialogHeader from '../../../common/duplicate-dialog-header/duplicate-dialog-header.component';
import SelectAllRow from '../../../common/select-all-row/select-all-row.component';
import styles from './duplicate-campaign-item-selection.module.scss';

type TDuplicateCampaignItemSelection = {
  campaignId: string;
  isSameAdvertiser?: boolean;
  counts?: Record<'adItem' | 'creative', number>;
  initialCheckedItems?: Array<CopyAdItemAdvanceInput>;
  handleClose: () => void;
  handleBack: () => void;
  handleNext: (values: CopyAdItemAdvanceInput[]) => void;
};

const DuplicateCampaignItemSelection: React.FC<TDuplicateCampaignItemSelection> = props => {
  const { campaignId, initialCheckedItems = [], isSameAdvertiser, counts, handleBack, handleClose, handleNext } = props;
  const { timeZone } = useAccount();
  const [checkedItems, setCheckedItems] = useState<CopyAdItemAdvanceInput[]>(initialCheckedItems);
  const [selectedAdItem, setSelectedAdItem] = useState<AdItem>();
  const STATUS_OPTIONS = STATUS_OPTIONS_WITH_LIVE.filter(item => item.value !== 'all');

  const selectedCreatives = checkedItems.find(item => item.id === selectedAdItem?.id)?.creatives ?? [];

  const {
    list: adItemList,
    isLoading: isLoadingAdItem,
    handleScroll: handleAdItemScroll,
    handleSearch: handleAdItemSearch,
    handleFilterChange: handleAdItemFilterUpdate,
    totalCount: totalAdItems,
    fetchAllAdItems,
  } = useAdItemListForDuplicateCampaign({
    campaignId,
  });

  const {
    list: creativeList,
    isLoading: isLoadingCreative,
    handleScroll: handleCreativeScroll,
    handleSearch: handleCreativeSearch,
    handleFilterChange: handleCreativeFilterUpdate,
    totalCount: totalCreatives,
    fetchAllCreatives,
  } = useCreativeListForDuplicateCampaign();

  const { handleFetchAllData, ...selectAllStats } = useSelectAllForDuplicateCampaign({
    counts,
    checkedItems,
    campaignId,
  });

  const getAdItemStatePayload = (adItem?: Maybe<AdItem>) => ({
    id: adItem?.id as string,
    name: getDuplicateNameWithSuffix(adItem?.name),
    startDate: adItem?.startDate,
    endDate: DateUtils.isEOD(adItem?.endDate, timeZone)
      ? adItem?.endDate
      : DateTimeParser.utc(adItem?.endDate).add(1, 'second'),
    creatives: [],
  });

  const getCreativeStatePayload = (creative?: Maybe<Creative>) => ({
    id: creative?.id as string,
    name: getDuplicateNameWithSuffix(creative?.name),
  });

  const handleAdItemExpand = (adItem?: Maybe<AdItem>) => {
    if (selectedAdItem?.id !== adItem?.id) {
      setSelectedAdItem(adItem as AdItem);
      handleCreativeFilterUpdate({ adItemIds: adItem?.id ? [adItem?.id] : undefined });
    }
  };

  const handleResetSelection = (type: 'ad-item' | 'creative') => {
    if (type === 'ad-item') {
      setCheckedItems([]);
    } else {
      setCheckedItems(prev =>
        prev.filter(item => item.id !== selectedAdItem?.id).concat(getAdItemStatePayload(selectedAdItem)),
      );
    }
  };

  const onAdItemCheckChange = (adItem: Maybe<AdItem>) => {
    const matchedIndex = checkedItems.findIndex(item => item.id === adItem?.id);
    if (matchedIndex !== -1) {
      setCheckedItems(prev => [...prev.slice(0, matchedIndex), ...prev.slice(matchedIndex + 1)]);
    } else {
      setCheckedItems(prev => prev.concat([getAdItemStatePayload(adItem)]));
    }
  };

  const onCreativeCheckChange = (creative: Maybe<Creative>) => {
    const matchedAdItemIndex = checkedItems.findIndex(item => item.id === selectedAdItem?.id);
    if (matchedAdItemIndex !== -1) {
      // If Ad Item is Already Checked
      let matchedAdItem = checkedItems[matchedAdItemIndex];
      const creativeAlreadySelected = matchedAdItem.creatives?.some(creativeItem => creativeItem.id === creative?.id);
      if (creativeAlreadySelected) {
        matchedAdItem = {
          ...matchedAdItem,
          creatives: matchedAdItem?.creatives?.filter(item => item.id !== creative?.id),
        };
      } else {
        matchedAdItem = {
          ...matchedAdItem,
          creatives: matchedAdItem.creatives?.concat([getCreativeStatePayload(creative)]),
        };
      }
      setCheckedItems(prev => [
        ...prev.slice(0, matchedAdItemIndex),
        matchedAdItem,
        ...prev.slice(matchedAdItemIndex + 1),
      ]);
    } else {
      setCheckedItems(prev =>
        prev.concat([
          {
            ...getAdItemStatePayload(selectedAdItem),
            creatives: [getCreativeStatePayload(creative)],
          },
        ]),
      );
    }
  };

  const handleAdItemCheckAll = async (checked: boolean) => {
    if (checked) {
      const response = await fetchAllAdItems();
      const newCheckedItems: Array<CopyAdItemAdvanceInput> = [];
      response.forEach(item => {
        if (!checkedItems.some(checkedItem => checkedItem.id === item?.id)) {
          newCheckedItems.push(getAdItemStatePayload(item));
        }
      });
      if (newCheckedItems.length) {
        setCheckedItems(prev => prev.concat(newCheckedItems));
      }
    } else {
      handleResetSelection('ad-item');
    }
  };

  const handleCreativeCheckAll = async (checked: boolean) => {
    if (checked) {
      const response = await fetchAllCreatives();
      const selectedCreativeItem = {
        ...getAdItemStatePayload(selectedAdItem),
        creatives: response.map(creative => getCreativeStatePayload(creative)),
      };
      setCheckedItems(prev => prev.filter(item => item.id !== selectedAdItem?.id).concat([selectedCreativeItem]));
    } else {
      handleResetSelection('creative');
    }
  };

  const handleCheckAll = async (checked: boolean) => {
    if (checked) {
      const list = await handleFetchAllData();
      setCheckedItems(list);
    } else {
      setCheckedItems([]);
    }
  };

  useEffect(() => {
    if (!selectedAdItem && adItemList.length && isSameAdvertiser) {
      handleAdItemExpand(adItemList?.[0]);
    }
  }, [adItemList, isSameAdvertiser]);

  return (
    <div className={styles.container}>
      <DuplicateDialogHeader
        icon={<ChevronLeftIcon />}
        onIconClick={handleBack}
        ActionComponent={
          <>
            <Button size="small" variant="tertiary" label="Cancel" onClick={handleClose} />
            <Button
              size="small"
              label="Next"
              disabled={!checkedItems.length}
              onClick={() => handleNext(checkedItems)}
            />
          </>
        }
      />
      {isSameAdvertiser && <SelectAllRow {...selectAllStats} onCheckChange={handleCheckAll} />}
      <div className={styles.sections_wrapper}>
        <div className={styles.ad_item_section}>
          <div className={styles.top_container}>
            <div className={styles.header_container}>
              <Typography variant="body-large-semibold" color={carterColors['text-700']}>
                Ad Items
              </Typography>
              <PriorityFilters
                options={STATUS_OPTIONS}
                mode="single"
                placeholder="Status"
                onChange={item => {
                  handleAdItemFilterUpdate({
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
            <SearchInput placeholder="Search Ad item" onSearch={handleAdItemSearch} />
          </div>
          <SelectAllRow
            checked={checkedItems.length > 0 && checkedItems.length === totalAdItems}
            indeterminate={checkedItems.length > 0 && checkedItems.length !== totalAdItems}
            selected={checkedItems.length}
            found={totalAdItems}
            onCheckChange={handleAdItemCheckAll}
          />
          <InfiniteList
            list={adItemList}
            className={styles.list_container}
            hasNextPage={Number(totalAdItems) > adItemList.length}
            isLoading={isLoadingAdItem}
            handleScroll={handleAdItemScroll}
            FallbackComponent={() => (
              <NoDataPlaceholder
                className={styles.empty_container}
                title="No Ad Items to duplicate"
                description="There are no Ad Items which can be duplicated"
              />
            )}
            renderItem={item => (
              <EntityRowSelector
                key={item?.id}
                status={{ status: item?.status, isLive: item?.isLive }}
                entity={item?.name as string}
                isActive={selectedAdItem === item?.id}
                checked={checkedItems.some(ci => ci.id === item?.id)}
                onCheckChange={() => onAdItemCheckChange(item)}
                {...(isSameAdvertiser && { onExpandClick: () => handleAdItemExpand(item) })}
              />
            )}
          />
        </div>
        {isSameAdvertiser && (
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
              disabled={!selectedAdItem || !totalCreatives}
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
                  description={
                    adItemList.length
                      ? !selectedAdItem
                        ? 'Select Ad Item to view associated creatives'
                        : 'No Creative Found for this Ad Item'
                      : 'No Creative Found for this campaign.'
                  }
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
        )}
      </div>
    </div>
  );
};

export default DuplicateCampaignItemSelection;
