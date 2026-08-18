import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Callout, Select, Table, carterColors, createColumnHelper, Typography } from 'carter-dsl';
import type { ColumnDef, SelectOption, TablePaginationState, TableRef } from 'carter-dsl';
import { EditableTypedTranslation } from 'types';
import Field from '@/components/field/field.component';
import { CloseIcon } from '@/lib/icons';
import { mapPossibleValuesToOptions } from '@/modules/social-campaign-forms/helpers/dsp-translation-field.helper';
import { ConfigurableFormFieldKeywordProps } from '@/components/configurable-form-field/configurable-form-field.component';
import {
  useOffsiteAdItemKeywordTargeting,
  OffsiteAdItemKeywordRow,
} from '../../../../helper/offsite-ad-item-keyword-targeting.hook';
import styles from './offsite-ad-item-keyword-targeting.module.scss';

const FALLBACK_MATCH_TYPE = 'BROAD_MATCH';

interface OffsiteAdItemKeywordTargetingProps {
  field: EditableTypedTranslation;
  value: unknown;
  onChange: (value: Array<{ keyword: string; matchType: string }>) => void;
  errorMessage?: string;
  keywordSearchProps?: ConfigurableFormFieldKeywordProps;
}

const OffsiteAdItemKeywordTargeting: React.FC<OffsiteAdItemKeywordTargetingProps> = ({
  field,
  value,
  onChange,
  errorMessage,
  keywordSearchProps,
}) => {
  const isReadOnly = !field.isEditable;
  const matchTypeOptions: SelectOption[] = mapPossibleValuesToOptions(field.possibleValues ?? []).map(option => ({
    value: String(option.value),
    label: option.label,
  }));
  const defaultMatchType = String(matchTypeOptions[0]?.value ?? FALLBACK_MATCH_TYPE);

  const { rows, handleAddKeywords, handleMatchTypeChange, handleRemove, handleRemoveMany } =
    useOffsiteAdItemKeywordTargeting({
      fieldKey: field.key,
      value,
      defaultMatchType,
      onChange,
    });

  // rowSelection is separate from data, so removing rows doesn't clear old selections.
  // Reset it when rows are removed to prevent re-added keywords from being selected.
  const tableRef = useRef<TableRef<OffsiteAdItemKeywordRow>>(null);
  const resetTableSelection = () => tableRef.current?.table.resetRowSelection();

  const handleRemoveOne = (keyword: string) => {
    handleRemove(keyword);
    resetTableSelection();
  };

  const handleRemoveSelected = (keywords: string[]) => {
    handleRemoveMany(keywords);
    resetTableSelection();
  };

  const [pageState, setPageState] = useState({ pageNo: 1, pageSize: 10 });

  const pageCount = Math.max(1, Math.ceil(rows.length / pageState.pageSize));
  useEffect(() => {
    if (pageState.pageNo > pageCount) {
      setPageState(prev => ({ ...prev, pageNo: pageCount }));
    }
  }, [pageCount, pageState.pageNo]);

  const pagedRows = useMemo(() => {
    const start = (pageState.pageNo - 1) * pageState.pageSize;
    return rows.slice(start, start + pageState.pageSize);
  }, [rows, pageState.pageNo, pageState.pageSize]);

  const handlePaginationChange = (next: TablePaginationState) => {
    setPageState({ pageNo: next.pageNo, pageSize: next.pageSize });
  };
  const addedKeywords = rows.map(row => row.keyword);
  const pickerOptions: SelectOption[] = Array.from(
    new Set([...(keywordSearchProps?.localList ?? []), ...(keywordSearchProps?.list ?? [])]),
  )
    .filter(option => !addedKeywords.includes(option))
    .map(option => ({ value: option, label: option }));

  const handleValueChange = (nextKeywords: string[]) => {
    const nextSet = new Set(nextKeywords);
    const added = nextKeywords.filter(option => !addedKeywords.includes(option));
    const removed = addedKeywords.filter(keyword => !nextSet.has(keyword));

    if (added.length) handleAddKeywords(added);
    if (removed.length) handleRemoveSelected(removed);
  };

  const columnHelper = useMemo(() => createColumnHelper<OffsiteAdItemKeywordRow>(), []);

  const columns = useMemo(
    () =>
      [
        columnHelper.accessor('keyword', {
          header: 'Keywords',
          meta: { label: 'Keywords', align: 'start' },
          enableSorting: false,
          size: 600,
          cell: ({ getValue }) => (
            <Typography variant="body-medium" color={carterColors['text-primary']}>
              {getValue()}
            </Typography>
          ),
        }),
        columnHelper.display({
          id: 'matchType',
          header: 'Match Type',
          meta: { label: 'Match Type', align: 'end' },
          cell: ({ row }) => (
            <div className={styles.match_type_cell}>
              <Select
                type="single"
                list={{ options: matchTypeOptions } as any}
                value={row.original.matchType}
                readOnly
                onValueChange={matchType => handleMatchTypeChange(row.original.keyword, matchType)}
                disabled={isReadOnly}
              />
              {!isReadOnly && (
                <CloseIcon
                  size={16}
                  className={styles.remove_icon}
                  color={carterColors['brand-400']}
                  onClick={() => handleRemoveOne(row.original.keyword)}
                />
              )}
            </div>
          ),
        }),
      ] as ColumnDef<OffsiteAdItemKeywordRow, unknown>[],
    [columnHelper, matchTypeOptions, isReadOnly, handleMatchTypeChange, handleRemoveOne],
  );

  return (
    <div className={styles.container}>
      <div className={styles.section_header}>
        <Typography variant="body-strong">TikTok keyword targeting</Typography>
        <Typography variant="body-default" color={carterColors['text-tertiary']}>
          These keywords apply to TikTok placements only.
        </Typography>
      </div>
      <Callout
        title="Match Types"
        description={
          <>
            <b>Exact</b> delivers only on the exact keyword
            <br />
            <b>Phrase</b> delivers when the phrase appears in the user&apos;s search
            <br />
            <b>Broad</b> delivers on contextual match to the keyword
          </>
        }
      />

      <Field label="Search Keywords" fullWidth>
        <Select
          type="multi"
          placeholder="Search for keyword Targeting"
          disabled={isReadOnly}
          value={addedKeywords}
          onValueChange={handleValueChange}
          hideSelectedChips
          list={{ options: pickerOptions, freeSolo: true }}
        />
      </Field>

      <Table
        ref={tableRef}
        columns={columns}
        data={pagedRows}
        getRowId={row => row.keyword}
        enableRowSelection={!isReadOnly}
        pagination={{ pageNo: pageState.pageNo, pageSize: pageState.pageSize, totalCount: rows.length }}
        onPaginationChange={handlePaginationChange}
        embedded
        fallback={{
          title: 'No Keywords Added',
          description: 'Search and add keywords to target on TikTok.',
        }}
        tableTitle={({ selected }) =>
          !isReadOnly && selected.length > 0 ? (
            <div className={styles.bulk_actions}>
              <Typography variant="label-default" color={carterColors['text-tertiary']}>
                {selected.length} selected
              </Typography>
              <Button variant="tertiary" onClick={() => handleRemoveSelected(selected.map(row => row.keyword))}>
                Remove Selected
              </Button>
            </div>
          ) : null
        }
      />

      {errorMessage && (
        <div className={styles.error_message}>
          <Typography variant="label-default" color={carterColors['red-500']}>
            {errorMessage}
          </Typography>
        </div>
      )}
    </div>
  );
};

export default OffsiteAdItemKeywordTargeting;
