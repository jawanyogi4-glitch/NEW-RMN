import { AdItem, Maybe } from 'types';
import { Chips } from 'shyftlabs-dsl';
import { useMemo } from 'react';
import { sortArrayV2, toTitleCase } from '@/common/helpers';
import { BOOLEAN_ENUM, DATE_FORMAT } from '@/common/constants';
import FieldItem from '@/components/field-item/field-item.component';
import useAccount from '@/contexts/account/account-data.hook';
import { DateUtils } from '@/components/date-picker/helper/date-utils';
import { getAdItemPriority } from '@/modules/ad-item-details/helper/ad-item-details.helper';
import {
  annotateApprovalChanges,
  getChipsStyleForDynamicChanges,
} from '@/modules/change-requests/helpers/change-request.helper';
import useChangeRequestDetailsHelper from '@/modules/change-requests/provider/change-request-details.hook';
import styles from './approval-ad-item-configuration.module.scss';

interface IApprovalAdItemConfiguration {
  adItem?: Maybe<AdItem>;
}

const ApprovalAdItemConfiguration: React.FC<IApprovalAdItemConfiguration> = props => {
  const { adItem } = props;
  const { timeZone } = useAccount();

  const { getItemUpdatedFields, isDynamicApproval } = useChangeRequestDetailsHelper();

  const updatedFields = getItemUpdatedFields(Number(adItem?.id), 'ad-item');

  const configItems = useMemo(() => {
    let items: Array<{ label: string; value: React.ReactNode; updatedValue?: Maybe<string> }> = [];
    const shouldConsiderUpdate = isDynamicApproval && updatedFields !== undefined;

    const platformsMapping = annotateApprovalChanges({
      original: adItem?.platformsMapping ?? [],
      updated: updatedFields?.platformsMapping,
      key: 'id',
      shouldConsiderUpdate,
    });

    const pageTypeMapping = annotateApprovalChanges({
      original: (adItem?.pageType as Array<string>) ?? [],
      updated: updatedFields?.pageType,
      shouldConsiderUpdate,
    });

    const adSizeMapping = annotateApprovalChanges({
      original: (adItem?.adSize as Array<string>) ?? [],
      updated: updatedFields?.adSize,
      shouldConsiderUpdate,
    });

    const adSlotsMapping = annotateApprovalChanges({
      original: adItem?.adSlotsMapping ?? [],
      updated: updatedFields?.adSlotsMapping,
      key: 'id',
      shouldConsiderUpdate,
    });

    const placementsMapping = annotateApprovalChanges({
      original: adItem?.placementsMapping ?? [],
      updated: updatedFields?.placementsMapping,
      key: 'id',
      shouldConsiderUpdate,
    });

    const updatedStartDate = DateUtils.getFormattedDateTime({
      date: updatedFields?.startDate,
      timeZone,
      dateFormat: DATE_FORMAT.MMM_DD_YYYY_HH_MM,
    }).finalDate;
    const updatedEndDate = DateUtils.getFormattedDateTime({
      date: updatedFields?.endDate,
      timeZone,
      roundOff: true,
      dateFormat: DATE_FORMAT.MMM_DD_YYYY_HH_MM,
    }).finalDate;

    items.push(
      { label: 'Ad Item ID', value: adItem?.id },
      { label: 'Ad Item Type', value: toTitleCase(adItem?.type as string) },
      { label: 'Name', value: adItem?.name, updatedValue: updatedFields?.name },
      {
        label: 'Start Date',
        value: DateUtils.getFormattedDateTime({
          date: adItem?.startDate,
          timeZone,
          dateFormat: DATE_FORMAT.MMM_DD_YYYY_HH_MM,
        }).finalDate,
        ...(updatedStartDate && {
          updatedValue: updatedStartDate,
        }),
      },
      {
        label: 'End Date',
        value: DateUtils.getFormattedDateTime({
          date: adItem?.endDate,
          timeZone,
          roundOff: true,
          dateFormat: DATE_FORMAT.MMM_DD_YYYY_HH_MM,
        }).finalDate,
        ...(updatedEndDate && {
          updatedValue: updatedEndDate,
        }),
      },
      {
        label: 'Ad Item Priority',
        value: getAdItemPriority(Number(adItem?.priority)),
        updatedValue: getAdItemPriority(Number(updatedFields?.priority)),
      },
      {
        label: 'Creative Size',
        value: (
          <Chips options={adSizeMapping} getStyle={getChipsStyleForDynamicChanges} getLabel={item => item.label} />
        ),
      },
      {
        label: 'Platform',
        value: (
          <Chips options={platformsMapping} getStyle={getChipsStyleForDynamicChanges} getLabel={item => item.name} />
        ),
      },
      {
        label: 'Page Type',
        value: (
          <Chips getStyle={getChipsStyleForDynamicChanges} getLabel={item => item.label} options={pageTypeMapping} />
        ),
      },
      {
        label: 'Ad Pacing',
        value: toTitleCase(adItem?.pacingWeight as string),
        updatedValue: updatedFields?.pacingWeight ? toTitleCase(updatedFields?.pacingWeight as string) : undefined,
      },
      {
        label: 'Conquest',
        value: adItem?.isConquest ? BOOLEAN_ENUM.YES : BOOLEAN_ENUM.NO,
        updatedValue: updatedFields?.isConquest ? BOOLEAN_ENUM.YES : BOOLEAN_ENUM.NO,
      },
      {
        label: 'Frequency Capping',
        value: adItem?.isFreqCapEnabled ? `Yes, ${adItem?.freqCapPerUser}` : 'No',
        updatedValue: updatedFields?.isFreqCapEnabled ? `Yes, ${updatedFields?.freqCapPerUser}` : 'No',
      },
      {
        label: 'Selected Placements',
        value:
          Number(placementsMapping.length) > 0 ? (
            <Chips
              options={sortArrayV2(placementsMapping, 'name')}
              className={styles.chip_item}
              getStyle={getChipsStyleForDynamicChanges}
              getLabel={item => item.name}
            />
          ) : (
            '--'
          ),
      },
      {
        label: 'Selected Ad Units',
        value:
          Number(adSlotsMapping.length) > 0 ? (
            <Chips
              options={sortArrayV2(adSlotsMapping, 'name')}
              className={styles.chip_item}
              getStyle={getChipsStyleForDynamicChanges}
              getLabel={item => item.name}
            />
          ) : (
            '--'
          ),
      },
      {
        label: 'Custom ID',
        value: adItem?.customId ?? '',
        updatedValue: updatedFields?.customId,
      },
    );
    if (!shouldConsiderUpdate) {
      items = items.map(({ updatedValue: _updatedValue, ...rest }) => rest);
    }
    return items;
  }, [adItem, updatedFields, isDynamicApproval]);

  return (
    <div className={styles.container}>
      {configItems.map(item => (
        <FieldItem {...item} key={item.label} />
      ))}
    </div>
  );
};

export default ApprovalAdItemConfiguration;
