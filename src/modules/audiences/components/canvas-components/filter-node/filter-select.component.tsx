import React, { useCallback, useEffect, useState } from 'react';
import { useFormik } from 'formik';
import { Node, Position, useReactFlow, useStoreApi } from 'reactflow';
import { TimePicker } from '@mui/x-date-pickers/TimePicker';
// import dateTime from 'DateTimeParser';
import { useTheme } from '@/contexts/theme/useTheme.hook';
import { CloseIcon, PlusIcon as PlusOutlined, TrashIcon, CalendarIcon, AlertCircleIcon } from '@/lib/icons';

import { allComparableOperatorOptions, canvasLimits, customNodeTypes, DATE_FORMAT } from '@/common/constants';

import useAlert from '@/contexts/alert/alert.hook';
import useDialog from '@/contexts/dialog/dialog.hook';
import { colors } from '@/lib/material-ui/theme';
import {
  AudienceCanvasAlert,
  Conditions,
  FilterNodeIF,
  Filters,
  FiltersData,
  SourceNodeIF,
  SourceTable,
} from '@/models';

import { CONFIRM_MODAL, FILTERS } from '@/common/display-strings';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import SingularAutoComplete from '@/components/singular-auto-complete/singular-auto-complete.component';
import SelectBase from '@/components/select-base/select-base.component';
import { Divider } from '@/lib/material-ui';
import Button from '@/components/button/button.component';
import { filterNodeSchema } from '@/common/schemas.yup';
import RadioGroup from '@/components/radio-group/radio-group.component';
import DateInput from '@/components/date-input/date-input.component';
import { RMNInput } from '@/components/input';
import DateTimeParser from '@/lib/date-time-parser';
import TargetCustomHandle from '../custom-handles/target-customHandle.component';
import SourceCustomHandle from '../custom-handles/source-customHandle.component';

const FilterSelect = ({
  handleId,
  nodeId,
  selectedSourceTable: _selectedSourceTable,
  filterTypeOptions,
  schemaLoading,
  filtersData,
  updateFiltersData,
  totalConnections,
}: any) => {
  const { setNodes, getNode, getNodes } = useReactFlow();
  const store = useStoreApi();
  const { showDialog } = useDialog();
  const { showAlert } = useAlert();
  const { themeColorPrimaryDefault } = useTheme();
  const disableColumnSelect = getNode(nodeId)?.data?.disableColumnSelect || false;
  const removedEdgeNodesReset = getNode(nodeId)?.data?.removedEdgeNodesReset || false;
  const filterNodeForm = useFormik<{ conditions: Array<Conditions> }>({
    initialValues: {
      conditions: filtersData,
    },
    validationSchema: filterNodeSchema,
    onSubmit: () => {},
  });
  const [columnsList, setColumnsList] = useState<Array<SourceTable>>(filterTypeOptions);
  const [searchText, setSearchText] = useState<string>();

  useEffect(() => {
    const data =
      getNodes()
        .filter((node: Node<SourceNodeIF | FilterNodeIF>) => node.type === customNodeTypes.customFilter)
        .reduce((prevValue: FiltersData, nodeData: Node<FilterNodeIF>) => {
          return {
            ...prevValue,
            [nodeData.id]: nodeData.data,
          };
        }, {} as FiltersData)[nodeId]?.conditions || filtersData;

    filterNodeForm.setFieldValue('conditions', data);
  }, [removedEdgeNodesReset]);

  const handleCanvasAction = (index: number, deleteType: string, condIndex: number = 0) => {
    const alertModalStrings: AudienceCanvasAlert = {
      filter: {
        title: CONFIRM_MODAL.DELETE_FILTER_TITLE,
        message: CONFIRM_MODAL.DELETE_FILTER_MESSAGE,
        color: colors.red400,
        confirmBtnPropsText: 'Yes Remove',
        confirmBtnPropsColor: 'error',
        serviceFunction: () => handleFilterDelete(condIndex, index),
      },
      condition: {
        title: CONFIRM_MODAL.DELETE_CONDITION_TITLE,
        message: CONFIRM_MODAL.DELETE_CONDITION_MESSAAGE,
        color: colors.blue700,
        confirmBtnPropsText: 'Yes, Delete',
        confirmBtnPropsColor: 'error',
        serviceFunction: () => handleConditionDelete(index),
      },
    };
    showDialog({
      title: alertModalStrings[deleteType].title,
      titleProps: {
        icon: <AlertCircleIcon color={alertModalStrings[deleteType].color} />,
      },
      message: alertModalStrings[deleteType].message,
      confirmBtnProps: {
        text: alertModalStrings[deleteType].confirmBtnPropsText,
        color: alertModalStrings[deleteType].confirmBtnPropsColor,
      },
      rejectBtnProps: {
        text: 'Cancel',
        color: 'inherit',
      },
      confirmHandler: () => {
        alertModalStrings[deleteType].serviceFunction();
      },
      rejectHandler: () => {},
    });
  };
  // function which  updates the filter Node data for workflow
  const updateFilterNodeData = useCallback(
    async (data: Array<Conditions>) => {
      updateFiltersData(nodeId, data);

      const { nodeInternals } = store.getState();
      await setNodes(
        Array.from(nodeInternals.values()).map(node => {
          if (node.id === nodeId) {
            node.data = {
              ...node.data,
              conditions: data,
            };
          }

          return node;
        }),
      );
    },
    [nodeId, setNodes, store, updateFiltersData],
  );
  const addCondition = useCallback(
    (operator: string) => {
      if (filterNodeForm.values.conditions.length < 10) {
        const currIndex =
          filterNodeForm.values.conditions.length === 0
            ? -1
            : Math.max(...filterNodeForm.values.conditions.map((o: Conditions) => o.index));
        const data = filterNodeForm.values.conditions.concat([
          {
            index: currIndex + 1,
            filters: [
              {
                index: 0,
                operator: null,
                columnName: '',
                condition: '',
                inputValue: null,
                columnType: 'TEXT',
                availableOperator: allComparableOperatorOptions,
              },
            ],
            operator,
          },
        ]);
        filterNodeForm.setFieldValue('conditions', data);

        updateFilterNodeData(data);
      } else {
        showAlert(FILTERS.MAX_ALLOWED_CONDITIONS, AlertVariant.ERROR);
      }
    },
    [filterNodeForm.values, updateFilterNodeData],
  );

  const addFilter = useCallback(
    (operator: string, condition: Conditions) => {
      const currIndex =
        condition.filters.length === 0 ? -1 : Math.max(...condition.filters.map((o: Filters) => o.index));
      const data = filterNodeForm.values.conditions.map((c: Conditions) => {
        if (c.index === condition.index) {
          return {
            ...c,
            filters: [
              ...c.filters,
              {
                index: currIndex + 1,
                operator,
                columnName: '',
                condition: '',
                inputValue: null,
                columnType: 'TEXT',
                availableOperator: allComparableOperatorOptions,
              },
            ],
          };
        } else {
          return c;
        }
      });

      filterNodeForm.setFieldValue('conditions', data);
      updateFilterNodeData(data);
    },
    [filterNodeForm.values, updateFilterNodeData],
  );

  const handleConditionDelete = useCallback(
    (index: number) => {
      const data = filterNodeForm.values.conditions
        .filter((o: Conditions) => o.index !== index)
        .map((item: Conditions) => {
          if (item.index >= index) {
            return {
              ...item,
              index: item.index - 1,
              operator: item.index === 1 ? null : item.operator,
            };
          } else {
            return item;
          }
        });

      filterNodeForm.setFieldValue('conditions', data);
      updateFilterNodeData(data);
    },
    [filterNodeForm.values, updateFilterNodeData],
  );

  const handleFilterDelete = useCallback(
    (conditionIndex: number, FilterIndex: number) => {
      const temp = filterNodeForm.values.conditions[conditionIndex].filters;

      let filtersData = temp
        .filter((o: Filters) => o.index !== FilterIndex)
        .map((item: Filters) => {
          if (item.index >= FilterIndex) {
            return {
              ...item,
              index: item.index - 1,
              operator: item.index === 1 ? null : item.operator,
            };
          } else {
            return item;
          }
        });
      const data = filterNodeForm.values.conditions.map((condition: Conditions) => {
        if (condition.index === conditionIndex) {
          return {
            ...condition,
            filters: filtersData,
          };
        } else {
          return condition;
        }
      });
      filterNodeForm.setFieldValue('conditions', data);
      updateFilterNodeData(data);
    },
    [filterNodeForm.values, updateFilterNodeData],
  );
  const updateConditionsData = (value: any, valueIndex: number, cond: Conditions, filter: Filters) => {
    const conditionIndex = filterNodeForm.values.conditions.findIndex(
      (condData: Conditions) => condData.index === cond.index,
    );
    const filterIndex = filterNodeForm.values.conditions[conditionIndex].filters.findIndex(
      (filterData: Filters) => filterData.index === filter.index,
    );
    let remainingOperators = [
      ...filterNodeForm.values.conditions[conditionIndex]?.filters[filterIndex]?.availableOperator,
    ];
    if (valueIndex === 1) {
      const columnType = value?.value.split('^')[1] || '';

      remainingOperators = allComparableOperatorOptions.filter((operator: any) => {
        if (
          columnType === 'NUMBER' ||
          columnType === 'FLOAT' ||
          columnType === 'DATE' ||
          columnType?.includes('TIMESTAMP') ||
          columnType === 'TIME'
        ) {
          return operator.value !== 'like';
        } else if (columnType === 'TEXT') {
          return !['>', '>=', '<', '<='].includes(operator.value);
        } else if (columnType === 'BOOLEAN') {
          return operator.value === '=';
        } else {
          return true;
        }
      });
    }
    let inputValue;
    if (valueIndex === 3) {
      const columnType = filterNodeForm.values.conditions[conditionIndex].filters[filterIndex].columnType;
      if (columnType === 'TEXT' || columnType === 'NUMBER' || columnType === 'FLOAT') {
        inputValue = value?.target?.value;
      } else {
        inputValue = value;
      }
    }

    let data = {
      columnName:
        valueIndex === 1 ? value : filterNodeForm.values.conditions[conditionIndex].filters[filterIndex].columnName,
      columnType:
        valueIndex === 1
          ? value?.value?.split('^')[1]
          : filterNodeForm.values.conditions[conditionIndex].filters[filterIndex].columnType,
      availableOperator: remainingOperators,
      condition:
        valueIndex === 2 ? value : filterNodeForm.values.conditions[conditionIndex].filters[filterIndex].condition,
      inputValue:
        valueIndex === 3
          ? inputValue
          : filterNodeForm.values.conditions[conditionIndex].filters[filterIndex].inputValue,
    };
    if (valueIndex === 1) {
      let defaultInputVal = '';
      if (data.columnType === 'DATE') {
        defaultInputVal = DateTimeParser(new Date()).format('YYYY-MM-DD');
      } else if (data.columnType?.includes('TIMESTAMP')) {
        defaultInputVal = DateTimeParser(new Date()).format(DATE_FORMAT.DEFAULT);
      }
      data = {
        ...data,
        condition: '',
        inputValue: defaultInputVal,
      };
    }
    updateData(data, conditionIndex, filterIndex);
  };

  const updateData = (data: any, currCond_index: number, currFilter_index: number) => {
    const temp = [...filterNodeForm.values.conditions];

    temp[currCond_index].filters[currFilter_index].columnName = data.columnName;
    temp[currCond_index].filters[currFilter_index].columnType = data.columnType;
    temp[currCond_index].filters[currFilter_index].availableOperator = data.availableOperator;
    temp[currCond_index].filters[currFilter_index].condition = data.condition;
    temp[currCond_index].filters[currFilter_index].inputValue = data.inputValue;

    filterNodeForm.setFieldValue('conditions', temp);
    updateFilterNodeData(temp);
  };

  const renderInputType = (columnType: string, cond: Conditions, filter: Filters) => {
    if (columnType === 'TEXT') {
      return (
        <div>
          <RMNInput
            name="inputValue"
            className="nodrag textFiled sm-input custom-select-input"
            autoComplete="off"
            fullWidth
            disabled={
              !filterNodeForm.values.conditions[cond.index].filters[filter.index].columnName ||
              !filterNodeForm.values.conditions[cond.index].filters[filter.index].condition?.valueOf()
            }
            value={filter?.inputValue}
            onChange={event => updateConditionsData(event, 3, cond, filter)}
            variant="outlined"
          />
        </div>
      );
    } else if (columnType === 'DATE') {
      return (
        <div>
          <DateInput
            range={false}
            className="nodrag nopan custom-select-input"
            date={DateTimeParser(filter?.inputValue).toDate()}
            handleDateChange={(date: any) => {
              updateConditionsData(DateTimeParser(date).format('YYYY-MM-DD'), 3, cond, filter);
            }}
            dateFormat={DATE_FORMAT.YYYYMMDD}
            inputProps={{
              placeholder: 'Select Date',
              fullWidth: true,
              disabled:
                !filterNodeForm.values.conditions[cond.index].filters[filter.index].columnName ||
                !filterNodeForm.values.conditions[cond.index].filters[filter.index].condition?.valueOf(),
              InputProps: {
                endAdornment: <CalendarIcon />,
              },
            }}
          />
        </div>
      );
    } else if (columnType?.includes('TIMESTAMP')) {
      return (
        <DateInput
          range={false}
          time
          className="nodrag nopan custom-select-input"
          date={DateTimeParser(filter?.inputValue).toDate()}
          handleDateChange={(date: any) => {
            updateConditionsData(DateTimeParser(date).format(DATE_FORMAT.DEFAULT), 3, cond, filter);
          }}
          dateFormat={DATE_FORMAT.DEFAULT}
          inputProps={{
            placeholder: 'Select Date',
            fullWidth: true,
            disabled:
              !filterNodeForm.values.conditions[cond.index].filters[filter.index].columnName ||
              !filterNodeForm.values.conditions[cond.index].filters[filter.index].condition?.valueOf(),
            InputProps: {
              endAdornment: <CalendarIcon />,
            },
          }}
        />
      );
    } else if (columnType === 'TIME') {
      return (
        <TimePicker
          name="inputValue"
          className="nodrag timepicker custom-select-input"
          disabled={
            !filterNodeForm.values.conditions[cond.index].filters[filter.index].columnName ||
            !filterNodeForm.values.conditions[cond.index].filters[filter.index].condition?.valueOf()
          }
          value={filter?.inputValue ? DateTimeParser(filter?.inputValue, 'HH:mm:ss') : null}
          onChange={time => updateConditionsData(time?.format('HH:mm:ss'), 3, cond, filter)}
        />
      );
    } else if (columnType === 'FLOAT') {
      return (
        <div>
          <RMNInput
            name="inputValue"
            type="number"
            className="nodrag textFiled custom-select-input"
            disabled={
              !filterNodeForm.values.conditions[cond.index].filters[filter.index].columnName ||
              !filterNodeForm.values.conditions[cond.index].filters[filter.index].condition?.valueOf()
            }
            value={filter?.inputValue ? filter?.inputValue : null}
            onChange={value => updateConditionsData(value, 3, cond, filter)}
            fullWidth
          />
        </div>
      );
    } else if (columnType === 'NUMBER') {
      return (
        <div>
          <RMNInput
            name="inputValue"
            type="number"
            className="nodrag textFiled custom-select-input"
            disabled={
              !filterNodeForm.values.conditions[cond.index].filters[filter.index].columnName ||
              !filterNodeForm.values.conditions[cond.index].filters[filter.index].condition?.valueOf()
            }
            value={filter?.inputValue ? filter?.inputValue : null}
            onChange={value => updateConditionsData(value, 3, cond, filter)}
            fullWidth
          />
        </div>
      );
    } else if (columnType === 'BOOLEAN') {
      return (
        <div>
          <RadioGroup
            value={filter?.inputValue}
            onValueChange={e => updateConditionsData(e, 3, cond, filter)}
            options={[
              {
                value: 'True',
                label: 'True',
              },
              {
                value: 'False',
                label: 'False',
              },
            ]}
          />
        </div>
      );
    } else {
      return <div />;
    }
  };
  const handleSearch = (text?: string) => {
    if (searchText !== text) {
      setColumnsList(filterTypeOptions);
      setSearchText(text);
    }
  };
  return (
    <form>
      <div className="custom-node__ui-container">
        <TargetCustomHandle
          type="target"
          position={Position.Left}
          id={handleId}
          isConnectable={canvasLimits.TARGET_NODE_HANDLE_LIMIT}
          totalconnections={totalConnections}
        />

        <SourceCustomHandle
          type="source"
          position={Position.Right}
          id={handleId}
          isConnectable={canvasLimits.LEVEL_1_FILTER_LIMIT}
          totalconnections={totalConnections}
        />

        <div className="filters-container">
          {filterNodeForm.values.conditions &&
            filterNodeForm.values.conditions.map((cond: any) => (
              <div key={cond.index}>
                {cond.index > 0 && <p className="operator-text">{cond.operator}</p>}
                <div className="conditions-container">
                  <div className="condition-header-title">
                    {FILTERS.FILTER_SELECT.CONDITION} {cond.index + 1}
                    {filterNodeForm.values.conditions.length > 1 && (
                      <Button
                        className="delete-filter"
                        tooltip="Delete condition"
                        onClick={() => handleCanvasAction(cond.index, 'condition')}
                        type="button"
                        variant="text"
                        IconComponent={() => <TrashIcon height={20} width={20} color="#12297D" />}
                      />
                    )}
                  </div>
                  {cond &&
                    cond.filters.map((filter: any) => (
                      <div key={filter.index}>
                        <Divider className="filter-divider" />
                        {filter.index > 0 && (
                          <div className="condition-aggregator">
                            <div
                              className="node-field-title"
                              style={{
                                fontSize: 12,
                                color: themeColorPrimaryDefault,
                              }}
                            >
                              {filter.operator}
                            </div>
                          </div>
                        )}
                        <div
                          className="node-field-title"
                          style={{
                            color: themeColorPrimaryDefault,
                          }}
                        >
                          <div className="filter-header">
                            Filter {filter.index + 1}
                            {cond.filters.length > 1 && (
                              <div>
                                <Button
                                  tooltip="Remove filter"
                                  className="nodrag text-btn"
                                  onClick={() => handleCanvasAction(filter.index, 'filter', cond.index)}
                                  type="button"
                                  variant="text"
                                  IconComponent={() => <CloseIcon height={20} width={20} color="#12297D" />}
                                />
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="filter_node_autocomplete">
                          <SingularAutoComplete
                            testId="columns-list"
                            key="source-columns-list"
                            renderInputProps={{
                              placeholder: 'Select Column',
                            }}
                            disabled={disableColumnSelect}
                            autoCompleteProps={{
                              loading: schemaLoading,
                              sx: { minWidth: 250 },
                              value: filter.columnName || null,
                              getOptionLabel: opt => opt.label,
                              isOptionEqualToValue: (option, value) => option.value === value.value,
                              onChange: (_, opt) => {
                                updateConditionsData(opt, 1, cond, filter);
                              },
                              className: 'nodrag custom-node__select_options sm-select custom-auto-complete-input',
                            }}
                            handleSearch={handleSearch}
                            options={columnsList}
                          />
                        </div>
                        <div className="filterValues">
                          <div className="filtervalue-select">
                            <SelectBase
                              disabled={!filterNodeForm.values.conditions[cond.index].filters[filter.index].columnName}
                              className="nodrag custom-node__select_options sm-select custom-select-input"
                              value={filter.condition.value || ''}
                              options={
                                filterNodeForm.values.conditions[cond.index].filters[filter.index].availableOperator
                              }
                              getValueKey="value"
                              renderItem={(item: any) => <p>{item.label}</p>}
                              onChange={value => updateConditionsData(value.target, 2, cond, filter)}
                            />
                          </div>
                          <div className="input-type-container">
                            {renderInputType(
                              filterNodeForm.values.conditions[cond.index].filters[filter.index].columnType,
                              cond,
                              filter,
                            )}
                          </div>
                        </div>
                      </div>
                    ))}

                  <div className={`add-filter-container ${disableColumnSelect ? 'disabled' : ''}`}>
                    {' '}
                    <span
                      className="node-field-title"
                      style={{
                        color: disableColumnSelect ? 'gray' : themeColorPrimaryDefault,
                      }}
                      onClick={() => !disableColumnSelect && addFilter('OR', cond)}
                      onKeyDown={e => {
                        if (!disableColumnSelect && (e.key === 'Enter' || e.key === ' ')) {
                          addFilter('OR', cond);
                        }
                      }}
                      role="button"
                      aria-label="Add filter"
                      aria-disabled={disableColumnSelect}
                      tabIndex={disableColumnSelect ? -1 : 0}
                    >
                      {' '}
                      {FILTERS.FILTER_SELECT.ADD_FILTER}
                    </span>
                  </div>
                </div>
              </div>
            ))}

          <div className="add-condition-button">
            <Button
              title={FILTERS.FILTER_SELECT.ADD_CONDITION}
              type="button"
              variant="text"
              disabled={disableColumnSelect}
              className="add-cond-btn"
              style={{
                color: themeColorPrimaryDefault,
              }}
              IconComponent={() => <PlusOutlined />}
              onClick={() => addCondition('AND')}
            />
          </div>
        </div>
      </div>
    </form>
  );
};

export default FilterSelect;
