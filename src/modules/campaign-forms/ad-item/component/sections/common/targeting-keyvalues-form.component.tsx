import { memo, useMemo } from 'react';
import { Button, carterColors, CarterMultiSelect, CarterSelect, Typography } from 'shyftlabs-dsl';
import { FieldArray } from 'formik';
import { AudienceTargetKeyValues } from 'types';
import Field from '@/components/field/field.component';
import { PlusIcon, Trash2Icon } from '@/lib/icons';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import styles from '../../../styles/sections/common/targeting-keyvalues-form.module.scss';
import { useCohortForAdItem, useKeyValuesForAdItem } from '../../../helper/ad-item-form-list.helper';
import { useAdItemFormStatus } from '../../../context/ad-item-status.provider';

let rowIdCounter = 0;
export const generateRowId = () => `kv-${++rowIdCounter}`;

export const createDefaultKeyValue = (): any => ({
  _rowId: generateRowId(),
  name: '',
  targetingKey: '',
  type: '',
  values: [],
  options: [],
});

type TKeyValueRow = {
  index: number;
  item: AudienceTargetKeyValues & { options?: string[]; _rowId?: string };
  isViewMode?: boolean;
  isLoading?: boolean;
  hasMoreData?: boolean;
  values: any;
  masterList: { label: string; value: string; item: AudienceTargetKeyValues }[];
  setFieldValue?: (key: string, value: any) => void;
  remove?: () => void;
  handleSearch?: () => void;
  handleScroll?: () => void;
};

const KeyValueRow = memo(function KeyValueRow(props: TKeyValueRow) {
  const {
    values,
    item,
    index,
    isViewMode,
    masterList,
    remove,
    handleSearch,
    handleScroll,
    setFieldValue,
    hasMoreData,
    isLoading,
  } = props;

  const filteredList = useMemo(
    () =>
      masterList.filter(masterItem =>
        values.keyValues?.every((keyVal: any) => keyVal?.name !== masterItem.value || item?.name === masterItem.value),
      ) ?? [],
    [masterList, values.keyValues, item?.name],
  );

  const availableValues = useMemo(
    () => item.options ?? masterList.find(keyVal => keyVal.label === item.name)?.item?.values ?? [],
    [item.options, item.name, masterList],
  );

  return (
    <div className={styles.key_val_row}>
      <div className={styles.row_width}>
        <CarterSelect
          options={filteredList}
          width="100%"
          onLoadMore={handleScroll}
          onSearch={handleSearch}
          hasMore={hasMoreData}
          isLoading={isLoading}
          trimLabelLength={30}
          maxLength="256"
          value={item?.name}
          disabled={isViewMode}
          onChange={({ target }) => {
            const selectedKey = masterList.find(keyVal => keyVal.value === target.value)?.item;
            setFieldValue?.(`keyValues.${index}`, {
              ...selectedKey,
              _rowId: item._rowId,
              values: [],
              options: selectedKey?.values,
            });
          }}
        />
        <div className={styles.eq_text}>
          <Typography color={carterColors['text-600']} fontWeight="Medium">
            equals to
          </Typography>
        </div>
      </div>
      <div className={styles.row_width}>
        <div className={styles.auto_complete_wrapper}>
          <CarterMultiSelect
            options={availableValues}
            fullWidth
            disabled={isViewMode}
            hideInput={isViewMode}
            value={item.values}
            isOptionEqualToValue={(opt, val) => opt === val}
            onChange={(_e, selected) => setFieldValue?.(`keyValues.${index}.values`, selected)}
            renderItem={item => <Typography trimLength={30}>{item}</Typography>}
          />
        </div>
        {!isViewMode && (
          <Button icon={<Trash2Icon />} disabled={values.keyValues?.length === 1} onClick={remove} variant="tertiary" />
        )}
      </div>
    </div>
  );
});

interface ITargetingKeyValuesForm {
  enableFetch?: boolean;
  values: {
    advertiserId?: string;
    keyValues: any;
    cohortList: any;
  };
  handleChange: (field: string, value: any) => void;
  errors?: any;
  touched?: any;
}

const TargetingKeyValuesForm: React.FC<ITargetingKeyValuesForm> = props => {
  const { enableFetch = true, values, handleChange, errors } = props;
  const { isViewMode } = useAdItemFormStatus();
  const { enableOnsiteAudience } = useFeatureFlag();

  const getKeyValuesErrorMessage = () => {
    if (!errors?.keyValues) return undefined;

    if (Array.isArray(errors.keyValues)) {
      const itemWithError = errors.keyValues.find((item: any) => item?.values);
      return itemWithError?.values;
    }

    return errors.keyValues;
  };

  const {
    list: cohortList,
    isLoading: isLoadingCohorts,
    handleSearch: handleCohortSearch,
    handleScroll: handleCohortScroll,
  } = useCohortForAdItem({ advertiserId: values.advertiserId, enableFetch: enableFetch && enableOnsiteAudience });

  const {
    list: keyValuesList,
    isLoading: isLoadingKeyValues,
    hasMoreData,
    handleSearch: handleKeyValuesSearch,
    handleScroll: handleKeyValuesScroll,
  } = useKeyValuesForAdItem({ enableFetch });

  return (
    <div className={styles.container}>
      <FieldArray
        name="keyValues"
        render={({ insert, remove }) => (
          <Field
            label="Key/Value Targeting"
            errorMessage={getKeyValuesErrorMessage()}
            RightComponent={() =>
              isViewMode ? null : (
                <Button
                  icon={<PlusIcon />}
                  label="New Key/value"
                  iconPosition="left"
                  variant="text-only"
                  size="small"
                  onClick={() => insert(Number(values.keyValues?.length) + 1, createDefaultKeyValue())}
                />
              )
            }
          >
            <div>
              {values.keyValues?.map((item: any, index: number) => (
                <KeyValueRow
                  index={index}
                  item={item}
                  values={values}
                  setFieldValue={handleChange}
                  handleScroll={handleKeyValuesScroll}
                  handleSearch={handleKeyValuesSearch}
                  hasMoreData={hasMoreData}
                  isLoading={isLoadingKeyValues}
                  key={item._rowId ?? index}
                  masterList={keyValuesList}
                  isViewMode={isViewMode}
                  remove={() => remove(index)}
                />
              ))}
            </div>
          </Field>
        )}
      />
      {enableOnsiteAudience && (
        <Field label="Audience Cohort" className={styles.cohort_container}>
          <CarterMultiSelect
            options={cohortList}
            value={values.cohortList}
            loading={isLoadingCohorts}
            hideInput={isViewMode}
            disabled={isViewMode}
            handleSearch={handleCohortSearch}
            handleScroll={handleCohortScroll}
            filterOptions={option => option}
            isOptionEqualToValue={(opt, val) => opt.id === val.id}
            renderItem={item => <Typography trimLength={30}>{item.name}</Typography>}
            onChange={(_e, selected) => handleChange('cohortList', selected)}
          />
        </Field>
      )}
    </div>
  );
};

export default TargetingKeyValuesForm;
