import { ActivityLog, ActivityType } from 'types';
import { ColumnDef, createColumnHelper, Typography } from 'shyftlabs-dsl';
import startCase from 'lodash/startCase';
import ROUTES from '@/common/routes';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { DATE_FORMAT } from '@/common/constants';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import { LabelToolTip } from '@/components/tooltip';
import ActivityTypeItem from '../component/tabs/activity-log/activity-type-item.component';
import ActivityChangesItem from '../component/tabs/activity-log/activity-changes-item.component';

type ChangeEntry = {
  oldValue: any;
  newValue: any;
};

type DataEntry = {
  [key: string]: ChangeEntry;
};

type NewValuesResult = {
  [key: string]: any;
};

export const getChangeObjectActivity = (data: DataEntry[] = []): NewValuesResult => {
  const result: NewValuesResult = {};
  data.forEach(item => {
    // Get the key and its corresponding value object
    const [key, valueObj] = Object.entries(item)[0];
    // Extract the new value and assign it to the result object
    result[key] = valueObj.newValue;
  });
  return result;
};

export const getChangeObjectActivityWithOldValue = (data: DataEntry[]): DataEntry => {
  const result: NewValuesResult = {};
  data.forEach(item => {
    // Get the key and its corresponding value object
    const [key, valueObj] = Object.entries(item)[0];
    // Extract the new value and assign it to the result object
    result[key] = valueObj;
  });
  return result;
};

export const getActivityValue = (item: any[] | string | boolean) => {
  if (Array.isArray(item)) {
    const isStringArr = item.every(val => typeof val === 'string' || typeof val === 'number');
    if (isStringArr) {
      return item.map(val => `${val}`).join(', ');
    }
    return item.map(val => val.name || val.value).join(', ');
  }
  if (['string', 'number'].includes(typeof item)) {
    return `${item}`;
  }
  return item ? 'true' : 'false';
};

export const getActivityUrl = (activity: ActivityLog) => {
  const isCampaignActivity = [
    ActivityType.AddCampaign,
    ActivityType.EditCampaign,
    ActivityType.CampaignApproved,
    ActivityType.CampaignDenied,
  ].includes(activity.activityType);
  if (isCampaignActivity) {
    return `${ROUTES.CAMPAIGN.BASE}/${activity.campaignId}`;
  }
  const isAdItemActivity = [ActivityType.AddAdItem, ActivityType.EditAdItem].includes(activity.activityType);
  if (isAdItemActivity) {
    return `${ROUTES.AD_ITEM.BASE}/${activity.adItemId}`;
  }
  const isCreativeActivity = [ActivityType.AddCreative, ActivityType.EditCreative].includes(activity.activityType);
  if (isCreativeActivity) {
    return `${ROUTES.AD_ITEM.BASE}/${activity.adItemId}?creativeId=${activity.creativeId}`;
  }
  return '';
};

export const isOOSActivity = (options: { changes?: DataEntry[]; activityType: ActivityType }): boolean => {
  if (options.activityType === ActivityType.EditCreative) {
    const warningChanges = getChangeObjectActivityWithOldValue(options.changes ?? []).warnings;
    return warningChanges?.oldValue || warningChanges?.newValue;
  }
  return false;
};

export const getActivitiesForProductOOS = (dataEntry: DataEntry[]): string[] => {
  const changeObj = getChangeObjectActivityWithOldValue(dataEntry).warnings;
  const changes: string[] = [];
  if (changeObj.newValue && typeof changeObj.newValue === 'string') {
    changes.push(changeObj.newValue);
  }
  if (!changes.length) {
    changes.push('--');
  }
  return changes;
};

type TGetActivityLogColumns = {
  userId?: string;
};

export const getActivityLogColumns = (options: TGetActivityLogColumns) => {
  const { userId } = options;
  const columnHelper = createColumnHelper<ActivityLog>();
  const columns: ColumnDef<ActivityLog, any>[] = [];
  columns.push(
    columnHelper.accessor('createdAt', {
      header: 'Date Time Stamp',
      enableSorting: false,
      cell: ({ getValue }) => <DateTime date={getValue()} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
      size: 120,
    }),
    columnHelper.display({
      header: 'User',
      enableSorting: false,
      cell: ({ row: { original: row } }) => (
        <Typography>
          {row.userName ?? 'System'} {row.userId === userId ? '(You)' : ''}
        </Typography>
      ),
    }),
    columnHelper.display({
      header: 'Activity',
      enableSorting: false,
      cell: ({ row: { original: row } }) => <ActivityTypeItem data={row} />,
      size: 400,
    }),
    columnHelper.display({
      header: 'Changes',
      enableSorting: false,
      cell: ({ row: { original: row } }) => <ActivityChangesItem activity={row} />,
      size: 220,
    }),
  );
  return columns;
};

const keysToDiscard = ['htmlContent', 'templateContent', 'adItemMapping', 'nativeCards'];

const checkHasValue = (value: any) => {
  if (Array.isArray(value)) {
    return value.length > 0;
  }
  return value !== null && value !== undefined;
};

const getActivityText = ({ field, newValue, oldValue }: { field: string; oldValue?: any; newValue?: any }) => {
  const originalValue = getActivityValue(newValue ?? '');
  const isDateField = ['updatedAt', 'createdAt', 'firstApprovalTimestamp', 'endDate', 'startDate'].includes(field);
  // Check if the string value is 'true' or 'false'
  const isBooleanString = originalValue === 'true' || originalValue === 'false';
  const hasOldValue = checkHasValue(oldValue);
  const hasNewValue = checkHasValue(newValue);

  if (!hasOldValue && hasNewValue) {
    // For boolean string values, just show "added" without the value
    if (isBooleanString) {
      return 'added';
    }
    return (
      <>
        {!isDateField ? 'added' : ''}
        {isDateField ? (
          <DateTime date={originalValue} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />
        ) : (
          <LabelToolTip label={` ${originalValue}`} />
        )}
      </>
    );
  }
  if (hasOldValue && !hasNewValue) {
    return `removed ${oldValue}`;
  }
  if (hasOldValue && hasNewValue) {
    // For boolean string values, just show "updated" without "to {value}"
    if (isBooleanString) {
      return 'updated';
    }
    return (
      <>
        {!isDateField ? 'updated to' : ''}
        {isDateField ? (
          <DateTime date={originalValue} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />
        ) : (
          <LabelToolTip label={` ${originalValue}`} />
        )}
      </>
    );
  }
  return '';
};

const creativeActivityTypes = [
  ActivityType.AddCreative,
  ActivityType.EditCreative,
  ActivityType.AddUnifiedCreative,
  ActivityType.EditUnifiedCreative,
];

const adItemActivityTypes = [
  ActivityType.AddAdItem,
  ActivityType.EditAdItem,
  ActivityType.AddUnifiedAdItem,
  ActivityType.EditUnifiedAdItem,
  ActivityType.EditAdItemRequested,
];

const campaignActivityTypes = [
  ActivityType.AddCampaign,
  ActivityType.EditCampaign,
  ActivityType.AddUnifiedCampaign,
  ActivityType.EditUnifiedCampaign,
];

const getFieldLabel = (field: string, activityType: ActivityType): string => {
  if (field === 'id') {
    if (creativeActivityTypes.includes(activityType)) return 'Creative ID';
    if (adItemActivityTypes.includes(activityType)) return 'Ad Item ID';
    if (campaignActivityTypes.includes(activityType)) return 'Campaign ID';
  }
  return startCase(field);
};

export const getActivityChanges = (row: ActivityLog) => {
  const finalChanges: Array<React.ReactNode> = [];

  const changes =
    row.changes?.filter(item =>
      Object.entries(item).some(([itemKey, itemValue]: any) => {
        const isValidKey = !keysToDiscard.includes(itemKey);
        const isValidValues = Boolean(getActivityValue(itemValue?.oldValue) || getActivityValue(itemValue?.newValue));
        return isValidKey && isValidValues;
      }),
    ) ?? [];

  if (isOOSActivity({ changes, activityType: row.activityType })) {
    const warnings = getChangeObjectActivity(changes).warnings;
    if (warnings.length) {
      warnings.split('.').forEach((item: string) => finalChanges.push(<Typography>{item}</Typography>));
    } else {
      finalChanges.push(<Typography>--</Typography>);
    }
  }

  if (row.activityType === ActivityType.SharedWalletTransfer) {
    const changeObj = getChangeObjectActivity(changes);
    const {
      sourceAdItemId = '',
      destAdItemId = '',
      sourceAdItemName = '',
      destAdItemName = '',
      amountTransferred = '',
      sharedWalletId = '',
      walletId = '',
      walletName = '',
      sharedWalletName = '',
    } = changeObj;

    finalChanges.push(
      <Typography>
        <NumericHelper value={amountTransferred} showTooltip />
        {` Amount Transferred from `}
        <LabelToolTip url={`${ROUTES.AD_ITEM.BASE}/${sourceAdItemId}`} label={sourceAdItemName} />
        {` to `}
        <LabelToolTip url={`${ROUTES.AD_ITEM.BASE}/${destAdItemId}`} label={destAdItemName} />
      </Typography>,
      <Typography>
        {`Impacted Shared Wallet `}
        <LabelToolTip
          url={`${ROUTES.WALLET.BASE}/${walletId}?tab=shared+wallet&sharedWalletId=${sharedWalletId}`}
          label={sharedWalletName}
        />
        {' of Wallet-'}
        <LabelToolTip url={`${ROUTES.WALLET.BASE}/${walletId}`} label={walletName} />
      </Typography>,
    );
  }

  if (row.activityType === ActivityType.CampaignApproved) {
    const changeObject = getChangeObjectActivityWithOldValue(changes);
    if (changeObject?.comment) {
      finalChanges.push(
        <Typography>
          Comment Added <Typography trimLength={20}>{changeObject.comment?.newValue}</Typography>
        </Typography>,
      );
    }
    finalChanges.push(
      <Typography>
        Campaign {changeObject.approved?.newValue ? 'Approved' : 'Rejected'} by {changeObject.approverName?.newValue}
      </Typography>,
    );
    if (changeObject.campaignStatus) {
      finalChanges.push(
        <Typography>
          Campaign Status changed from {changeObject.campaignStatus?.oldValue} to{' '}
          {changeObject.campaignStatus?.newValue},
        </Typography>,
      );
    }
  }

  const changesWithValues = changes.filter(item =>
    Object.values(item).every((newItem: any) => {
      if (typeof newItem?.newValue === 'number') {
        return newItem.newValue > 0;
      }
      return true;
    }),
  );

  if (!changesWithValues.length) {
    finalChanges.push(<Typography>--</Typography>);
  }

  if (changesWithValues.length > 0) {
    const changesArr = getChangeObjectActivityWithOldValue(changesWithValues);
    Object.entries(changesArr).forEach(item => {
      const field = item[0];
      const oldValue = item[1].oldValue;
      let newValue = item[1].newValue;
      if (Array.isArray(newValue) && field === 'siteId') {
        newValue = newValue.map(item => item.siteAddress).join(', ');
      }
      finalChanges.push(
        <Typography>
          {getFieldLabel(field, row.activityType)} {getActivityText({ field, oldValue, newValue })}
        </Typography>,
      );
    });
  }

  return finalChanges;
};
