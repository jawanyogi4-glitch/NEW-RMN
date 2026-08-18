import { useCallback, useEffect, useMemo } from 'react';
import { useFormik } from 'formik';
import { Node, Position, useReactFlow, useStoreApi } from 'reactflow';
import {
  Button,
  carterColors,
  DatePicker,
  RadioGroup,
  Select,
  SelectOption,
  showSnackbar,
  TextField,
  Tooltip,
  Typography,
} from 'carter-dsl';
import { CloseIcon, PlusIcon as PlusOutlined, TrashIcon } from '@/lib/icons';

import { allComparableOperatorOptions, canvasLimits, customNodeTypes, DATE_FORMAT } from '@/common/constants';

import { showCarterDialog } from '@/redux/actions';
import {
  AvailableOperators,
  Conditions,
  FilterNodeIF,
  Filters,
  FiltersData,
  SourceNodeIF,
  SourceTable,
} from '@/models';

import { CONFIRM_MODAL, FILTERS } from '@/common/display-strings';
import { filterNodeSchema } from '@/common/schemas/onsite-cohort-schema.yup';
import DateTimeParser from '@/lib/date-time-parser';
import TargetCustomHandle from '../custom-handles/target-customHandle.component';
import SourceCustomHandle from '../custom-handles/source-customHandle.component';

const MAX_CONDITIONS = 10;

const DELETE_DIALOGS = {
  filter: {
    title: CONFIRM_MODAL.DELETE_FILTER_TITLE,
    content: CONFIRM_MODAL.DELETE_FILTER_MESSAGE,
    confirmLabel: 'Yes, Remove',
  },
  condition: {
    title: CONFIRM_MODAL.DELETE_CONDITION_TITLE,
    content: CONFIRM_MODAL.DELETE_CONDITION_MESSAAGE,
    confirmLabel: 'Yes, Delete',
  },
} as const;

type DeleteType = keyof typeof DELETE_DIALOGS;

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
  const disableColumnSelect = getNode(nodeId)?.data?.disableColumnSelect || false;
  const removedEdgeNodesReset = getNode(nodeId)?.data?.removedEdgeNodesReset || false;
  const filterNodeForm = useFormik<{ conditions: Array<Conditions> }>({
    initialValues: {
      conditions: filtersData,
    },
    validationSchema: filterNodeSchema,
    onSubmit: () => {},
  });

  const columnOptions = useMemo<SelectOption[]>(
    () => (filterTypeOptions || []).map((column: SourceTable) => ({ value: column.value, label: column.label })),
    [filterTypeOptions],
  );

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

  const handleCanvasAction = (index: number, deleteType: DeleteType, condIndex: number = 0) => {
    const { title, content, confirmLabel } = DELETE_DIALOGS[deleteType];
    showCarterDialog({
      title,
      content,
      variant: 'error',
      testId: `delete-${deleteType}-dialog`,
      actions: [
        { id: 'cancel', children: 'Cancel', variant: 'secondary' },
        {
          id: 'confirm',
          children: confirmLabel,
          variant: 'primary',
          color: 'negative',
          onClick: () =>
            deleteType === 'filter' ? handleFilterDelete(condIndex, index) : handleConditionDelete(index),
        },
      ],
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
      if (filterNodeForm.values.conditions.length < MAX_CONDITIONS) {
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
        showSnackbar({ message: FILTERS.MAX_ALLOWED_CONDITIONS, type: 'error' });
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

  const isInputDisabled = (cond: Conditions, filter: Filters) => {
    const currentFilter = filterNodeForm.values.conditions[cond.index].filters[filter.index];

    return !currentFilter.columnName || !currentFilter.condition?.valueOf();
  };

  const renderInputType = (columnType: string, cond: Conditions, filter: Filters) => {
    const disabled = isInputDisabled(cond, filter);

    if (columnType === 'TEXT' || columnType === 'NUMBER' || columnType === 'FLOAT') {
      return (
        <TextField
          name="inputValue"
          type={columnType === 'TEXT' ? 'text' : 'number'}
          className="nodrag"
          autoComplete="off"
          disabled={disabled}
          value={filter?.inputValue ?? ''}
          onChange={event => updateConditionsData(event, 3, cond, filter)}
        />
      );
    }

    if (columnType === 'DATE' || columnType?.includes('TIMESTAMP')) {
      const withTime = columnType !== 'DATE';
      const dateFormat = withTime ? DATE_FORMAT.DEFAULT : 'YYYY-MM-DD';

      return (
        // DatePicker has no disabled state, so the trigger is locked until a column and operator are picked
        <div className={disabled ? 'canvas-field-locked' : undefined}>
          <DatePicker
            className="nodrag nopan"
            placeholder="Select date"
            value={filter?.inputValue ? DateTimeParser(filter?.inputValue).toDate() : null}
            hourProps={{ showHours: withTime }}
            formatDate={date => DateTimeParser(date).format(dateFormat)}
            onDateChange={date =>
              updateConditionsData(date ? DateTimeParser(date).format(dateFormat) : '', 3, cond, filter)
            }
          />
        </div>
      );
    }

    if (columnType === 'TIME') {
      return (
        <TextField
          name="inputValue"
          type="time"
          step={1}
          className="nodrag"
          disabled={disabled}
          value={filter?.inputValue ?? ''}
          onChange={event => updateConditionsData(event.target.value, 3, cond, filter)}
        />
      );
    }

    if (columnType === 'BOOLEAN') {
      return (
        <RadioGroup
          className="nodrag"
          disabled={disabled}
          value={filter?.inputValue ?? undefined}
          onValueChange={value => updateConditionsData(value, 3, cond, filter)}
          options={[
            { value: 'True', label: 'True' },
            { value: 'False', label: 'False' },
          ]}
        />
      );
    }

    return <div />;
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
            filterNodeForm.values.conditions.map((cond: Conditions) => (
              <div key={cond.index}>
                {cond.index > 0 && (
                  <div className="operator-text">
                    <Typography variant="label-default" color={carterColors['text-secondary']}>
                      {cond.operator}
                    </Typography>
                  </div>
                )}
                <div className="conditions-container">
                  <div className="condition-header-title">
                    <Typography variant="body-medium">
                      {FILTERS.FILTER_SELECT.CONDITION} {cond.index + 1}
                    </Typography>
                    {filterNodeForm.values.conditions.length > 1 && (
                      <Tooltip title="Delete condition">
                        <Button
                          type="button"
                          variant="tertiary"
                          size="xsmall"
                          aria-label="Delete condition"
                          className="delete-filter nodrag"
                          onClick={() => handleCanvasAction(cond.index, 'condition')}
                          startIcon={<TrashIcon height={16} width={16} color={carterColors['brand-600']} />}
                        />
                      </Tooltip>
                    )}
                  </div>
                  {cond &&
                    cond.filters.map((filter: Filters) => (
                      <div key={filter.index}>
                        {filter.index > 0 ? (
                          <div className="condition-aggregator">
                            <Typography variant="label-default" color={carterColors['text-secondary']}>
                              {filter.operator}
                            </Typography>
                          </div>
                        ) : (
                          <div className="filter-divider" />
                        )}
                        <div className="node-field-title">
                          <div className="filter-header">
                            <Typography variant="label-small" color={carterColors['text-secondary']}>
                              Filter {filter.index + 1}
                            </Typography>
                            {cond.filters.length > 1 && (
                              <Tooltip title="Remove filter">
                                <Button
                                  type="button"
                                  variant="tertiary"
                                  size="xsmall"
                                  aria-label="Remove filter"
                                  className="nodrag"
                                  onClick={() => handleCanvasAction(filter.index, 'filter', cond.index)}
                                  startIcon={<CloseIcon height={16} width={16} color={carterColors['brand-600']} />}
                                />
                              </Tooltip>
                            )}
                          </div>
                        </div>
                        <div className="filter_node_autocomplete">
                          <Select
                            type="single"
                            data-testid="columns-list"
                            className="nodrag"
                            // the column stays searchable, so the selection shows in the field instead of as a chip
                            hideSelectedChips
                            placeholder={(filter.columnName as SourceTable)?.label || 'Select column'}
                            disabled={disableColumnSelect}
                            value={(filter.columnName as SourceTable)?.value || ''}
                            list={{ options: columnOptions, loading: schemaLoading }}
                            onValueChange={value =>
                              updateConditionsData(
                                filterTypeOptions?.find((column: SourceTable) => column.value === value),
                                1,
                                cond,
                                filter,
                              )
                            }
                          />
                        </div>
                        <div className="filterValues">
                          <div className="filtervalue-select">
                            <Select
                              type="single"
                              readOnly
                              className="nodrag"
                              placeholder="Operator"
                              disabled={!filter.columnName}
                              value={(filter.condition as AvailableOperators)?.value || ''}
                              list={{ options: filter.availableOperator }}
                              onValueChange={value =>
                                updateConditionsData(
                                  filter.availableOperator.find(operator => operator.value === value),
                                  2,
                                  cond,
                                  filter,
                                )
                              }
                            />
                          </div>
                          <div className="input-type-container">{renderInputType(filter.columnType, cond, filter)}</div>
                        </div>
                      </div>
                    ))}

                  <div className="add-filter-container">
                    <Button
                      type="button"
                      variant="tertiary"
                      size="small"
                      className="nodrag"
                      disabled={disableColumnSelect}
                      onClick={() => addFilter('OR', cond)}
                    >
                      {FILTERS.FILTER_SELECT.ADD_FILTER}
                    </Button>
                  </div>
                </div>
              </div>
            ))}

          <div className="add-condition-button">
            <Button
              type="button"
              variant="tertiary"
              size="small"
              disabled={disableColumnSelect}
              className="add-cond-btn nodrag"
              startIcon={<PlusOutlined height={16} width={16} />}
              onClick={() => addCondition('AND')}
            >
              {FILTERS.FILTER_SELECT.ADD_CONDITION}
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
};

export default FilterSelect;
