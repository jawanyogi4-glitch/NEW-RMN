import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Creative, AdItemTargetingPerformance, BidMultiplierScope, TargetingSourceType } from 'types';
import { Typography, Chip, createColumnHelper, ColumnDef, CarterInput, carterColors } from 'shyftlabs-dsl';
import { getAdItemDynamicApprovalWarningMessage } from '@/modules/campaign-forms/ad-item/helper/ad-item-form.helper';
import { ArrowRightIcon, CircleArrowRight } from '@/lib/icons';
import { closeDialog, showAlert, showDialog } from '@/redux/actions';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { Box } from '@/lib/material-ui';
import TableMoreItem from '@/components/table-more-item/table-more-item.component';
import BidMultiplierService from '@/services/ad-item/bid-multiplier.service';
import { AI_TOOLTIP_TITLE } from '@/common/constants';
import { TitleWithSparkle } from '../../helper/targeting-performance/ad-item-targeting-performance-common.helper';
import {
  BidMultiplierTableRow,
  buildBidMultipliersInput,
  toBidMultiplierTableRows,
  toCreativeBidMultiplierTableRows,
} from '../../helper/bid-multiplier/bid-multiplier-payload.helper';
import {
  getBidMultiplierValidationError,
  isValidBidMultiplierValue,
  normalizeBidMultiplierInput,
} from '../../helper/bid-multiplier/bid-multiplier-validation.helper';
import { BidMultiplierDialogProps, BidMultiplierTargetingEntry } from '../../types/bid-multiplier.types';
import styles from './bid-multiplier-dialog.module.scss';

const EMPTY_SELECTED_ROWS: AdItemTargetingPerformance[] = [];
const EMPTY_TARGETING_ENTRIES: BidMultiplierTargetingEntry[] = [];
const EMPTY_SELECTED_CREATIVES: Creative[] = [];

export const useBidMultiplier = (props: BidMultiplierDialogProps) => {
  const {
    open,
    selectedRows: selectedRowsProp,
    targetingEntries: targetingEntriesProp,
    selectedCreatives: selectedCreativesProp,
    goalBid = 0,
    adItemId,
    scope,
    onSuccess,
    onClose,
  } = props;
  const selectedRows = selectedRowsProp ?? EMPTY_SELECTED_ROWS;
  const targetingEntries = targetingEntriesProp ?? EMPTY_TARGETING_ENTRIES;
  const selectedCreatives = selectedCreativesProp ?? EMPTY_SELECTED_CREATIVES;
  const [isUnifiedMultiplier, setIsUnifiedMultiplier] = useState(false);
  const [unifiedMultiplierValue, setUnifiedMultiplierValue] = useState<number>(1);
  const [unifiedInputValue, setUnifiedInputValue] = useState<string>('1');
  const [tableData, setTableData] = useState<BidMultiplierTableRow[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { bidMultiplierConfig = { minMultiplierValue: 0.5, maxMultiplierValue: 3 } } = useConfigs();
  const { minMultiplierValue, maxMultiplierValue } = bidMultiplierConfig;
  const bidMultiplierService = useMemo(() => new BidMultiplierService(), []);
  const initializedDialogKeyRef = useRef<string>('');

  const dialogSourceKey = useMemo(() => {
    if (selectedCreatives.length) {
      return `creative:${selectedCreatives
        .map(creative => String(creative.id))
        .sort()
        .join(',')}:${goalBid}`;
    }
    if (targetingEntries.length) {
      return `targeting:${targetingEntries
        .map(entry => `${entry.scope}|${entry.row.name?.[0] ?? ''}|${entry.row.categoryId ?? ''}`)
        .sort()
        .join(',')}`;
    }
    if (scope && selectedRows.length) {
      return `targeting-rows:${scope}:${selectedRows
        .map(row => `${row.name?.[0] ?? ''}|${row.categoryId ?? ''}|${(row.creativeIds ?? []).join(',')}`)
        .sort()
        .join(',')}`;
    }
    return '';
  }, [selectedCreatives, targetingEntries, selectedRows, goalBid, scope]);

  useEffect(() => {
    if (!open) {
      initializedDialogKeyRef.current = '';
      setTableData([]);
      setIsUnifiedMultiplier(false);
      setUnifiedMultiplierValue(1);
      setUnifiedInputValue('1');
      return;
    }

    if (!dialogSourceKey || initializedDialogKeyRef.current === dialogSourceKey) {
      return;
    }

    initializedDialogKeyRef.current = dialogSourceKey;

    const transformedData = selectedCreatives.length
      ? toCreativeBidMultiplierTableRows(selectedCreatives, goalBid)
      : targetingEntries.length
      ? targetingEntries.flatMap(entry => toBidMultiplierTableRows([entry.row], entry.scope, goalBid))
      : scope
      ? toBidMultiplierTableRows(selectedRows, scope, goalBid)
      : [];

    setTableData(transformedData);
    setIsUnifiedMultiplier(false);
    const defaultUnified = transformedData[0]?.bidMultiplier ?? 1;
    setUnifiedMultiplierValue(defaultUnified);
    setUnifiedInputValue(String(defaultUnified));
  }, [open, dialogSourceKey, selectedCreatives, targetingEntries, selectedRows, goalBid, scope]);

  const hasChanges = useMemo(() => tableData.some(row => row.bidMultiplier !== row.oldBidMultiplier), [tableData]);

  const calculateUpdatedBid = (goalBid: number, multiplier: number) =>
    Number.parseFloat((goalBid * multiplier).toFixed(2));

  const calculatePercentageChange = (goalBid: number, updatedBid: number) =>
    goalBid > 0 ? Number.parseFloat((((updatedBid - goalBid) / goalBid) * 100).toFixed(2)) : 0;

  const getMultiplierInputError = useCallback(
    (value: string) => {
      if (!normalizeBidMultiplierInput(value)) return undefined;
      return getBidMultiplierValidationError(value, minMultiplierValue, maxMultiplierValue);
    },
    [minMultiplierValue, maxMultiplierValue],
  );

  const unifiedInputError = useMemo(() => {
    if (!isUnifiedMultiplier) return undefined;
    return getMultiplierInputError(unifiedInputValue);
  }, [isUnifiedMultiplier, unifiedInputValue, getMultiplierInputError]);

  const tableInputError = useMemo(() => {
    if (isUnifiedMultiplier) return undefined;
    for (const row of tableData) {
      const rowInputValue = row.inputValue ?? String(row.bidMultiplier);
      const error = getMultiplierInputError(rowInputValue);
      if (error) return error;
    }
    return undefined;
  }, [isUnifiedMultiplier, tableData, getMultiplierInputError]);

  const isTableValid = useMemo(
    () =>
      tableData.length > 0 &&
      tableData.every(row =>
        isValidBidMultiplierValue(row.inputValue ?? String(row.bidMultiplier), minMultiplierValue, maxMultiplierValue),
      ) &&
      (!isUnifiedMultiplier || !unifiedInputError),
    [tableData, isUnifiedMultiplier, unifiedInputError, minMultiplierValue, maxMultiplierValue],
  );

  const renderMultiplierInput = (
    value: string,
    onChange: (value: string) => void,
    error?: string,
    disabled = false,
    className?: string,
    showArrow = true,
  ) => (
    <Box className={`${styles.multiplierInputWrapper} ${className ?? ''}`}>
      <CarterInput
        className={styles.bidMultiplierInput}
        value={value}
        maxLength={3}
        onChange={e => onChange(e.target.value)}
        disabled={disabled}
        error={!!error}
        iconProps={!disabled && showArrow ? { end: [{ icon: <ArrowRightIcon /> }] } : undefined}
      />
    </Box>
  );

  const handleIndividualMultiplierChange = useCallback(
    (rowId: string, value: string) => {
      const multiplierStr = normalizeBidMultiplierInput(value);

      setTableData(prevTableData =>
        prevTableData.map(row => {
          if (row.rowKey !== rowId) return row;
          const multiplier = Number.parseFloat(multiplierStr);
          const updatedRow = { ...row, inputValue: multiplierStr };

          if (isValidBidMultiplierValue(multiplierStr, minMultiplierValue, maxMultiplierValue)) {
            const updatedBid = calculateUpdatedBid(row.goalBid, multiplier);
            return {
              ...updatedRow,
              bidMultiplier: multiplier,
              updatedBid,
              percentageChange: calculatePercentageChange(row.goalBid, updatedBid),
            };
          }
          return updatedRow;
        }),
      );
    },
    [minMultiplierValue, maxMultiplierValue],
  );

  const columnHelper = createColumnHelper<BidMultiplierTableRow>();

  const isTargetingContext = Boolean(scope || targetingEntries.length);

  const showCreativeIdColumn = useMemo(
    () => isTargetingContext && tableData.some(row => (row.sourceRow?.creativeIds ?? []).length > 0),
    [isTargetingContext, tableData],
  );

  const columns: ColumnDef<BidMultiplierTableRow, any>[] = useMemo(() => {
    const baseColumns: ColumnDef<BidMultiplierTableRow, any>[] = [
      columnHelper.accessor('name', {
        header: 'Name',
        enableSorting: false,
        size: 281,
        cell: info => {
          const row = info.row.original;
          const isTargeting = row.entryType === 'targeting';
          const isGenerated = isTargeting && row.sourceRow?.targetingSourceType === TargetingSourceType.Auto;

          if (isTargeting) {
            const toolTipTitle =
              row.scope === BidMultiplierScope.Category ? AI_TOOLTIP_TITLE.PAGE_CATEGORY : AI_TOOLTIP_TITLE.KEYWORD;

            return (
              <TitleWithSparkle name={row.sourceRow?.name} isGenerated={isGenerated} toolTipTitle={toolTipTitle} />
            );
          }

          return (
            <Typography variant="body-regular" trimLength={20}>
              {info.getValue()}
            </Typography>
          );
        },
      }),
      columnHelper.accessor('type', {
        header: 'Type',
        enableSorting: false,
        size: 105,
        cell: info => (
          <Chip
            label={info.getValue()}
            className={info.getValue() === 'Ad item' ? styles.adItemChip : styles.creativeChip}
          />
        ),
      }),
    ];

    if (showCreativeIdColumn) {
      baseColumns.push(
        columnHelper.display({
          id: 'creativeId',
          header: 'Creative ID',
          enableSorting: false,
          size: 145,
          cell: ({ row }) => (
            <TableMoreItem options={(row.original.sourceRow?.creativeIds ?? []).map(item => ({ label: item }))} />
          ),
        }),
      );
    }

    baseColumns.push(
      columnHelper.accessor('goalBid', {
        header: 'Goal Bid',
        enableSorting: false,
        size: 145,
        cell: info => <Typography variant="body-regular">${info.getValue()}</Typography>,
      }),
      columnHelper.accessor('bidMultiplier', {
        header: 'Bid Multiplier',
        enableSorting: false,
        size: 145,
        cell: info => {
          const rowId = info.row.original.rowKey;
          const value = info.getValue();
          const inputValue = info.row.original.inputValue;

          if (isUnifiedMultiplier) {
            return renderMultiplierInput(`${value}X`, () => undefined, undefined, true, undefined, false);
          }

          const rowInputValue = inputValue ?? String(value);
          const rowInputError = getMultiplierInputError(rowInputValue);

          return renderMultiplierInput(
            rowInputValue,
            nextValue => handleIndividualMultiplierChange(rowId, nextValue),
            rowInputError,
            false,
            undefined,
            false,
          );
        },
      }),
      columnHelper.display({
        id: 'updatedBid',
        header: 'Updated Bid',
        enableSorting: false,
        size: 145,
        cell: ({ row }) => {
          const mode =
            row.original.percentageChange > 0 ? 'positive' : row.original.percentageChange < 0 ? 'negative' : '';
          return (
            <Box className={styles.updated_bid_cell}>
              <Typography
                variant="body-semibold"
                color={
                  mode === 'positive'
                    ? carterColors['green-500']
                    : mode === 'negative'
                    ? carterColors['red-500']
                    : carterColors['text-700']
                }
              >
                ${row.original.updatedBid}
              </Typography>
              <Box className={styles.percentage_change} data-mode={mode}>
                <Typography variant="body-medium" color={carterColors['text-700']}>
                  {row.original.percentageChange}%
                </Typography>
                <CircleArrowRight size={16} />
              </Box>
            </Box>
          );
        },
      }),
    );

    return baseColumns;
  }, [showCreativeIdColumn, isUnifiedMultiplier, handleIndividualMultiplierChange, getMultiplierInputError]);

  const handleUnifiedMultiplierChange = (checked: boolean) => {
    setIsUnifiedMultiplier(checked);
    if (checked && unifiedMultiplierValue) {
      setTableData(prev =>
        prev.map(row => {
          const updatedBid = calculateUpdatedBid(row.goalBid, unifiedMultiplierValue);
          return {
            ...row,
            bidMultiplier: unifiedMultiplierValue,
            updatedBid,
            percentageChange: calculatePercentageChange(row.goalBid, updatedBid),
            inputValue: String(unifiedMultiplierValue),
          };
        }),
      );
    }
  };

  const handleUnifiedValueChange = (value: string) => {
    const multiplierStr = normalizeBidMultiplierInput(value);
    setUnifiedInputValue(multiplierStr);
    const multiplier = Number.parseFloat(multiplierStr);

    if (isValidBidMultiplierValue(multiplierStr, minMultiplierValue, maxMultiplierValue)) {
      setUnifiedMultiplierValue(multiplier);
      if (isUnifiedMultiplier) {
        setTableData(prev =>
          prev.map(row => {
            const updatedBid = calculateUpdatedBid(row.goalBid, multiplier);
            return {
              ...row,
              bidMultiplier: multiplier,
              updatedBid,
              percentageChange: calculatePercentageChange(row.goalBid, updatedBid),
              inputValue: multiplierStr,
            };
          }),
        );
      }
    }
  };

  const applyBidMultipliers = async () => {
    const input = buildBidMultipliersInput(adItemId, tableData);
    if (!input) return;

    setIsSubmitting(true);
    try {
      const response = await bidMultiplierService.applyBidMultipliers({ bidMultipliersInput: input });
      if (!response?.applyBidMultipliers) {
        return;
      }

      if (response.applyBidMultipliers.autoApplied) {
        showAlert({ title: 'Bid multiplier applied successfully', variant: 'success' });
      } else {
        showAlert({ title: 'Bid multiplier submitted for approval', variant: 'success' });
      }
      closeDialog();
      onClose?.();
      onSuccess?.();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitForApproval = async () => {
    closeDialog();
    await applyBidMultipliers();
  };

  const onApplyClick = async () => {
    const input = buildBidMultipliersInput(adItemId, tableData);
    if (!input) return;

    setIsSubmitting(true);
    try {
      const rulesResponse = await bidMultiplierService.getBidMultiplierApprovalRules({ bidMultipliersInput: input });
      const rules = rulesResponse?.getBidMultiplierApprovalRules;

      if (!rules) {
        return;
      }

      if (!rules.isPopUpNeeded) {
        await applyBidMultipliers();
        return;
      }

      if (rules.isActiveUnderReviewAllowed) {
        showDialog({
          title: 'Confirm Submission',
          description: getAdItemDynamicApprovalWarningMessage(true),
          onClose: () => closeDialog(),
          confirmButtonProps: {
            onClick: () => handleSubmitForApproval(),
            label: 'Submit For Approval',
          },
        });
        return;
      }

      showDialog({
        title: 'Bid Multiplier Unavailable',
        variant: 'warning',
        description:
          'Bid multiplier changes cannot be submitted right now. The ad item or selected items may be under review or not in an eligible status.',
        onClose: () => closeDialog(),
        confirmButtonProps: {
          onClick: () => closeDialog(),
          label: 'OK',
        },
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    isUnifiedMultiplier,
    handleUnifiedMultiplierChange,
    tableData,
    columns,
    unifiedInputValue,
    unifiedInputError,
    tableInputError,
    handleUnifiedValueChange,
    renderMultiplierInput,
    hasChanges,
    isTableValid,
    onApplyClick,
    isSubmitting,
    minMultiplierValue,
    maxMultiplierValue,
  };
};
